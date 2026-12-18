import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useTheme } from './ThemeContext';
import { Clock, ChevronRight, CheckCircle, Play, MapPin, AlertTriangle, Loader2 } from 'lucide-react';
import {
  isShiftStarted, startShift, broadcastShiftStarted,
  isBeforeStart, isAfterCutoff, SHIFT_EVENT_ENDED, SHIFT_EVENT_STARTED,
  cacheShiftActive, getCachedShiftActive,
} from './utils/workday';

export default function EngineerJobs() {
  const { isDark } = useTheme();

  // Hydrate from cache on first render to prevent false "Begin Shift" flash
  const cachedActive = getCachedShiftActive();
  const initialShiftActive = cachedActive !== null ? cachedActive : isShiftStarted();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileChecked, setProfileChecked] = useState(false); // ← NEW: prevents flash
  const [forceShiftDate, setForceShiftDate] = useState(null);
  const [forceLocked, setForceLocked] = useState(false);
  const [shiftActive, setShiftActive] = useState(initialShiftActive);
  const [tracking, setTracking] = useState(false);
  const navigate = useNavigate();

  const watchIdRef = useRef(null);
  const pingTimerRef = useRef(null);
  const lastPosRef = useRef(null);
  const hadForceShiftRef = useRef(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  // Persist shiftActive changes to cache for next navigation
  useEffect(() => {
    cacheShiftActive(shiftActive);
  }, [shiftActive]);

  const pingServer = async (lat, lng, accuracy) => {
    if (!token) return;
    try {
      await axios.post(`${API_URL}/engineer/location`,
        { lat, lng, accuracy_m: accuracy, is_tracking: true },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch { /* silent */ }
  };

  const startTracking = () => {
    if (watchIdRef.current !== null) return;
    if (!navigator.geolocation) return;
    setTracking(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        lastPosRef.current = { lat: latitude, lng: longitude, accuracy };
        pingServer(latitude, longitude, accuracy);
      },
      () => {},
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 5000 }
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        lastPosRef.current = { lat: latitude, lng: longitude, accuracy };
        pingServer(latitude, longitude, accuracy);
      },
      (err) => console.warn('Geo watch error:', err),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    pingTimerRef.current = setInterval(() => {
      const p = lastPosRef.current;
      if (p) pingServer(p.lat, p.lng, p.accuracy);
    }, 10000);
  };

  const stopTracking = async () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (pingTimerRef.current) {
      clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }
    setTracking(false);
    try {
      await axios.post(`${API_URL}/engineer/location/stop`, {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch { /* silent */ }
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
      if (pingTimerRef.current) clearInterval(pingTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onEnd = () => { setShiftActive(false); setTickets([]); stopTracking(); };
    const onStart = () => setShiftActive(true);
    window.addEventListener(SHIFT_EVENT_ENDED, onEnd);
    window.addEventListener(SHIFT_EVENT_STARTED, onStart);
    return () => {
      window.removeEventListener(SHIFT_EVENT_ENDED, onEnd);
      window.removeEventListener(SHIFT_EVENT_STARTED, onStart);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onPending = (e) => {
      const id = e.detail;
      setTickets((prev) => prev.filter((t) => t.id !== id));
    };
    window.addEventListener('job-pending', onPending);
    return () => window.removeEventListener('job-pending', onPending);
  }, []);

  // 5-second poll for force-shift override / end / suspension
  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;

    const forceLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user_info_cache');
      window.location.href = '/';
    };

    const fetchProfile = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cancelled) return;

        const data = res.data || {};
        const forced = data.force_shift_date || null;
        const locked = data.force_shift_locked === true;
        const shiftActiveFromApi = data.shift_active;
        const techStatus = (data.status || '').toLowerCase();

        setForceShiftDate(forced);
        setForceLocked(locked);
        setProfileChecked(true);

        if (techStatus === 'offline') {
          stopTracking();
          forceLogout();
          return;
        }

        const forcedToday = forced && isShiftStarted(forced);

        if (locked) {
          hadForceShiftRef.current = false;
          setShiftActive(false);
          setTickets([]);
          stopTracking();
        } else if (forcedToday) {
          hadForceShiftRef.current = true;
          setShiftActive(true);
          startTracking();
        } else if (hadForceShiftRef.current && !forcedToday) {
          hadForceShiftRef.current = false;
          setShiftActive(false);
          setTickets([]);
          stopTracking();
        } else if (shiftActiveFromApi === true) {
          setShiftActive(true);
          startTracking();
        } else if (shiftActiveFromApi === false) {
          setShiftActive(false);
          setTickets([]);
          stopTracking();
        } else if (shiftActive && !forcedToday && !isShiftStarted()) {
          setShiftActive(false);
          setTickets([]);
          stopTracking();
        }
      } catch (err) {
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          forceLogout();
        } else {
          console.error(err);
        }
        if (!cancelled) setProfileChecked(true);
      }
    };

    fetchProfile();
    const interval = setInterval(fetchProfile, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, API_URL]);

  useEffect(() => {
    if (!shiftActive) { setLoading(false); return undefined; }
    if (watchIdRef.current === null) startTracking();
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/tickets/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTickets(res.data || []);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shiftActive, token, API_URL]);

  const handleBeginShift = () => {
    if (forceLocked) return;
    startShift();
    broadcastShiftStarted();
    setShiftActive(true);
    startTracking();
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DISASTER': return 'bg-red-500/20 text-red-500 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-500 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
    }
  };

  // ─── Loading state: keep silent until profile checked (prevents false flash) ───
  if (!profileChecked && !shiftActive) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <Loader2 size={32} className="animate-spin text-slate-400 mb-3" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Checking your shift…</p>
      </div>
    );
  }

  if (!shiftActive) {
    const now = new Date();
    const beforeStart = isBeforeStart(now, forceShiftDate);
    const afterCutoff = isAfterCutoff(now, forceShiftDate);

    const headline = forceLocked
      ? 'Shift Ended by Admin'
      : afterCutoff
        ? 'Shift Ended'
        : beforeStart
          ? 'Shift Not Yet Started'
          : 'Ready to Begin Your Shift?';

    const body = forceLocked
      ? 'Your administrator has ended your shift. You will be able to begin again tomorrow or when admin reactivates.'
      : afterCutoff
        ? 'Your workday has ended. Jobs will be available again tomorrow.'
        : beforeStart
          ? 'Your shift starts at 6:00 AM. Please come back then — or ask your admin to start your shift early.'
          : 'Tap the button below to start your workday and see your assigned jobs.';

    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-5 ${
          forceLocked ? 'bg-orange-100 dark:bg-orange-900/30' : 'bg-blue-100 dark:bg-blue-900/30'
        }`}>
          {forceLocked ? <AlertTriangle size={34} className="text-orange-500" /> : <Play size={34} className="text-blue-600" />}
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{headline}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mb-6">{body}</p>

        {!forceLocked && !afterCutoff && !beforeStart && (
          <button onClick={handleBeginShift}
            className="w-full max-w-xs py-3.5 rounded-xl font-bold text-white shadow-lg active:scale-95 transition"
            style={{ backgroundColor: 'var(--tenant-primary)' }}
          >
            Begin Shift
          </button>
        )}
      </div>
    );
  }

  if (loading) return <p className="text-gray-500">Loading jobs...</p>;

  return (
    <div>
      {forceShiftDate && (
        <div className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400">
          <strong>Admin has started your shift.</strong> You can access your jobs now.
        </div>
      )}
      {tracking && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-500/10 p-3 text-xs text-blue-600 dark:text-blue-400">
          <MapPin size={14} /> Live location tracking active for your safety.
        </div>
      )}

      <div className="mb-4 md:mb-6">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">My Assigned Jobs</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">{tickets.length} open tickets</p>
      </div>

      {tickets.length === 0 ? (
        <div className="text-center py-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <CheckCircle size={48} className="mx-auto mb-3 text-green-500" />
          <p className="text-sm text-gray-500 dark:text-gray-400">No jobs assigned to you.</p>
        </div>
      ) : (
        <div className="h-[calc(100vh-260px)] md:h-[calc(100vh-240px)] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            {tickets.map((ticket) => (
              <div key={ticket.id} onClick={() => navigate(`/engineer/jobs/${ticket.id}`)}
                className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 cursor-pointer hover:border-blue-500 dark:hover:border-blue-500 transition-colors"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${getSeverityColor(ticket.severity)}`}>{ticket.severity}</span>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <Clock size={10} /> SLA: {ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'N/A'}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1">{ticket.title}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-3">{ticket.description}</p>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                    {ticket.status.replace('_', ' ')}
                  </span>
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
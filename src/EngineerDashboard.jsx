import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Clock, CheckCircle, Play, TrendingUp, AlertTriangle } from 'lucide-react';
import {
  isShiftStarted, startShift, broadcastShiftStarted,
  isBeforeStart, isAfterCutoff, SHIFT_EVENT_ENDED, SHIFT_EVENT_STARTED,
} from './utils/workday';

export default function EngineerDashboard() {
  const [tickets, setTickets] = useState([]);
  const [resolvedCount, setResolvedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [forceShiftDate, setForceShiftDate] = useState(null);
  const [forceLocked, setForceLocked] = useState(false);
  const [shiftActive, setShiftActive] = useState(() => isShiftStarted());
  const navigate = useNavigate();

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');
  const hadForceShiftRef = useRef(false);
  const trackingStartedRef = useRef(false);

  const stopLocalTracking = () => {
    try { sessionStorage.removeItem('loc_tracking'); } catch { /* ignore */ }
    if (window.__engWatchId && navigator.geolocation) {
      navigator.geolocation.clearWatch(window.__engWatchId);
      window.__engWatchId = null;
    }
    trackingStartedRef.current = false;
    if (token) {
      fetch(`${API_URL}/engineer/location/stop`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  };

  const startLocalTracking = () => {
    if (trackingStartedRef.current) return;
    if (!navigator.geolocation) return;
    trackingStartedRef.current = true;
    try { sessionStorage.setItem('loc_tracking', '1'); } catch { /* ignore */ }

    const send = (pos) => {
      fetch(`${API_URL}/engineer/location`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy_m: pos.coords.accuracy,
          is_tracking: true,
        }),
      }).catch(() => {});
    };

    // Fire immediately — within 10s the location will be posted
    navigator.geolocation.getCurrentPosition(
      send,
      (err) => console.warn('Geo initial error:', err),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 5000 }
    );

    const watchId = navigator.geolocation.watchPosition(
      send,
      (err) => console.warn('Geo watch error:', err),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    window.__engWatchId = watchId;
  };

  useEffect(() => {
    const onEnd = () => { setShiftActive(false); setTickets([]); stopLocalTracking(); };
    const onStart = () => setShiftActive(true);
    window.addEventListener(SHIFT_EVENT_ENDED, onEnd);
    window.addEventListener(SHIFT_EVENT_STARTED, onStart);
    return () => {
      window.removeEventListener(SHIFT_EVENT_ENDED, onEnd);
      window.removeEventListener(SHIFT_EVENT_STARTED, onStart);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 5-second poll for force-shift / suspension / tracking control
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

        // Suspended → logout (this is the ONLY case we log out)
        if (techStatus === 'offline') {
          stopLocalTracking();
          forceLogout();
          return;
        }

        const forcedToday = forced && isShiftStarted(forced);

        if (locked) {
          // Force-end: clear jobs, stop tracking, do NOT log out
          hadForceShiftRef.current = false;
          setShiftActive(false);
          setTickets([]);
          stopLocalTracking();
        } else if (forcedToday) {
          // Force-start or auto-shift → start tracking within 5s
          hadForceShiftRef.current = true;
          setShiftActive(true);
          startLocalTracking();
        } else if (hadForceShiftRef.current && !forcedToday) {
          hadForceShiftRef.current = false;
          setShiftActive(false);
          setTickets([]);
          stopLocalTracking();
        } else if (shiftActiveFromApi === true) {
          // Backend says active → start tracking if not yet
          setShiftActive(true);
          startLocalTracking();
        } else if (shiftActiveFromApi === false) {
          setShiftActive(false);
          setTickets([]);
          stopLocalTracking();
        } else if (shiftActive && !forcedToday && !isShiftStarted()) {
          setShiftActive(false);
          setTickets([]);
          stopLocalTracking();
        }
      } catch (err) {
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          forceLogout();
        } else {
          console.error(err);
        }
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
    const fetchResolved = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/tickets/history`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const today = new Date().toISOString().slice(0, 10);
        const count = (res.data || []).filter(
          (t) => t.resolved_at && t.resolved_at.slice(0, 10) === today
        ).length;
        setResolvedCount(count);
      } catch { /* silent */ }
    };
    fetchData();
    fetchResolved();
    const interval = setInterval(() => { fetchData(); fetchResolved(); }, 5000);
    return () => clearInterval(interval);
  }, [shiftActive, token, API_URL]);

  const handleBeginShift = () => {
    if (forceLocked) return;
    startShift();
    broadcastShiftStarted();
    setShiftActive(true);
    startLocalTracking();
  };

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

  if (loading) return <p className="p-6 text-gray-500">Loading...</p>;

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour12: false });

  const activeCount = tickets.length;

  return (
    <div className="space-y-6">
      {forceShiftDate && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400">
          <strong>Admin has started your shift.</strong> You can access your jobs now.
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Good morning! 👋</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Here's your workload for today.</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500 dark:text-gray-400">{dateStr}</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">{timeStr}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400"><Clock size={14} /> Active Jobs</div>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white tabular-nums">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400"><CheckCircle size={14} /> Resolved Today</div>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white tabular-nums">{resolvedCount}</p>
        </div>
        <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-orange-600 dark:text-orange-400"><TrendingUp size={14} /> Total Resolved</div>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white tabular-nums">{resolvedCount}</p>
        </div>
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-red-600 dark:text-red-400"><AlertTriangle size={14} /> SLA Risk</div>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white tabular-nums">
            {tickets.filter((t) => t.sla_breached).length}
          </p>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Assigned to You</h2>
          <button onClick={() => navigate('/engineer/jobs')} className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">View All →</button>
        </div>

        {tickets.length === 0 ? (
          <div className="text-center py-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
            <CheckCircle size={48} className="mx-auto mb-3 text-green-500" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No jobs assigned to you.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {tickets.slice(0, 6).map((ticket) => {
              const sev = (ticket.severity || '').toLowerCase();
              const sevColors = {
                disaster: 'bg-red-500/20 text-red-500 border-red-500/50',
                high: 'bg-orange-500/20 text-orange-500 border-orange-500/50',
                average: 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50',
                warning: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
              };
              const colorClass = sevColors[sev] || sevColors.warning;
              return (
                <div key={ticket.id} onClick={() => navigate(`/engineer/jobs/${ticket.id}`)}
                  className="rounded-xl border border-gray-200 bg-white dark:bg-gray-800 dark:border-gray-700 p-4 cursor-pointer hover:border-blue-500 dark:hover:border-blue-500 transition-colors"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${colorClass}`}>{ticket.severity || 'WARNING'}</span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1"><Clock size={10} /> 7h ago</span>
                  </div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1 truncate">{ticket.title}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-3">{ticket.description}</p>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                      {(ticket.status || '').replace('_', ' ')}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
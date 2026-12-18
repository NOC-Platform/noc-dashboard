import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, CheckCircle, ChevronRight, Clock, ListChecks,
  Play, ShieldAlert, TrendingUp, MapPin, Sparkles, X,
} from 'lucide-react';
import {
  isShiftStarted, startShift, broadcastShiftStarted,
  isBeforeStart, isAfterCutoff, SHIFT_EVENT_ENDED, SHIFT_EVENT_STARTED,
} from './utils/workday';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const GREETING_SHOWN_KEY = 'eng_greeting_shown_at';
const GREETING_DURATION_MS = 10_000;

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'text-slate-900 dark:text-white';
const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';

const SEVERITY = {
  disaster: { bar: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300' },
  high: { bar: 'bg-orange-500', badge: 'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-300' },
  average: { bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300' },
  warning: { bar: 'bg-sky-500', badge: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300' },
};

const greeting = (name) => {
  const h = new Date().getHours();
  const salutation = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = (name || '').trim().split(' ')[0] || '';
  return firstName ? `${salutation}, ${firstName}` : salutation;
};

const timeAgo = (value) => {
  if (!value) return '';
  const s = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

function LiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <Clock size={14} className="text-slate-400" />
      <div className="flex flex-col leading-tight">
        <span className={`text-[10px] font-medium uppercase tracking-wide ${muted}`}>
          {now.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })}
        </span>
        <span className={`text-sm font-semibold tabular-nums ${heading}`}>
          {now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
        </span>
      </div>
    </div>
  );
}

/**
 * One-time welcome toast that appears for 10 seconds after a fresh login.
 * Dismisses automatically and never appears again in the same day/session.
 */
function WelcomeToast({ userName, onDismiss }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss?.(), 400);
    }, GREETING_DURATION_MS);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-x-0 top-4 z-50 mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-500 via-indigo-600 to-violet-600 px-4 py-3 text-white shadow-xl transition-all duration-500 sm:left-1/2 sm:right-auto sm:-translate-x-1/2"
      role="status"
      aria-live="polite"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 ring-2 ring-white/40">
        <Sparkles size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold">{greeting(userName)}</p>
        <p className="truncate text-xs text-indigo-100">Have a productive day ahead.</p>
      </div>
      <button
        onClick={() => {
          setVisible(false);
          setTimeout(() => onDismiss?.(), 400);
        }}
        aria-label="Dismiss greeting"
        className="rounded-full p-1 text-white/80 hover:bg-white/10 hover:text-white"
      >
        <X size={16} />
      </button>
    </div>
  );
}

export default function EngineerDashboard() {
  const [tickets, setTickets] = useState([]);
  const [resolvedToday, setResolvedToday] = useState(0);
  const [totalResolved, setTotalResolved] = useState(0);
  const [loading, setLoading] = useState(true);
  const [forceShiftDate, setForceShiftDate] = useState(null);
  const [forceLocked, setForceLocked] = useState(false);
  const [shiftActive, setShiftActive] = useState(() => isShiftStarted());
  const [userName, setUserName] = useState('Engineer');
  const [showWelcome, setShowWelcome] = useState(false);
  const navigate = useNavigate();

  const token = localStorage.getItem('token');
  const hadForceShiftRef = useRef(false);
  const trackingStartedRef = useRef(false);

  // ─── First-login greeting logic ───
  useEffect(() => {
    try {
      const key = `${GREETING_SHOWN_KEY}_${new Date().toISOString().slice(0, 10)}`;
      const alreadyShown = sessionStorage.getItem(key);
      if (!alreadyShown) {
        setShowWelcome(true);
        sessionStorage.setItem(key, '1');
      }
    } catch { /* ignore */ }
    try {
      const cached = JSON.parse(localStorage.getItem('user_info_cache') || '{}');
      if (cached.name) setUserName(cached.name);
    } catch { /* ignore */ }
  }, []);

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

        if (data.name) setUserName(data.name);

        setForceShiftDate(forced);
        setForceLocked(locked);

        if (techStatus === 'offline') {
          stopLocalTracking();
          forceLogout();
          return;
        }

        const forcedToday = forced && isShiftStarted(forced);

        if (locked) {
          hadForceShiftRef.current = false;
          setShiftActive(false);
          setTickets([]);
          stopLocalTracking();
        } else if (forcedToday) {
          hadForceShiftRef.current = true;
          setShiftActive(true);
          startLocalTracking();
        } else if (hadForceShiftRef.current && !forcedToday) {
          hadForceShiftRef.current = false;
          setShiftActive(false);
          setTickets([]);
          stopLocalTracking();
        } else if (shiftActiveFromApi === true) {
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
  }, [token]);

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
        const history = res.data || [];
        const today = new Date().toISOString().slice(0, 10);
        setResolvedToday(history.filter((t) => t.resolved_at && t.resolved_at.slice(0, 10) === today).length);
        setTotalResolved(history.length);
      } catch { /* silent */ }
    };
    fetchData();
    fetchResolved();
    const interval = setInterval(() => { fetchData(); fetchResolved(); }, 5000);
    return () => clearInterval(interval);
  }, [shiftActive, token]);

  const handleBeginShift = () => {
    if (forceLocked) return;
    startShift();
    broadcastShiftStarted();
    setShiftActive(true);
    startLocalTracking();
  };

  /* ---------- shift not active ---------- */
  if (!shiftActive) {
    const now = new Date();
    const beforeStart = isBeforeStart(now, forceShiftDate);
    const afterCutoff = isAfterCutoff(now, forceShiftDate);
    const canBegin = !forceLocked && !afterCutoff && !beforeStart;

    const headline = forceLocked ? 'Shift ended by admin'
      : afterCutoff ? 'Shift ended'
      : beforeStart ? 'Shift not yet started'
      : 'Ready to begin your shift?';

    const body = forceLocked
      ? 'Your administrator has ended your shift. You can begin again tomorrow, or when your admin reactivates you.'
      : afterCutoff ? 'Your workday has ended. Jobs will be available again tomorrow.'
      : beforeStart ? 'Your shift starts at 6:00 AM. Come back then, or ask your admin to start your shift early.'
      : 'Start your workday to see your assigned jobs. Your location is shared while your shift is active.';

    return (
      <div className="mx-auto flex min-h-[70vh] max-w-sm flex-col items-center justify-center px-4 text-center">
        <div className={`mb-6 flex h-20 w-20 items-center justify-center rounded-full ${
          forceLocked ? 'bg-orange-50 text-orange-500 dark:bg-orange-500/10' : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300'
        }`}>
          {forceLocked ? <AlertTriangle size={34} /> : <Play size={34} />}
        </div>
        <h1 className={`text-2xl font-semibold ${heading}`}>{headline}</h1>
        <p className={`mb-8 mt-2 text-sm leading-relaxed ${muted}`}>{body}</p>
        {canBegin && (
          <button onClick={handleBeginShift}
            className={`w-full rounded-2xl py-4 text-base font-semibold text-white shadow-lg transition active:scale-[0.98] ${focusRing}`}
            style={{ backgroundColor: 'var(--tenant-primary)' }}>
            Begin shift
          </button>
        )}
      </div>
    );
  }

  /* ---------- loading ---------- */
  if (loading) {
    return (
      <div className="flex w-full flex-col gap-4" aria-busy="true">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />)}
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />)}
        </div>
        <span className="sr-only">Loading your jobs…</span>
      </div>
    );
  }

  const slaRisk = tickets.filter((t) => t.sla_breached).length;
  const stats = [
    { label: 'Active jobs', value: tickets.length, Icon: ListChecks, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300' },
    { label: 'Resolved today', value: resolvedToday, Icon: CheckCircle, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300' },
    { label: 'Total resolved', value: totalResolved, Icon: TrendingUp, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300' },
    { label: 'SLA risk', value: slaRisk, Icon: ShieldAlert, tone: slaRisk ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300' },
  ];

  /* ---------- dashboard ---------- */
  return (
    <div className="flex w-full flex-col gap-4 pb-24 md:pb-6">
      {showWelcome && (
        <WelcomeToast userName={userName} onDismiss={() => setShowWelcome(false)} />
      )}

      {forceShiftDate && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <MapPin size={16} className="shrink-0" />
          <span><strong>Your admin started your shift.</strong> Your jobs are ready.</span>
        </div>
      )}

      {/* Header: clock only on right, no greeting repetition */}
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className={`text-xl font-bold sm:text-2xl ${heading}`}>My Dashboard</h1>
          <p className={`text-xs sm:text-sm ${muted}`}>Your assigned jobs and daily workload.</p>
        </div>
        <LiveClock />
      </header>

      {/* Stats: 2 cols mobile, 4 cols desktop */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, Icon, tone }) => (
          <div key={label} className={`${card} flex flex-col gap-2 p-4`}>
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
              <Icon size={18} aria-hidden="true" />
            </div>
            <div>
              <dd className={`text-2xl font-bold tabular-nums sm:text-3xl ${heading}`}>{value}</dd>
              <dt className={`text-xs font-medium ${muted}`}>{label}</dt>
            </div>
          </div>
        ))}
      </dl>

      {/* Tickets: 2 cols mobile, 4 cols desktop */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className={`text-base font-bold sm:text-lg ${heading}`}>Assigned to you</h2>
          <button onClick={() => navigate('/engineer/jobs')}
            className={`inline-flex min-h-[40px] items-center gap-0.5 rounded-md px-2 py-1 text-sm font-medium text-indigo-600 dark:text-indigo-400 ${focusRing}`}>
            View all <ChevronRight size={16} />
          </button>
        </div>

        {tickets.length === 0 ? (
          <div className={`${card} flex flex-col items-center px-6 py-14 text-center`}>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10">
              <CheckCircle size={24} />
            </div>
            <p className={`font-medium ${heading}`}>You're all caught up</p>
            <p className={`mt-1 text-sm ${muted}`}>No jobs are assigned to you right now.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {tickets.slice(0, 8).map((ticket) => {
              const sev = (ticket.severity || '').toLowerCase();
              const style = SEVERITY[sev] || SEVERITY.warning;
              const age = timeAgo(ticket.created_at);
              return (
                <li key={ticket.id}>
                  <button onClick={() => navigate(`/engineer/jobs/${ticket.id}`)}
                    className={`${card} ${focusRing} group relative flex h-full w-full overflow-hidden text-left transition active:scale-[0.99] hover:border-indigo-400 dark:hover:border-indigo-500`}>
                    <span className={`w-1.5 shrink-0 ${style.bar}`} aria-hidden="true" />
                    <span className="flex min-w-0 flex-1 flex-col gap-2 p-4">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${style.badge}`}>
                          {ticket.severity || 'Warning'}
                        </span>
                        {age && (
                          <span className={`flex items-center gap-1 text-xs ${muted}`}><Clock size={12} /> {age}</span>
                        )}
                      </span>
                      <span className={`line-clamp-2 font-semibold leading-snug ${heading}`}>{ticket.title}</span>
                      <span className={`line-clamp-2 text-xs ${muted}`}>{ticket.description}</span>
                      <span className="mt-auto flex items-center justify-between pt-1">
                        <span className="flex items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                            {(ticket.status || '').replace(/_/g, ' ')}
                          </span>
                          {ticket.sla_breached && (
                            <span className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                              <ShieldAlert size={12} /> SLA
                            </span>
                          )}
                        </span>
                        <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
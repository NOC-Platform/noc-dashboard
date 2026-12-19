import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, CheckCircle, ChevronRight, Clock, LayoutGrid, List, ListChecks,
  Loader2, MapPin, Play, ShieldAlert, Sparkles, TrendingUp, X, WifiOff,
  Users, FileText, Radio, Cable, Wifi, HelpCircle, Zap,
} from 'lucide-react';
import {
  isShiftStarted, startShift, broadcastShiftStarted,
  isBeforeStart, isAfterCutoff, SHIFT_EVENT_ENDED, SHIFT_EVENT_STARTED,
  cacheShiftActive, getCachedShiftActive,
} from './utils/workday';
import { useOffline } from './hooks/useOffline';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const GREETING_SHOWN_KEY = 'eng_greeting_shown_at';
const GREETING_DURATION_MS = 10_000;
const VIEW_KEY = 'eng_jobs_view_mode';

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'text-slate-900 dark:text-white';
const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';

const SEVERITY = {
  disaster: { rank: 0, bar: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300' },
  high: { rank: 1, bar: 'bg-orange-500', badge: 'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-300' },
  average: { rank: 2, bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300' },
  warning: { rank: 3, bar: 'bg-sky-500', badge: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300' },
};
const severityOf = (ticket) => SEVERITY[(ticket.severity || '').toLowerCase()] || SEVERITY.warning;

const PRODUCT_LINE_META = {
  ftth:    { label: 'FTTH',    Icon: Cable,       tone: 'text-indigo-600 dark:text-indigo-300',    bg: 'bg-indigo-50 dark:bg-indigo-500/10' },
  fttb:    { label: 'FTTB',    Icon: Cable,       tone: 'text-violet-600 dark:text-violet-300',    bg: 'bg-violet-50 dark:bg-violet-500/10' },
  copper:  { label: 'Copper',  Icon: Wifi,        tone: 'text-amber-600 dark:text-amber-300',      bg: 'bg-amber-50 dark:bg-amber-500/10' },
  radio:   { label: 'Radio',   Icon: Radio,       tone: 'text-sky-600 dark:text-sky-300',          bg: 'bg-sky-50 dark:bg-sky-500/10' },
  mobile:  { label: 'Mobile',  Icon: Radio,       tone: 'text-emerald-600 dark:text-emerald-300',  bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
  core:    { label: 'Core',    Icon: ShieldAlert, tone: 'text-rose-600 dark:text-rose-300',        bg: 'bg-rose-50 dark:bg-rose-500/10' },
  ipran:   { label: 'IPRAN',   Icon: Radio,       tone: 'text-teal-600 dark:text-teal-300',        bg: 'bg-teal-50 dark:bg-teal-500/10' },
  tx:      { label: 'TX',      Icon: Radio,       tone: 'text-fuchsia-600 dark:text-fuchsia-300',  bg: 'bg-fuchsia-50 dark:bg-fuchsia-500/10' },
  power:   { label: 'Power',   Icon: Zap,         tone: 'text-lime-600 dark:text-lime-300',        bg: 'bg-lime-50 dark:bg-lime-500/10' },
  other:   { label: 'Other',   Icon: HelpCircle,  tone: 'text-slate-500 dark:text-slate-300',      bg: 'bg-slate-100 dark:bg-slate-700' },
  unknown: { label: 'Other',   Icon: HelpCircle,  tone: 'text-slate-500 dark:text-slate-300',      bg: 'bg-slate-100 dark:bg-slate-700' },
};

const JOB_TYPES = [
  { key: 'installation', label: 'Installation' },
  { key: 'faults',       label: 'Faults' },
  { key: 'survey',       label: 'Survey' },
];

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

function WelcomeToast({ userName, onDismiss }) {
  const [leaving, setLeaving] = useState(false);
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;
  const close = useCallback(() => setLeaving(true), []);

  useEffect(() => {
    const timer = setTimeout(close, GREETING_DURATION_MS);
    return () => clearTimeout(timer);
  }, [close]);

  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(() => dismissRef.current?.(), 300);
    return () => clearTimeout(timer);
  }, [leaving]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-4 top-4 z-50 mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 pr-2 shadow-xl transition-all duration-300 dark:border-slate-700 dark:bg-slate-800 ${
        leaving ? '-translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
        <Sparkles size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-semibold ${heading}`}>{greeting(userName)}</p>
        <p className={`truncate text-xs ${muted}`}>Have a productive day ahead.</p>
      </div>
      <button onClick={close} aria-label="Dismiss greeting"
        className={`rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white ${focusRing}`}>
        <X size={16} />
      </button>
    </div>
  );
}

function JobCard({ ticket, layout, onOpen }) {
  const isList = layout === 'list';
  const { bar, badge } = severityOf(ticket);
  const age = timeAgo(ticket.created_at);

  return (
    <button onClick={onOpen}
      className={`${card} ${focusRing} group flex w-full overflow-hidden text-left transition hover:border-indigo-400 active:scale-[0.99] dark:hover:border-indigo-500 h-full`}>
      <span className={`w-1.5 shrink-0 ${bar}`} aria-hidden="true" />
      <span className={`flex min-w-0 flex-1 flex-col gap-2 ${isList ? 'p-3.5 sm:p-5' : 'p-3 sm:gap-2.5 sm:p-4'}`}>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset sm:text-xs ${badge}`}>
            {ticket.severity || 'Warning'}
          </span>
          {ticket.sla_breached && (
            <span className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400">
              <ShieldAlert size={12} /> SLA risk
            </span>
          )}
          {age && (
            <span className={`ml-auto flex items-center gap-1 text-xs ${muted}`}><Clock size={12} /> {age}</span>
          )}
        </span>

        <span className={`font-bold leading-snug sm:text-lg ${isList ? 'text-base' : 'text-sm'} ${heading} ${isList ? 'line-clamp-1' : 'line-clamp-2'}`}>
          {ticket.title}
        </span>
        <span className={`text-sm leading-relaxed sm:text-base ${muted} ${isList ? 'line-clamp-2' : 'line-clamp-3'}`}>
          {ticket.description || 'No description provided.'}
        </span>

        {!isList && ticket.region && (
          <span className={`hidden items-center gap-1.5 truncate text-sm sm:flex ${muted}`}>
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">{ticket.region}</span>
          </span>
        )}

        <span className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              {(ticket.status || '').replace(/_/g, ' ')}
            </span>
            {ticket.region && (
              <span className={`flex min-w-0 items-center gap-1 text-xs ${muted} ${isList ? '' : 'sm:hidden'}`}>
                <MapPin size={12} className="shrink-0" />
                <span className="truncate">{ticket.region}</span>
              </span>
            )}
          </span>
          <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
}

function ViewToggle({ value, onChange }) {
  const options = [['grid', 'Grid view', LayoutGrid], ['list', 'List view', List]];
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-700" role="group" aria-label="Job view mode">
      {options.map(([mode, label, Icon]) => (
        <button key={mode} type="button" onClick={() => onChange(mode)} aria-label={label} aria-pressed={value === mode} title={label}
          className={`inline-flex h-9 w-9 items-center justify-center rounded-md transition ${focusRing} ${
            value === mode
              ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
          }`}>
          <Icon size={18} />
        </button>
      ))}
    </div>
  );
}

/* ─── Job Summary Card (shows only qualified product lines from backend) ─── */
function JobSummaryCard({ summary, loading }) {
  if (loading) {
    return (
      <div className={`${card} p-5`}>
        <div className="mb-4 h-5 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-700/50" />
          ))}
        </div>
      </div>
    );
  }

  const keys = summary ? Object.keys(summary) : [];

  return (
    <div className={`${card} p-5`}>
      <div className="mb-4 flex items-center justify-between">
        <h3 className={`flex items-center gap-2 text-base font-bold ${heading}`}>
          <FileText size={16} className="text-indigo-500" />
          Job Summary
        </h3>
        <span className={`text-xs ${muted}`}>your qualified product lines</span>
      </div>

      {keys.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          No product lines assigned to your specialties yet. Contact your admin.
        </div>
      ) : (
        <div className={`grid grid-cols-2 gap-3 ${
          keys.length >= 4 ? 'lg:grid-cols-4' :
          keys.length === 3 ? 'lg:grid-cols-3' :
          keys.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-1'
        }`}>
          {keys.map((key) => {
            const meta = PRODUCT_LINE_META[key] || PRODUCT_LINE_META.other;
            const { label, Icon, tone, bg } = meta;
            const counts = summary[key] || { installation: 0, faults: 0, survey: 0 };
            const total = counts.installation + counts.faults + counts.survey;
            return (
              <div key={key} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/60">
                <div className="mb-3 flex items-center justify-between">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${bg} ${tone}`}>
                    <Icon size={16} />
                  </div>
                  <span className={`text-2xl font-extrabold tabular-nums leading-none ${heading}`}>{total}</span>
                </div>
                <p className={`mb-3 text-xs font-semibold uppercase tracking-wide ${muted}`}>{label}</p>
                <div className="space-y-1.5">
                  {JOB_TYPES.map(({ key: jtKey, label: jtLabel }) => (
                    <div key={jtKey} className="flex items-center justify-between text-xs">
                      <span className={muted}>{jtLabel}</span>
                      <span className={`font-semibold tabular-nums ${heading}`}>{counts[jtKey] || 0}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─── Team Card ─── */
function TeamCard({ teamData, loading }) {
  if (loading) {
    return (
      <div className={`${card} p-5`}>
        <div className="mb-4 h-5 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 animate-pulse rounded-full bg-slate-200 dark:bg-slate-700" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-3 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      </div>
    );
  }

  const team = teamData?.team;
  const members = teamData?.members || [];

  if (!team) {
    return (
      <div className={`${card} p-5`}>
        <h3 className={`mb-3 flex items-center gap-2 text-base font-bold ${heading}`}>
          <Users size={16} className="text-indigo-500" />
          My Team
        </h3>
        <p className={`text-sm ${muted}`}>You're not currently assigned to a team.</p>
      </div>
    );
  }

  const AVATAR_COLORS = [
    'from-indigo-500 to-violet-600',
    'from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
    'from-sky-500 to-cyan-600',
  ];

  return (
    <div className={`${card} p-5`}>
      <div className="mb-4 flex items-center justify-between">
        <h3 className={`flex items-center gap-2 text-base font-bold ${heading}`}>
          <Users size={16} className="text-indigo-500" />
          {team.name}
        </h3>
        <span className={`text-xs ${muted}`}>
          {members.length} member{members.length !== 1 ? 's' : ''}
        </span>
      </div>

      {team.description && (
        <p className={`mb-4 text-sm ${muted}`}>{team.description}</p>
      )}

      <ul className="space-y-3">
        {members.map((m, i) => (
          <li key={m.technician_id} className="flex items-center gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${AVATAR_COLORS[i % AVATAR_COLORS.length]} text-sm font-bold text-white`}>
              {m.initials || '?'}
            </div>
            <div className="min-w-0 flex-1">
              <p className={`truncate text-sm font-semibold ${heading}`}>
                {m.name}
                {m.role === 'Lead' && (
                  <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                    Lead
                  </span>
                )}
              </p>
              <p className={`truncate text-xs ${muted}`}>{m.specialty || 'General'}</p>
            </div>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
              (m.status || '').toLowerCase() === 'available'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                : (m.status || '').toLowerCase() === 'on_job'
                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
            }`}>
              {m.status || 'Unknown'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function EngineerDashboard() {
  const cachedActive = getCachedShiftActive();
  const initialShiftActive = cachedActive !== null ? cachedActive : isShiftStarted();

  const [tickets, setTickets] = useState([]);
  const [resolvedToday, setResolvedToday] = useState(0);
  const [totalResolved, setTotalResolved] = useState(0);
  const [loading, setLoading] = useState(true);
  const [profileChecked, setProfileChecked] = useState(false);
  const [forceShiftDate, setForceShiftDate] = useState(null);
  const [forceLocked, setForceLocked] = useState(false);
  const [shiftActive, setShiftActive] = useState(initialShiftActive);
  const [userName, setUserName] = useState('');
  const [showWelcome, setShowWelcome] = useState(false);
  const [viewMode, setViewMode] = useState(() => {
    try { return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'; } catch { return 'grid'; }
  });

  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [teamData, setTeamData] = useState(null);
  const [teamLoading, setTeamLoading] = useState(true);

  const navigate = useNavigate();
  const { isOffline } = useOffline();

  const token = localStorage.getItem('token');
  const hadForceShiftRef = useRef(false);
  const trackingStartedRef = useRef(false);

  useEffect(() => { cacheShiftActive(shiftActive); }, [shiftActive]);
  useEffect(() => { try { localStorage.setItem(VIEW_KEY, viewMode); } catch { /* ignore */ } }, [viewMode]);

  useEffect(() => {
    try {
      const key = `${GREETING_SHOWN_KEY}_${new Date().toISOString().slice(0, 10)}`;
      if (!sessionStorage.getItem(key)) {
        setShowWelcome(true);
        sessionStorage.setItem(key, '1');
      }
    } catch { /* ignore */ }
    try {
      const cached = JSON.parse(localStorage.getItem('user_info_cache') || '{}');
      if (cached.name) setUserName(cached.name);
    } catch { /* ignore */ }
  }, []);

  const hideWelcome = useCallback(() => setShowWelcome(false), []);

  const stopLocalTracking = () => {
    try { sessionStorage.removeItem('loc_tracking'); } catch { /* ignore */ }
    if (window.__engWatchId && navigator.geolocation) {
      navigator.geolocation.clearWatch(window.__engWatchId);
      window.__engWatchId = null;
    }
    trackingStartedRef.current = false;
    if (token) {
      fetch(`${API_URL}/engineer/location/stop`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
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
          lat: pos.coords.latitude, lng: pos.coords.longitude,
          accuracy_m: pos.coords.accuracy, is_tracking: true,
        }),
      }).catch(() => {});
    };

    navigator.geolocation.getCurrentPosition(send, () => {}, { enableHighAccuracy: true, timeout: 8000, maximumAge: 5000 });
    window.__engWatchId = navigator.geolocation.watchPosition(send, () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 });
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
        setProfileChecked(true);

        if (techStatus === 'offline') {
          stopLocalTracking();
          forceLogout();
          return;
        }

        const forcedToday = forced && isShiftStarted(forced);

        if (locked) {
          hadForceShiftRef.current = false;
          setShiftActive(false); setTickets([]); stopLocalTracking();
        } else if (forcedToday) {
          hadForceShiftRef.current = true;
          setShiftActive(true); startLocalTracking();
        } else if (hadForceShiftRef.current && !forcedToday) {
          hadForceShiftRef.current = false;
          setShiftActive(false); setTickets([]); stopLocalTracking();
        } else if (shiftActiveFromApi === true) {
          setShiftActive(true); startLocalTracking();
        } else if (shiftActiveFromApi === false) {
          setShiftActive(false); setTickets([]); stopLocalTracking();
        } else if (shiftActive && !forcedToday && !isShiftStarted()) {
          setShiftActive(false); setTickets([]); stopLocalTracking();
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
    return () => { cancelled = true; clearInterval(interval); };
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
      } finally { setLoading(false); }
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
    fetchData(); fetchResolved();
    const interval = setInterval(() => { fetchData(); fetchResolved(); }, 5000);
    return () => clearInterval(interval);
  }, [shiftActive, token]);

  useEffect(() => {
    if (!shiftActive || !token) return undefined;
    let cancelled = false;

    const fetchSummary = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/jobs/summary`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cancelled) setSummary(res.data || null);
      } catch (err) {
        if (!cancelled) console.warn('summary fetch failed', err?.response?.status);
      } finally {
        if (!cancelled) setSummaryLoading(false);
      }
    };

    const fetchTeam = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/team`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cancelled) setTeamData(res.data || null);
      } catch (err) {
        if (!cancelled) console.warn('team fetch failed', err?.response?.status);
      } finally {
        if (!cancelled) setTeamLoading(false);
      }
    };

    fetchSummary();
    fetchTeam();
    const interval = setInterval(() => { if (!document.hidden) { fetchSummary(); fetchTeam(); } }, 15000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [shiftActive, token]);

  const sortedTickets = useMemo(
    () => [...tickets].sort((a, b) =>
      (b.sla_breached ? 1 : 0) - (a.sla_breached ? 1 : 0) ||
      severityOf(a).rank - severityOf(b).rank ||
      new Date(b.created_at || 0) - new Date(a.created_at || 0)),
    [tickets]
  );

  const handleBeginShift = () => {
    if (forceLocked || isOffline) return;
    startShift();
    broadcastShiftStarted();
    setShiftActive(true);
    startLocalTracking();
  };

  if (!profileChecked && !shiftActive) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <Loader2 size={32} className="animate-spin text-slate-400 mb-3" />
        <p className={`text-sm ${muted}`}>Checking your shift…</p>
      </div>
    );
  }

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
        {canBegin && !isOffline && (
          <button onClick={handleBeginShift}
            className={`w-full rounded-2xl py-4 text-base font-semibold text-white shadow-lg transition active:scale-[0.98] ${focusRing}`}
            style={{ backgroundColor: 'var(--tenant-primary)' }}>
            Begin shift
          </button>
        )}
        {canBegin && isOffline && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <WifiOff size={14} className="mt-0.5 shrink-0" />
            <span>You're offline. Reconnect to the internet to begin your shift.</span>
          </div>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex w-full flex-col gap-3" aria-busy="true">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800 sm:h-24" />)}
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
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
  const open = (ticket) => () => navigate(`/engineer/jobs/${ticket.id}`);

  return (
    <div className="flex w-full flex-col gap-3 pb-24 sm:gap-4 md:pb-6">
      {showWelcome && <WelcomeToast userName={userName} onDismiss={hideWelcome} />}

      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className={`text-lg font-bold sm:text-2xl ${heading}`}>My Dashboard</h1>
          <p className={`text-xs sm:text-sm ${muted}`}>
            <span className="sm:hidden">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
            <span className="hidden sm:inline">Your assigned jobs and daily workload.</span>
          </p>
        </div>
        <span className="mt-1 inline-flex items-center gap-2 rounded-full bg-emerald-50 sm:hidden px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-500 motion-safe:animate-pulse" aria-hidden="true" />
          On shift
        </span>
      </header>

      <dl className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, Icon, tone }) => (
          <div key={label} className={`${card} flex items-center gap-3 p-3 sm:flex-col sm:gap-2 sm:text-center`}>
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${tone}`}>
              <Icon size={16} className="sm:hidden" aria-hidden="true" />
              <Icon size={18} className="hidden sm:block" aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col-reverse sm:items-center sm:gap-2">
              <dd className={`text-2xl font-extrabold leading-none tracking-tight tabular-nums sm:text-3xl ${heading}`}>{value}</dd>
              <dt className={`truncate text-[11px] font-medium sm:text-xs ${muted}`}>{label}</dt>
            </div>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <JobSummaryCard summary={summary} loading={summaryLoading} />
        </div>
        <TeamCard teamData={teamData} loading={teamLoading} />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className={`text-base font-bold sm:text-lg ${heading}`}>Assigned to you</h2>
          <div className="flex items-center gap-2">
            <ViewToggle value={viewMode} onChange={setViewMode} />
            <button onClick={() => navigate('/engineer/today-report')}
              className={`hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 ${focusRing}`}>
              <FileText size={16} /> Today's report
            </button>
            <button onClick={() => navigate('/engineer/jobs')}
              className={`inline-flex min-h-[40px] items-center gap-0.5 rounded-md px-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 ${focusRing}`}>
              View all <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {tickets.length === 0 ? (
          <div className={`${card} flex flex-col items-center px-6 py-14 text-center`}>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10">
              <CheckCircle size={24} />
            </div>
            <p className={`font-medium ${heading}`}>You're all caught up</p>
            <p className={`mt-1 text-sm ${muted}`}>No jobs are assigned to you right now.</p>
          </div>
        ) : viewMode === 'grid' ? (
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
            {sortedTickets.slice(0, 8).map((ticket) => (
              <li key={ticket.id}><JobCard ticket={ticket} layout="grid" onOpen={open(ticket)} /></li>
            ))}
          </ul>
        ) : (
          <ul className="grid grid-cols-1 gap-2.5 sm:gap-3 md:grid-cols-2">
            {sortedTickets.map((ticket) => (
              <li key={ticket.id}><JobCard ticket={ticket} layout="list" onOpen={open(ticket)} /></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
import { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useTheme } from './ThemeContext';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  AreaChart, Area, PieChart, Pie, Cell, LabelList,
} from 'recharts';
import {
  AlertTriangle, CheckCircle2, Users, Clock, ArrowRight, WifiOff, Inbox,
} from 'lucide-react';
import { useTerminology } from './TerminologyContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_MS = 2000;
const REQUEST_TIMEOUT_MS = 8000;

// Fit-to-screen settings
const BOTTOM_GAP = 24;   // breathing room under the dashboard
const MIN_HEIGHT = 480;  // only on extremely short screens does the page scroll

const SEVERITY = [
  { key: 'disaster', name: 'Disaster', color: '#ef4444' },
  { key: 'high', name: 'High', color: '#f97316' },
  { key: 'average', name: 'Average', color: '#eab308' },
  { key: 'warning', name: 'Warning', color: '#3b82f6' },
];
const SEVERITY_COLOR = Object.fromEntries(SEVERITY.map((s) => [s.key, s.color]));

const isResolved = (s) => s === 'resolved' || s === 'closed';

function relativeTime(value, now) {
  const ms = new Date(value).getTime();
  if (Number.isNaN(ms)) return '';
  const s = Math.max(0, Math.floor((now - ms) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function useIsDesktop() {
  const query = '(min-width: 1024px)';
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return matches;
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

function Panel({ title, subtitle, action, children }) {
  return (
    <section className="flex h-full min-h-0 flex-col rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="flex shrink-0 items-start justify-between gap-3 px-4 pt-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-gray-900 dark:text-white">{title}</h2>
          {subtitle && <p className="truncate text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="min-h-0 flex-1 p-4 pt-2">{children}</div>
    </section>
  );
}

// Gives charts a definite size so they always fill whatever space the panel has.
function ChartBox({ children }) {
  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-0">{children}</div>
    </div>
  );
}

function EmptyChart({ label = 'No data yet' }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400 dark:text-gray-500">
      <Inbox size={24} />
      <span className="text-sm">{label}</span>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, hint, tone, alert }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    red: 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400',
  };
  return (
    <div
      className={`flex min-w-0 items-center gap-3 rounded-xl border bg-white p-3 shadow-sm transition-colors dark:bg-gray-800 ${
        alert ? 'border-red-300 dark:border-red-500/50' : 'border-gray-200 dark:border-gray-700'
      }`}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-gray-500 dark:text-gray-400 sm:text-sm">{label}</p>
        <p className="text-2xl font-bold leading-tight tabular-nums tracking-tight text-gray-900 dark:text-white">{value}</p>
        <p className="hidden truncate text-[11px] text-gray-500 dark:text-gray-400 sm:block">{hint}</p>
      </div>
    </div>
  );
}

function LiveIndicator({ status, lastUpdated }) {
  const live = status === 'live';
  return (
    <div
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
        live
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400'
          : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400'
      }`}
      role="status"
    >
      {live ? (
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
      ) : (
        <WifiOff size={13} />
      )}
      {live ? 'Live' : 'Connection lost, retrying'}
      {lastUpdated && (
        <span className="hidden tabular-nums opacity-70 sm:inline">
          {live ? '· ' : '· last update '}
          {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Dashboard() {
  const theme = useTheme();
  const isDark = theme?.isDark ?? true;
  const { t, tp } = useTerminology();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();

  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState('live'); // 'live' | 'offline'
  const [lastUpdated, setLastUpdated] = useState(null);
  const [freshIds, setFreshIds] = useState(() => new Set());
  const [mobileTab, setMobileTab] = useState('activity');
  const [height, setHeight] = useState(null);

  const token = localStorage.getItem('token');

  const rootRef = useRef(null);
  const snapshot = useRef({ tickets: '', technicians: '' });
  const seenIds = useRef(null);
  const failures = useRef(0);
  const fadeTimers = useRef([]);

  /* ---------- fit the dashboard to the visible screen ---------- */
  useLayoutEffect(() => {
    const measure = () => {
      if (!rootRef.current) return;
      const top = Math.max(0, rootRef.current.getBoundingClientRect().top);
      const viewport = window.visualViewport?.height ?? window.innerHeight;
      setHeight(Math.max(MIN_HEIGHT, Math.floor(viewport - top - BOTTOM_GAP)));
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, []);

  /* ---------- silent refresh ---------- */
  const refresh = useCallback(async (signal) => {
    const config = {
      headers: { Authorization: `Bearer ${token}` },
      timeout: REQUEST_TIMEOUT_MS,
      signal,
    };
    try {
      const [ticketsRes, techRes] = await Promise.all([
        axios.get(`${API_URL}/tickets/`, config),
        axios.get(`${API_URL}/technicians/`, config),
      ]);
      const nextTickets = ticketsRes.data || [];
      const nextTechs = techRes.data || [];

      // Only touch state when something changed, so charts don't redraw every 2s.
      const tJson = JSON.stringify(nextTickets);
      if (tJson !== snapshot.current.tickets) {
        snapshot.current.tickets = tJson;

        const ids = new Set(nextTickets.map((x) => x.id));
        if (seenIds.current) {
          const arrived = [...ids].filter((id) => !seenIds.current.has(id));
          if (arrived.length) {
            setFreshIds((prev) => new Set([...prev, ...arrived]));
            const timer = setTimeout(() => {
              setFreshIds((prev) => {
                const next = new Set(prev);
                arrived.forEach((id) => next.delete(id));
                return next;
              });
            }, 8000);
            fadeTimers.current.push(timer);
          }
        }
        seenIds.current = ids;
        setTickets(nextTickets);
      } else if (!seenIds.current) {
        seenIds.current = new Set(nextTickets.map((x) => x.id));
      }

      const techJson = JSON.stringify(nextTechs);
      if (techJson !== snapshot.current.technicians) {
        snapshot.current.technicians = techJson;
        setTechnicians(nextTechs);
      }

      failures.current = 0;
      setStatus('live');
      setLastUpdated(new Date());
      setLoaded(true);
    } catch (err) {
      if (axios.isCancel(err)) return;
      failures.current += 1;
      console.error('Dashboard refresh failed:', err);
      if (failures.current >= 2) setStatus('offline');
      setLoaded(true);
    }
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    let timer;
    const controller = new AbortController();

    const tick = async () => {
      if (cancelled) return;
      if (!document.hidden) await refresh(controller.signal);
      if (!cancelled) timer = setTimeout(tick, POLL_MS); // next run only after this one ends
    };
    tick();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
      fadeTimers.current.forEach(clearTimeout);
    };
  }, [refresh]);

  /* ---------- derived data ---------- */
  const stats = useMemo(() => {
    const active = tickets.filter((x) => !isResolved(x.status));
    const resolved = tickets.filter((x) => isResolved(x.status));
    const breaches = tickets.filter((x) => x.sla_breached && x.status !== 'resolved');
    const available = technicians.filter((x) => x.status === 'available');
    return { active, resolved, breaches, available };
  }, [tickets, technicians]);

  const regionData = useMemo(() => {
    const map = new Map();
    tickets.forEach((x) => {
      const r = x.region || 'Unassigned';
      map.set(r, (map.get(r) || 0) + 1);
    });
    return [...map.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [tickets]);

  const severityData = useMemo(
    () => SEVERITY.map((s) => ({
      name: s.name,
      color: s.color,
      value: tickets.filter((x) => x.severity?.toLowerCase() === s.key).length,
    })).filter((s) => s.value > 0),
    [tickets],
  );
  const severityTotal = severityData.reduce((sum, s) => sum + s.value, 0);

  const trendData = useMemo(() => {
    const map = new Map();
    tickets.forEach((x) => {
      const d = new Date(x.created_at);
      if (Number.isNaN(d.getTime())) return;
      const key = d.toISOString().slice(0, 10);
      map.set(key, (map.get(key) || 0) + 1);
    });
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([key, alerts]) => ({
        date: new Date(key).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        alerts,
      }));
  }, [tickets]);

  const recentActivity = useMemo(
    () => [...tickets]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 20),
    [tickets],
  );

  /* ---------- chart styling ---------- */
  const axis = isDark ? '#9ca3af' : '#6b7280';
  const grid = isDark ? '#374151' : '#e5e7eb';
  const tooltipStyle = {
    backgroundColor: isDark ? '#111827' : '#ffffff',
    border: `1px solid ${grid}`,
    borderRadius: 8,
    color: isDark ? '#f9fafb' : '#111827',
    fontSize: 12,
    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
  };

  const now = Date.now();

  /* ---------- panels ---------- */
  const trendPanel = (
    <Panel title={`${t('jobs', 'Jobs')} trend`} subtitle="Last 14 days with activity">
      {trendData.length === 0 ? <EmptyChart /> : (
        <ChartBox>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
              <XAxis dataKey="date" stroke={axis} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis stroke={axis} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: grid }} />
              <Area
                type="monotone"
                dataKey="alerts"
                name="Alerts"
                stroke="#2563eb"
                strokeWidth={2.5}
                fill="url(#trendFill)"
                dot={{ r: 3, fill: '#2563eb' }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartBox>
      )}
    </Panel>
  );

  const severityPanel = (
    <Panel title="Severity" subtitle="Share of all alerts">
      {severityData.length === 0 ? <EmptyChart /> : (
        <div className="flex h-full items-center gap-3">
          <div className="relative h-full min-w-0 flex-1">
            <ChartBox>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius="62%"
                    outerRadius="92%"
                    paddingAngle={3}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {severityData.map((s) => <Cell key={s.name} fill={s.color} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </ChartBox>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold tabular-nums text-gray-900 dark:text-white">{severityTotal}</span>
              <span className="text-[11px] text-gray-500 dark:text-gray-400">alerts</span>
            </div>
          </div>
          <ul className="w-28 shrink-0 space-y-2 sm:w-32">
            {severityData.map((s) => (
              <li key={s.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </span>
                <span className="font-semibold tabular-nums text-gray-900 dark:text-white">{s.value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );

  const regionsPanel = (
    <Panel title="Top 8 regions" subtitle="By number of alerts">
      {regionData.length === 0 ? <EmptyChart /> : (
        <ChartBox>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={regionData} layout="vertical" margin={{ top: 0, right: 32, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={grid} horizontal={false} />
              <XAxis type="number" stroke={axis} allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis dataKey="name" type="category" stroke={axis} tick={{ fontSize: 11 }} width={96} tickLine={false} axisLine={false} interval={0} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }} />
              <Bar dataKey="value" name="Alerts" fill="#2563eb" radius={[0, 6, 6, 0]} maxBarSize={18} isAnimationActive={false}>
                <LabelList dataKey="value" position="right" style={{ fill: axis, fontSize: 11 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartBox>
      )}
    </Panel>
  );

  const activityPanel = (
    <Panel
      title="Recent activity"
      subtitle="Newest alerts first"
      action={(
        <button
          onClick={() => navigate('/jobs')}
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
        >
          View all <ArrowRight size={12} />
        </button>
      )}
    >
      {recentActivity.length === 0 ? (
        <EmptyChart label="No alerts yet" />
      ) : (
        <ul className="-mx-2 h-full divide-y divide-gray-100 overflow-y-auto dark:divide-gray-700/60">
          {recentActivity.map((item) => {
            const fresh = freshIds.has(item.id);
            const sevColor = SEVERITY_COLOR[item.severity?.toLowerCase()] || '#9ca3af';
            const resolved = isResolved(item.status);
            return (
              <li
                key={item.id}
                className={`flex gap-3 rounded-lg px-2 py-2.5 transition-colors duration-700 ${
                  fresh ? 'bg-blue-50 dark:bg-blue-500/10' : ''
                }`}
              >
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: sevColor }} title={item.severity || 'Unknown severity'} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                      {item.title}
                      {fresh && (
                        <span className="ml-2 rounded bg-blue-600 px-1.5 py-0.5 align-middle text-[10px] font-bold text-white">NEW</span>
                      )}
                    </p>
                    <span className="shrink-0 text-xs tabular-nums text-gray-500 dark:text-gray-400">
                      {relativeTime(item.created_at, now)}
                    </span>
                  </div>
                  {item.description && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-gray-500 dark:text-gray-400">{item.description}</p>
                  )}
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                        resolved
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {(item.status || 'unknown').replace(/_/g, ' ')}
                    </span>
                    {item.sla_breached && !resolved && (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-600 dark:bg-red-500/15 dark:text-red-400">
                        SLA breached
                      </span>
                    )}
                    {item.region && <span className="truncate text-xs text-gray-500 dark:text-gray-400">{item.region}</span>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );

  const MOBILE_TABS = [
    { id: 'activity', label: 'Activity', node: activityPanel },
    { id: 'trend', label: 'Trend', node: trendPanel },
    { id: 'severity', label: 'Severity', node: severityPanel },
    { id: 'regions', label: 'Regions', node: regionsPanel },
  ];

  /* ---------------------------------------------------------------- */
  return (
    <div
      ref={rootRef}
      style={height ? { height } : undefined}
      className="flex min-h-0 flex-col gap-3 lg:gap-4"
    >
      {/* Header */}
{/*       <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight text-gray-900 dark:text-white lg:text-2xl">
            Executive Dashboard
          </h1>
          <p className="hidden text-sm text-gray-500 dark:text-gray-400 sm:block">
            Real-time snapshot of your network operations.
          </p>
        </div>
        <LiveIndicator status={status} lastUpdated={lastUpdated} />
      </div> */}

      {!loaded ? (
        <div aria-busy="true" className="flex min-h-0 flex-1 flex-col gap-3 lg:gap-4">
          <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[68px] animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />
            ))}
          </div>
          <div className="min-h-0 flex-1 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <StatCard
              icon={AlertTriangle}
              tone="blue"
              label={`Active ${tp('jobs')}`}
              value={stats.active.length}
              hint={`${tickets.length} total`}
            />
            <StatCard
              icon={CheckCircle2}
              tone="green"
              label="Resolved"
              value={stats.resolved.length}
              hint={tickets.length ? `${Math.round((stats.resolved.length / tickets.length) * 100)}% of all ${tp('jobs').toLowerCase()}` : 'Nothing resolved yet'}
            />
            <StatCard
              icon={Users}
              tone="amber"
              label={t('engineers', 'Engineers')}
              value={`${stats.available.length}/${technicians.length}`}
              hint="Available now"
            />
            <StatCard
              icon={Clock}
              tone="red"
              label="SLA Breaches"
              value={stats.breaches.length}
              hint={stats.breaches.length ? 'Needs attention' : 'All within SLA'}
              alert={stats.breaches.length > 0}
            />
          </div>

          {/* Desktop: 2 x 2 grid that fills the remaining height */}
          {isDesktop ? (
            <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
              <div className="col-span-2 min-h-0">{trendPanel}</div>
              <div className="min-h-0">{severityPanel}</div>
              <div className="col-span-2 min-h-0">{regionsPanel}</div>
              <div className="min-h-0">{activityPanel}</div>
            </div>
          ) : (
            /* Tablet and phone: one panel at a time, so everything still fits the screen */
            <div className="flex min-h-0 flex-1 flex-col gap-3">
              <div role="tablist" aria-label="Dashboard sections" className="flex shrink-0 rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800">
                {MOBILE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={mobileTab === tab.id}
                    onClick={() => setMobileTab(tab.id)}
                    className={`flex-1 rounded-md px-2 py-1.5 text-sm font-medium transition ${
                      mobileTab === tab.id
                        ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                        : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1">
                {MOBILE_TABS.find((tab) => tab.id === mobileTab)?.node}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

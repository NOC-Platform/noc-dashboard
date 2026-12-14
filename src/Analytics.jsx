import { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import { useTheme } from './ThemeContext';
import { useTerminology } from './TerminologyContext';
import {
  TrendingUp, ShieldCheck, Clock, AlertTriangle, WifiOff, Inbox,
} from 'lucide-react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis, Treemap,
} from 'recharts';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_MS = 10000; // silent background refresh
const REQUEST_TIMEOUT_MS = 8000;

// Fit-to-screen settings
const BOTTOM_GAP = 24;
const MIN_HEIGHT = 480;

// Same severity colors as the main dashboard so they mean the same thing everywhere.
const SEVERITY_COLORS = {
  disaster: '#ef4444',
  high: '#f97316',
  average: '#eab308',
  warning: '#3b82f6',
};
const FALLBACK_COLOR = '#8b5cf6';

const isResolved = (s) => s === 'resolved' || s === 'closed';
const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s);

function formatDuration(hours) {
  if (hours == null) return '—';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  return `${hours.toFixed(1)}h`;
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

function Panel({ title, subtitle, children }) {
  return (
    <section className="flex h-full min-h-0 flex-col rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="shrink-0 px-4 pt-3">
        <h2 className="truncate text-sm font-semibold text-gray-900 dark:text-white">{title}</h2>
        {subtitle && <p className="truncate text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>}
      </div>
      <div className="min-h-0 flex-1 p-4 pt-2">{children}</div>
    </section>
  );
}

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
      className={`flex min-w-0 items-center gap-3 rounded-xl border bg-white p-3 shadow-sm dark:bg-gray-800 ${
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

// One block of the regional treemap: darker blue means more alarms.
function TreemapCell({ x, y, width, height, name, value, depth, max, gap }) {
  if (depth < 1 || width <= 0 || height <= 0) return null;
  const intensity = 0.3 + 0.7 * (value / (max || 1));
  const showName = width > 56 && height > 30;
  const showValue = width > 56 && height > 50;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={6}
        fill="#2563eb"
        fillOpacity={intensity}
        stroke={gap}
        strokeWidth={3}
      />
      {showName && (
        <text x={x + 10} y={y + 20} fill="#ffffff" fontSize={12} fontWeight={600}>
          {String(name).length > Math.floor(width / 7.5) ? `${String(name).slice(0, Math.max(3, Math.floor(width / 7.5) - 1))}…` : name}
        </text>
      )}
      {showValue && (
        <text x={x + 10} y={y + 40} fill="#ffffff" fillOpacity={0.85} fontSize={18} fontWeight={700}>
          {value}
        </text>
      )}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Analytics() {
  const theme = useTheme();
  const isDark = theme?.isDark ?? true;
  const { tp } = useTerminology();
  const isDesktop = useIsDesktop();

  const [tickets, setTickets] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState('live');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [mobileTab, setMobileTab] = useState('volume');
  const [height, setHeight] = useState(null);

  const token = localStorage.getItem('token');
  const rootRef = useRef(null);
  const snapshot = useRef('');
  const failures = useRef(0);

  /* ---------- fit the page to the visible screen ---------- */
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
    try {
      const res = await axios.get(`${API_URL}/tickets/`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: REQUEST_TIMEOUT_MS,
        signal,
      });
      const next = res.data || [];
      const json = JSON.stringify(next);
      if (json !== snapshot.current) { // redraw only when something changed
        snapshot.current = json;
        setTickets(next);
      }
      failures.current = 0;
      setStatus('live');
      setLastUpdated(new Date());
      setLoaded(true);
    } catch (err) {
      if (axios.isCancel(err)) return;
      failures.current += 1;
      console.error('Failed to fetch tickets', err);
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
      if (!cancelled) timer = setTimeout(tick, POLL_MS);
    };
    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [refresh]);

  /* ---------- analytics ---------- */
  const analytics = useMemo(() => {
    if (!tickets.length) return null;

    let slaMet = 0;
    let slaBreaches = 0;
    let resolvedCount = 0;
    let totalResolutionMs = 0;
    let validResolutions = 0;
    const regions = new Map();
    const severities = new Map();
    const days = new Map();

    tickets.forEach((tk) => {
      if (tk.sla_breached) slaBreaches += 1; else slaMet += 1;

      const resolved = isResolved(tk.status);
      if (resolved) resolvedCount += 1;
      if (resolved && tk.created_at && tk.resolved_at) {
        const created = new Date(tk.created_at).getTime();
        const done = new Date(tk.resolved_at).getTime();
        if (done > created) {
          totalResolutionMs += done - created;
          validResolutions += 1;
        }
      }

      const region = String(tk.region || tk.customer_region || 'Unknown').replace(' Region', '').trim() || 'Unknown';
      regions.set(region, (regions.get(region) || 0) + 1);

      const sevKey = String(tk.severity || 'warning').toLowerCase();
      severities.set(sevKey, (severities.get(sevKey) || 0) + 1);

      const d = new Date(tk.created_at);
      if (!Number.isNaN(d.getTime())) {
        const key = d.toISOString().slice(0, 10);
        days.set(key, (days.get(key) || 0) + 1);
      }
    });

    const total = tickets.length;
    const slaPercentage = Math.round((slaMet / total) * 100);
    const avgResolutionHrs = validResolutions > 0 ? totalResolutionMs / validResolutions / 3600000 : null;

    const regionData = [...regions.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const severityData = [...severities.entries()]
      .map(([key, value]) => ({
        name: capitalize(key),
        value,
        fill: SEVERITY_COLORS[key] || FALLBACK_COLOR,
      }))
      .sort((a, b) => b.value - a.value);

    const sortedDays = [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-14);
    const volumeData = sortedDays.map(([key, alarms], i) => {
      const window3 = sortedDays.slice(Math.max(0, i - 2), i + 1).map(([, v]) => v);
      const avg = window3.reduce((s, v) => s + v, 0) / window3.length;
      return {
        date: new Date(key).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        alarms,
        average: Math.round(avg * 10) / 10,
      };
    });

    return {
      total,
      resolvedCount,
      openCount: total - resolvedCount,
      slaMet,
      slaBreaches,
      slaPercentage,
      avgResolutionHrs,
      validResolutions,
      regionData,
      severityData,
      volumeData,
    };
  }, [tickets]);

  /* ---------- chart styling ---------- */
  const axis = isDark ? '#9ca3af' : '#6b7280';
  const grid = isDark ? '#374151' : '#e5e7eb';
  const surface = isDark ? '#1f2937' : '#ffffff';
  const tooltipStyle = {
    backgroundColor: isDark ? '#111827' : '#ffffff',
    border: `1px solid ${grid}`,
    borderRadius: 8,
    color: isDark ? '#f9fafb' : '#111827',
    fontSize: 12,
    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
  };

  /* ---------- panels ---------- */
  let panels = null;
  if (analytics) {
    const gaugeColor = analytics.slaPercentage >= 95 ? '#10b981' : analytics.slaPercentage >= 85 ? '#f59e0b' : '#ef4444';
    const severityTotal = analytics.severityData.reduce((s, x) => s + x.value, 0);
    const topRegion = analytics.regionData[0];
    const treemapData = analytics.regionData.slice(0, 12).map((r) => ({ name: r.name, size: r.value }));

    const volume = (
      <Panel title="Daily alarm volume" subtitle="Columns show alarms per day, the line is the 3-day average">
        {analytics.volumeData.length === 0 ? <EmptyChart /> : (
          <ChartBox>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={analytics.volumeData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={grid} />
                <XAxis dataKey="date" stroke={axis} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis stroke={axis} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }} />
                <Bar dataKey="alarms" name="Alarms" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
                <Line
                  type="monotone"
                  dataKey="average"
                  name="3-day average"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartBox>
        )}
      </Panel>
    );

    const severity = (
      <Panel title="Alarms by severity" subtitle="Each ring is a severity, filled by its share">
        <div className="flex h-full items-center gap-3">
          <div className="relative h-full min-w-0 flex-1">
            <ChartBox>
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  data={analytics.severityData}
                  innerRadius="25%"
                  outerRadius="100%"
                  startAngle={90}
                  endAngle={-270}
                  barGap={3}
                >
                  <PolarAngleAxis type="number" domain={[0, severityTotal]} tick={false} angleAxisId={0} />
                  <RadialBar
                    dataKey="value"
                    angleAxisId={0}
                    background={{ fill: grid }}
                    cornerRadius={8}
                    isAnimationActive={false}
                  />
                  <RechartsTooltip contentStyle={tooltipStyle} />
                </RadialBarChart>
              </ResponsiveContainer>
            </ChartBox>
          </div>
          <ul className="w-28 shrink-0 space-y-2 sm:w-32">
            {analytics.severityData.map((s) => (
              <li key={s.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.fill }} />
                  {s.name}
                </span>
                <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                  {s.value}
                  <span className="ml-1 font-normal text-gray-400">{Math.round((s.value / severityTotal) * 100)}%</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Panel>
    );

    const regions = (
      <Panel title="Regional alarm density" subtitle="Larger, darker blocks mean more alarms">
        {treemapData.length === 0 ? <EmptyChart /> : (
          <ChartBox>
            <ResponsiveContainer width="100%" height="100%">
              <Treemap
                data={treemapData}
                dataKey="size"
                nameKey="name"
                isAnimationActive={false}
                content={<TreemapCell max={topRegion?.value} gap={surface} />}
              >
                <RechartsTooltip contentStyle={tooltipStyle} />
              </Treemap>
            </ResponsiveContainer>
          </ChartBox>
        )}
      </Panel>
    );

    const sla = (
      <Panel title="SLA & performance" subtitle="Compliance across all alarms">
        <div className="flex h-full items-center gap-3">
          <div className="relative h-full min-w-0 flex-1">
            <ChartBox>
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  data={[{ name: 'SLA', value: analytics.slaPercentage, fill: gaugeColor }]}
                  innerRadius="72%"
                  outerRadius="100%"
                  startAngle={225}
                  endAngle={-45}
                >
                  <PolarAngleAxis type="number" domain={[0, 100]} tick={false} angleAxisId={0} />
                  <RadialBar dataKey="value" angleAxisId={0} background={{ fill: grid }} cornerRadius={10} isAnimationActive={false} />
                </RadialBarChart>
              </ResponsiveContainer>
            </ChartBox>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold tabular-nums text-gray-900 dark:text-white">{analytics.slaPercentage}%</span>
              <span className="text-[11px] text-gray-500 dark:text-gray-400">compliant</span>
            </div>
          </div>
          <dl className="w-36 shrink-0 space-y-2 text-xs sm:w-44">
            {[
              ['SLA met', analytics.slaMet, 'text-emerald-600 dark:text-emerald-400'],
              ['SLA breached', analytics.slaBreaches, 'text-red-600 dark:text-red-400'],
              ['Avg time to resolve', formatDuration(analytics.avgResolutionHrs), 'text-blue-600 dark:text-blue-400'],
              ['Top region', topRegion ? `${topRegion.name} (${topRegion.value})` : 'N/A', 'text-gray-900 dark:text-white'],
            ].map(([label, value, color]) => (
              <div key={label} className="flex items-baseline justify-between gap-2">
                <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
                <dd className={`truncate text-right font-semibold tabular-nums ${color}`}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Panel>
    );

    panels = { volume, severity, regions, sla };
  }

  const MOBILE_TABS = [
    { id: 'volume', label: 'Volume' },
    { id: 'severity', label: 'Severity' },
    { id: 'regions', label: 'Regions' },
    { id: 'sla', label: 'SLA' },
  ];

  /* ---------------------------------------------------------------- */
  return (
    <div
      ref={rootRef}
      style={height ? { height } : undefined}
      className="flex min-h-0 flex-col gap-3 lg:gap-4"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight text-gray-900 dark:text-white lg:text-2xl">
            Analytics & KPI Insights
          </h1>
          <p className="hidden text-sm text-gray-500 dark:text-gray-400 sm:block">
            Network breakdown, SLA tracking and regional density.
          </p>
        </div>
        <LiveIndicator status={status} lastUpdated={lastUpdated} />
      </div>

      {!loaded ? (
        <div aria-busy="true" className="flex min-h-0 flex-1 flex-col gap-3 lg:gap-4">
          <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[68px] animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />
            ))}
          </div>
          <div className="min-h-0 flex-1 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />
        </div>
      ) : !analytics ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 text-center dark:border-gray-700">
          <Inbox size={32} className="text-gray-400" />
          <p className="mt-3 font-semibold text-gray-900 dark:text-white">Nothing to analyze yet</p>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            No {tp('tickets').toLowerCase()} available to generate analytics.
          </p>
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <StatCard
              icon={TrendingUp}
              tone="blue"
              label="Total Alarms"
              value={analytics.total}
              hint={`${analytics.openCount} open · ${analytics.resolvedCount} resolved`}
            />
            <StatCard
              icon={ShieldCheck}
              tone="green"
              label="SLA Compliance"
              value={`${analytics.slaPercentage}%`}
              hint={`${analytics.slaMet} of ${analytics.total} within SLA`}
            />
            <StatCard
              icon={Clock}
              tone="amber"
              label="Avg Resolution"
              value={formatDuration(analytics.avgResolutionHrs)}
              hint={analytics.validResolutions ? `Across ${analytics.validResolutions} resolved` : 'No resolved alarms yet'}
            />
            <StatCard
              icon={AlertTriangle}
              tone="red"
              label="SLA Breaches"
              value={analytics.slaBreaches}
              hint={analytics.slaBreaches ? 'Needs attention' : 'All within SLA'}
              alert={analytics.slaBreaches > 0}
            />
          </div>

          {isDesktop ? (
            <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
              <div className="col-span-2 min-h-0">{panels.volume}</div>
              <div className="min-h-0">{panels.severity}</div>
              <div className="col-span-2 min-h-0">{panels.regions}</div>
              <div className="min-h-0">{panels.sla}</div>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-3">
              <div role="tablist" aria-label="Analytics sections" className="flex shrink-0 rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800">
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
              <div className="min-h-0 flex-1">{panels[mobileTab]}</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

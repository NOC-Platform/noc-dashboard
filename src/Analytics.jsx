import { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import { useTheme } from './ThemeContext';
import { useTerminology } from './TerminologyContext';
import {
  TrendingUp, ShieldCheck, Clock, AlertTriangle, WifiOff, Inbox,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, Tooltip as RechartsTooltip,
  ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  FunnelChart, Funnel, LabelList,
} from 'recharts';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_MS = 10000; // silent background refresh
const REQUEST_TIMEOUT_MS = 8000;

// Fit-to-screen settings
const DOC_BOTTOM_GAP = 24;   // used when the page itself scrolls
const PANE_BOTTOM_GAP = 4;   // used when a layout container scrolls (its padding is measured separately)
const MIN_HEIGHT = 480;      // only on extremely short screens does the page scroll

const SEVERITY_COLORS = {
  disaster: '#ef4444',
  high: '#f97316',
  average: '#eab308',
  warning: '#3b82f6',
};
const FALLBACK_COLOR = '#8b5cf6';
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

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

function getScrollParent(el) {
  let node = el?.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    if (/(auto|scroll|overlay)/.test(getComputedStyle(node).overflowY)) return node;
    node = node.parentElement;
  }
  return null;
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

// Weekday x hour grid. Darker cells mean more alarms in that hour.
function Heatmap({ grid, max }) {
  return (
    <div
      className="grid h-full w-full"
      style={{
        gridTemplateColumns: '2rem repeat(24, minmax(0, 1fr))',
        gridTemplateRows: 'auto repeat(7, minmax(0, 1fr))',
        gap: 3,
      }}
    >
      <span />
      {Array.from({ length: 24 }, (_, h) => (
        <span key={`h${h}`} className="text-center text-[10px] leading-4 tabular-nums text-gray-400 dark:text-gray-500">
          {h % 3 === 0 ? h : ''}
        </span>
      ))}
      {WEEKDAYS.map((day, d) => (
        <HeatmapRow key={day} day={day} cells={grid[d]} max={max} />
      ))}
    </div>
  );
}

function HeatmapRow({ day, cells, max }) {
  return (
    <>
      <span className="flex items-center text-[11px] text-gray-500 dark:text-gray-400">{day}</span>
      {cells.map((value, h) => (
        <span
          key={h}
          title={`${day} ${String(h).padStart(2, '0')}:00 · ${value} ${value === 1 ? 'alarm' : 'alarms'}`}
          className={`rounded-[3px] ${value === 0 ? 'bg-gray-100 dark:bg-gray-700/40' : ''}`}
          style={value > 0 ? { backgroundColor: `rgba(37, 99, 235, ${0.15 + 0.85 * (value / max)})` } : undefined}
        />
      ))}
    </>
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
  const [mobileTab, setMobileTab] = useState('timing');
  const [height, setHeight] = useState(null);

  const token = localStorage.getItem('token');
  const rootRef = useRef(null);
  const snapshot = useRef('');
  const failures = useRef(0);

  /* ---------- fit the page to the visible screen ---------- */
  useLayoutEffect(() => {
    const measure = () => {
      const el = rootRef.current;
      if (!el) return;
      const parent = getScrollParent(el);
      const viewport = window.visualViewport?.height ?? window.innerHeight;

      // Where the page starts, ignoring how far the user has scrolled.
      const scrolled = parent ? parent.scrollTop : window.scrollY;
      const naturalTop = Math.max(0, el.getBoundingClientRect().top + scrolled);

      let bottom = viewport;
      let gap = DOC_BOTTOM_GAP;
      if (parent) {
        // Stop above the scrolling container's own bottom padding.
        bottom = Math.min(viewport, parent.getBoundingClientRect().bottom);
        gap = PANE_BOTTOM_GAP + (parseFloat(getComputedStyle(parent).paddingBottom) || 0);
      }
      setHeight(Math.max(MIN_HEIGHT, Math.floor(bottom - naturalTop - gap)));
    };

    measure();
    const raf = requestAnimationFrame(measure); // once more after first paint
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    window.visualViewport?.addEventListener('resize', measure);

    let observer;
    const parent = getScrollParent(rootRef.current);
    if (parent && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      observer.observe(parent);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      observer?.disconnect();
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
    let resolvedInSla = 0;
    let totalResolutionMs = 0;
    let validResolutions = 0;
    const regions = new Map();
    const severities = new Map();
    const heat = Array.from({ length: 7 }, () => Array(24).fill(0));

    tickets.forEach((tk) => {
      if (tk.sla_breached) slaBreaches += 1; else slaMet += 1;

      const resolved = isResolved(tk.status);
      if (resolved) {
        resolvedCount += 1;
        if (!tk.sla_breached) resolvedInSla += 1;
      }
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
      const entry = severities.get(sevKey) || { open: 0, resolved: 0 };
      if (resolved) entry.resolved += 1; else entry.open += 1;
      severities.set(sevKey, entry);

      const d = new Date(tk.created_at);
      if (!Number.isNaN(d.getTime())) heat[(d.getDay() + 6) % 7][d.getHours()] += 1;
    });

    const total = tickets.length;
    const regionData = [...regions.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const severityData = [...severities.entries()]
      .map(([key, v]) => ({
        key,
        name: capitalize(key),
        open: v.open,
        resolved: v.resolved,
        color: SEVERITY_COLORS[key] || FALLBACK_COLOR,
      }))
      .sort((a, b) => (b.open + b.resolved) - (a.open + a.resolved));

    let heatMax = 0;
    let peak = null;
    heat.forEach((row, d) => row.forEach((v, h) => {
      if (v > heatMax) { heatMax = v; peak = { day: WEEKDAYS[d], hour: h, value: v }; }
    }));

    return {
      total,
      resolvedCount,
      openCount: total - resolvedCount,
      resolvedInSla,
      slaMet,
      slaBreaches,
      slaPercentage: Math.round((slaMet / total) * 100),
      avgResolutionHrs: validResolutions > 0 ? totalResolutionMs / validResolutions / 3600000 : null,
      validResolutions,
      regionData,
      severityData,
      heat,
      heatMax,
      peak,
    };
  }, [tickets]);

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

  /* ---------- panels ---------- */
  let panels = null;
  if (analytics) {
    const topRegions = analytics.regionData.slice(0, 7);
    const topRegion = analytics.regionData[0];

    const timing = (
      <Panel
        title="When alarms hit"
        subtitle={analytics.peak
          ? `Busiest: ${analytics.peak.day} at ${String(analytics.peak.hour).padStart(2, '0')}:00 (${analytics.peak.value} ${analytics.peak.value === 1 ? 'alarm' : 'alarms'}). Darker means more.`
          : 'Alarms by weekday and hour of day'}
      >
        {analytics.heatMax === 0 ? <EmptyChart /> : <Heatmap grid={analytics.heat} max={analytics.heatMax} />}
      </Panel>
    );

    const severity = (
      <Panel title="Severity and status" subtitle="Open versus resolved alarms for each severity">
        <ChartBox>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.severityData} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={grid} horizontal={false} />
              <XAxis type="number" stroke={axis} allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis
                dataKey="name"
                type="category"
                width={84}
                tickLine={false}
                axisLine={false}
                interval={0}
                tick={({ x, y, payload }) => {
                  const row = analytics.severityData.find((s) => s.name === payload.value);
                  return (
                    <g transform={`translate(${x},${y})`}>
                      <circle cx={-76} cy={0} r={4} fill={row?.color || FALLBACK_COLOR} />
                      <text x={-66} y={0} dy={4} fill={axis} fontSize={11}>{payload.value}</text>
                    </g>
                  );
                }}
              />
              <RechartsTooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }} />
              <Legend verticalAlign="bottom" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="open" name="Open" stackId="status" fill="#2563eb" maxBarSize={22} isAnimationActive={false} />
              <Bar dataKey="resolved" name="Resolved" stackId="status" fill="#10b981" maxBarSize={22} radius={[0, 4, 4, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartBox>
      </Panel>
    );

    const regions = (
      <Panel title="Regional footprint" subtitle={topRegions.length >= 3 ? 'Top regions by alarm count' : 'Alarms by region'}>
        {topRegions.length < 3 ? (
          <ul className="flex h-full flex-col justify-center gap-3">
            {topRegions.map((r) => (
              <li key={r.name}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-gray-600 dark:text-gray-300">{r.name}</span>
                  <span className="font-semibold tabular-nums text-gray-900 dark:text-white">{r.value}</span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-700">
                  <div className="h-2 rounded-full bg-blue-600" style={{ width: `${(r.value / topRegion.value) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ChartBox>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={topRegions} outerRadius="72%" margin={{ top: 4, right: 24, bottom: 4, left: 24 }}>
                <PolarGrid stroke={grid} />
                <PolarAngleAxis dataKey="name" tick={{ fill: axis, fontSize: 11 }} />
                <PolarRadiusAxis angle={90} tick={false} axisLine={false} />
                <RechartsTooltip contentStyle={tooltipStyle} />
                <Radar
                  dataKey="value"
                  name="Alarms"
                  stroke="#2563eb"
                  strokeWidth={2}
                  fill="#2563eb"
                  fillOpacity={0.3}
                  dot={{ r: 3, fill: '#2563eb' }}
                  isAnimationActive={false}
                />
              </RadarChart>
            </ResponsiveContainer>
          </ChartBox>
        )}
      </Panel>
    );

    const funnelData = [
      { name: 'Raised', value: analytics.total, fill: '#1d4ed8' },
      { name: 'Resolved', value: analytics.resolvedCount, fill: '#3b82f6' },
      { name: 'Resolved within SLA', value: analytics.resolvedInSla, fill: '#10b981' },
    ];

    const lifecycle = (
      <Panel title="Alarm lifecycle and SLA" subtitle="From raised to resolved within SLA">
        <div className="flex h-full items-center gap-4">
          <div className="h-full min-w-0 flex-1">
            <ChartBox>
              <ResponsiveContainer width="100%" height="100%">
                <FunnelChart margin={{ top: 0, right: 8, bottom: 0, left: 8 }}>
                  <RechartsTooltip contentStyle={tooltipStyle} />
                  <Funnel dataKey="value" nameKey="name" data={funnelData} isAnimationActive={false} stroke="none">
                    <LabelList position="center" fill="#ffffff" stroke="none" fontSize={13} fontWeight={700} dataKey="value" />
                  </Funnel>
                </FunnelChart>
              </ResponsiveContainer>
            </ChartBox>
          </div>
          <dl className="w-44 shrink-0 space-y-2 text-xs sm:w-52">
            {funnelData.map((f) => (
              <div key={f.name} className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: f.fill }} />
                  {f.name}
                </dt>
                <dd className="font-semibold tabular-nums text-gray-900 dark:text-white">
                  {Math.round((f.value / analytics.total) * 100)}%
                </dd>
              </div>
            ))}
            <div className="my-1 border-t border-gray-100 dark:border-gray-700" />
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-gray-500 dark:text-gray-400">SLA breached</dt>
              <dd className="font-semibold tabular-nums text-red-600 dark:text-red-400">{analytics.slaBreaches}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-gray-500 dark:text-gray-400">Avg time to resolve</dt>
              <dd className="font-semibold tabular-nums text-blue-600 dark:text-blue-400">{formatDuration(analytics.avgResolutionHrs)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-gray-500 dark:text-gray-400">Top region</dt>
              <dd className="truncate text-right font-semibold text-gray-900 dark:text-white">
                {topRegion ? `${topRegion.name} (${topRegion.value})` : 'N/A'}
              </dd>
            </div>
          </dl>
        </div>
      </Panel>
    );

    panels = { timing, severity, regions, lifecycle };
  }

  const MOBILE_TABS = [
    { id: 'timing', label: 'Timing' },
    { id: 'severity', label: 'Severity' },
    { id: 'regions', label: 'Regions' },
    { id: 'lifecycle', label: 'SLA' },
  ];

  /* ---------------------------------------------------------------- */
  return (
    <div
      ref={rootRef}
      style={height ? { height } : undefined}
      className="flex min-h-0 flex-col gap-3 overflow-hidden lg:gap-4"
    >
      {/* Header */}
{/*       <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight text-gray-900 dark:text-white lg:text-2xl">
            Analytics & KPI Insights
          </h1>
          <p className="hidden text-sm text-gray-500 dark:text-gray-400 sm:block">
            Alarm timing, severity, regions and SLA performance.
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
              <div className="col-span-2 min-h-0">{panels.timing}</div>
              <div className="min-h-0">{panels.severity}</div>
              <div className="min-h-0">{panels.regions}</div>
              <div className="col-span-2 min-h-0">{panels.lifecycle}</div>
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

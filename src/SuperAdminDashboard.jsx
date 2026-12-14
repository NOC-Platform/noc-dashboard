import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Building2, Users, Ticket, Activity, TrendingUp, TrendingDown, ArrowUpRight, Layers, Zap, AlertTriangle } from 'lucide-react';
import { useSuperAdminTheme } from './SuperAdminThemeContext';
import {
  AreaChart, Area, ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis,
} from 'recharts';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const TIMEFRAMES = ['today', 'yesterday', 'week', 'last_week', 'last_month', '6months'];

const TIER_META = [
  { key: 'starter', name: 'Starter', color: '#6366f1' },
  { key: 'growth', name: 'Growth', color: '#10b981' },
  { key: 'enterprise', name: 'Enterprise', color: '#f59e0b' },
];

const EMPTY = [];
const DEFAULT_KPIS = {
  total_tenants: 0, active_users: 0, user_growth_pct: 0, tickets_processed: 0,
  platform_health: '0%', tiers: { starter: 0, growth: 0, enterprise: 0 },
};

const nfFull = new Intl.NumberFormat('en-US');
const nfCompact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const num = (v) => Number(v) || 0;
const fmt = (v) => nfFull.format(num(v));
const compact = (v) => nfCompact.format(num(v));

/*
  Everything below is declared at MODULE level on purpose. A component declared inside another
  component is a brand-new component on every render, so React throws it away and rebuilds it
  (every theme switch, every 10-second refresh) — that is a visible flicker.
*/

/* ───────────────────────── Small building blocks ───────────────────────── */

function surface(isDark) {
  return isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200 shadow-sm';
}

function ChartTooltip({ active, payload, label, isDark }) {
  if (!active || !payload?.length) return null;
  return (
    <div className={`rounded-lg border px-3 py-2 shadow-xl text-[11px] ${isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'}`}>
      {label != null && label !== '' && <p className="font-black mb-1 opacity-70">{label}</p>}
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 font-semibold">
            <i className="inline-block w-2 h-2 rounded-full" style={{ background: p.color || p.stroke || p.fill }} />
            {p.name}
          </span>
          <span className="font-black tabular-nums">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

function Card({ isDark, title, subtitle, icon: Icon, right, className = '', children }) {
  return (
    <section className={`flex flex-col min-h-[260px] lg:min-h-0 rounded-xl border p-4 ${surface(isDark)} ${className}`}>
      <header className="flex items-start justify-between gap-3 mb-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {Icon && (
            <span className={`p-1.5 rounded-md ${isDark ? 'bg-slate-900 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
              <Icon size={14} />
            </span>
          )}
          <div className="min-w-0">
            <h3 className={`text-sm font-black leading-tight truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
            {subtitle && <p className={`text-[11px] font-medium truncate ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{subtitle}</p>}
          </div>
        </div>
        {right}
      </header>
      <div className="relative flex-1 min-h-0">{children}</div>
    </section>
  );
}

/* Fills its (relative) parent so recharts always has a definite size to measure. */
function Fill({ children }) {
  return <div className="absolute inset-0">{children}</div>;
}

function FilterButtons({ isDark, timeframe, setTimeframe }) {
  return (
    <div className={`flex gap-0.5 p-1 rounded-lg border overflow-x-auto ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
      {TIMEFRAMES.map((t) => (
        <button
          key={t}
          onClick={() => setTimeframe(t)}
          className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide rounded-md whitespace-nowrap transition-colors ${
            timeframe === t
              ? 'bg-indigo-600 text-white shadow-sm'
              : isDark
                ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
          }`}
        >
          {t.replace('_', ' ')}
        </button>
      ))}
    </div>
  );
}

/* Ticks on its own, so the "Updated Xs ago" text never re-renders the dashboard or its charts. */
function LiveBadge({ isDark, updatedRef, hasError }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const secs = updatedRef.current ? Math.max(0, Math.round((Date.now() - updatedRef.current) / 1000)) : null;
  const color = hasError ? 'text-red-500' : 'text-emerald-500';
  return (
    <div className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wider ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
      <span className="relative flex h-2 w-2">
        {!hasError && <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${hasError ? 'bg-red-500' : 'bg-emerald-500'}`} />
      </span>
      <span className={color}>{hasError ? 'Connection issue' : 'Live'}</span>
      <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>{secs == null ? '—' : `· ${secs}s ago`}</span>
    </div>
  );
}

function Spark({ data, dataKey, color, id }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={1.75} fill={`url(#${id})`} dot={false} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function KpiCard({ isDark, label, value, icon: Icon, accent, footer, visual, valueStyle }) {
  return (
    <div className={`relative overflow-hidden rounded-xl border p-3.5 ${surface(isDark)}`}>
      <span className="absolute inset-x-0 top-0 h-0.5" style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-md" style={{ background: `${accent}1f`, color: accent }}><Icon size={14} /></span>
            <p className={`text-[10px] font-black uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</p>
          </div>
          <h3 className={`mt-2 text-2xl font-black tabular-nums leading-none ${isDark ? 'text-white' : 'text-slate-900'}`} style={valueStyle}>{value}</h3>
          <div className={`mt-2 text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{footer}</div>
        </div>
        {visual && <div className="w-24 h-14 shrink-0">{visual}</div>}
      </div>
    </div>
  );
}

/* Donut gauge used inside the Platform Health KPI. */
function HealthRing({ pct, color, isDark }) {
  const data = [{ v: pct, fill: color }];
  return (
    <div className="relative w-full h-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart data={data} innerRadius="68%" outerRadius="100%" startAngle={90} endAngle={-270} barSize={7}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} angleAxisId={0} />
          <RadialBar dataKey="v" angleAxisId={0} cornerRadius={8} background={{ fill: isDark ? '#1e293b' : '#e2e8f0' }} isAnimationActive={false} />
        </RadialBarChart>
      </ResponsiveContainer>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black" style={{ color }}>{Math.round(pct)}</span>
    </div>
  );
}

/* ───────────────────────── Chart cards ───────────────────────── */

function Stat({ isDark, label, value, tone }) {
  return (
    <div className={`rounded-lg border px-2.5 py-1.5 ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
      <p className={`text-[9px] font-black uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{label}</p>
      <p className={`text-sm font-black tabular-nums ${tone || (isDark ? 'text-white' : 'text-slate-900')}`}>{value}</p>
    </div>
  );
}

function TrafficCard({ isDark, data, xKey, totals, axisStyle, gridStroke, timeframe }) {
  const [hidden, setHidden] = useState({});
  const toggle = (k) => setHidden((h) => ({ ...h, [k]: !h[k] }));
  const series = [
    { key: 'requests', label: 'Requests', color: '#6366f1' },
    { key: 'invocations', label: 'Invocations', color: '#06b6d4' },
    { key: 'errors', label: 'Errors', color: '#ef4444' },
  ];
  const errTone = totals.errors > 0 ? 'text-red-500' : 'text-emerald-500';

  return (
    <Card
      isDark={isDark}
      icon={Activity}
      title="Traffic & Reliability"
      subtitle={`Requests, function invocations and errors · ${timeframe.replace('_', ' ')}`}
      className="lg:col-span-8"
      right={
        <div className="flex gap-1.5">
          {series.map((s) => (
            <button
              key={s.key}
              onClick={() => toggle(s.key)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-bold transition-opacity ${hidden[s.key] ? 'opacity-40' : ''} ${isDark ? 'border-slate-800 text-slate-300 hover:bg-slate-900' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >
              <i className="w-2 h-2 rounded-full" style={{ background: s.color }} />
              {s.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="flex flex-col h-full gap-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 shrink-0">
          <Stat isDark={isDark} label="Total Requests" value={compact(totals.requests)} />
          <Stat isDark={isDark} label="Peak Interval" value={compact(totals.peak)} />
          <Stat isDark={isDark} label="Invocations" value={compact(totals.invocations)} />
          <Stat isDark={isDark} label="Error Rate" value={`${totals.errorRate.toFixed(totals.errorRate < 10 ? 2 : 1)}%`} tone={errTone} />
        </div>
        <div className="relative flex-1 min-h-[120px]">
          <Fill>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradTraffic" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey={xKey} tickLine={false} axisLine={false} tick={axisStyle} minTickGap={24} interval="preserveStartEnd" />
                <YAxis yAxisId="main" tickLine={false} axisLine={false} tick={axisStyle} width={40} tickFormatter={compact} />
                {!hidden.errors && <YAxis yAxisId="err" orientation="right" tickLine={false} axisLine={false} tick={{ ...axisStyle, fill: '#ef4444' }} width={28} allowDecimals={false} />}
                <Tooltip content={<ChartTooltip isDark={isDark} />} cursor={{ stroke: isDark ? '#475569' : '#cbd5e1', strokeDasharray: '3 3' }} />
                {!hidden.requests && (
                  <Area yAxisId="main" type="monotone" dataKey="requests" name="Requests" stroke="#6366f1" strokeWidth={2} fill="url(#gradTraffic)" isAnimationActive={false} />
                )}
                {!hidden.invocations && (
                  <Line yAxisId="main" type="monotone" dataKey="invocations" name="Invocations" stroke="#06b6d4" strokeWidth={2} dot={false} isAnimationActive={false} />
                )}
                {!hidden.errors && (
                  <Bar yAxisId="err" dataKey="errors" name="Errors" fill="#ef4444" radius={[3, 3, 0, 0]} barSize={6} isAnimationActive={false} />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </Fill>
        </div>
      </div>
    </Card>
  );
}

/* Concentric rings: one ring per tier, ring length = that tier's share of all tenants. */
function TierCard({ isDark, kpis }) {
  const total = TIER_META.reduce((s, t) => s + num(kpis.tiers?.[t.key]), 0);
  const rings = TIER_META.map((t) => ({ name: t.name, value: num(kpis.tiers?.[t.key]), fill: t.color }));

  return (
    <Card isDark={isDark} icon={Layers} title="Tenant Mix" subtitle="Share of tenants by subscription tier" className="lg:col-span-4">
      <div className="flex flex-col h-full gap-3">
        <div className="relative flex-1 min-h-[120px]">
          <Fill>
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart data={rings} innerRadius="30%" outerRadius="100%" startAngle={90} endAngle={-270} barSize={10}>
                <PolarAngleAxis type="number" domain={[0, Math.max(total, 1)]} tick={false} angleAxisId={0} />
                <RadialBar dataKey="value" angleAxisId={0} cornerRadius={8} background={{ fill: isDark ? '#1e293b' : '#e2e8f0' }} isAnimationActive={false} />
              </RadialBarChart>
            </ResponsiveContainer>
          </Fill>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className={`text-xl font-black tabular-nums leading-none ${isDark ? 'text-white' : 'text-slate-900'}`}>{fmt(total)}</span>
            <span className={`text-[9px] font-black uppercase tracking-wider mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Tenants</span>
          </div>
        </div>

        <ul className="space-y-1.5 shrink-0">
          {rings.map((r) => {
            const pct = total ? (r.value / total) * 100 : 0;
            return (
              <li key={r.name} className="flex items-center gap-2 text-[11px] font-bold">
                <i className="w-2 h-2 rounded-full shrink-0" style={{ background: r.fill }} />
                <span className={`w-16 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{r.name}</span>
                <span className={`flex-1 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                  <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: r.fill }} />
                </span>
                <span className={`w-6 text-right tabular-nums ${isDark ? 'text-white' : 'text-slate-900'}`}>{r.value}</span>
                <span className={`w-9 text-right tabular-nums ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{pct.toFixed(0)}%</span>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}

function EngagementCard({ isDark, kpis, data, xKey, totals, axisStyle, gridStroke, growthText, growthUp, onDetails }) {
  const ratio = totals.pages ? totals.queries / totals.pages : 0;
  return (
    <Card
      isDark={isDark}
      icon={Users}
      title="User Engagement"
      subtitle="Unique pages visited vs. unique queries run"
      className="lg:col-span-7"
      right={
        <div className="flex items-center gap-3">
          <div className="text-right leading-tight">
            <p className={`text-lg font-black tabular-nums ${isDark ? 'text-white' : 'text-slate-900'}`}>{fmt(kpis.active_users)}</p>
            <p className={`text-[10px] font-black ${growthUp ? 'text-emerald-500' : 'text-red-500'}`}>{growthText}</p>
          </div>
          <button
            onClick={onDetails}
            className="flex items-center gap-1 text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1.5 rounded-md font-black uppercase tracking-wide"
          >
            Details <ArrowUpRight size={12} />
          </button>
        </div>
      }
    >
      <div className="flex flex-col h-full gap-2">
        <div className="relative flex-1 min-h-[110px]">
          <Fill>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradPages" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradQueries" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey={xKey} tickLine={false} axisLine={false} tick={axisStyle} minTickGap={24} interval="preserveStartEnd" />
                <YAxis tickLine={false} axisLine={false} tick={axisStyle} width={40} tickFormatter={compact} />
                <Tooltip content={<ChartTooltip isDark={isDark} />} cursor={{ stroke: isDark ? '#475569' : '#cbd5e1', strokeDasharray: '3 3' }} />
                <Area type="monotone" dataKey="unique_pages" name="Unique Pages" stroke="#3b82f6" strokeWidth={2} fill="url(#gradPages)" isAnimationActive={false} />
                <Area type="monotone" dataKey="unique_queries" name="Unique Queries" stroke="#06b6d4" strokeWidth={2} fill="url(#gradQueries)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </Fill>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[10px] font-bold shrink-0">
          <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full bg-blue-500" /><span className={isDark ? 'text-slate-300' : 'text-slate-700'}>Pages · {compact(totals.pages)}</span></span>
          <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full bg-cyan-500" /><span className={isDark ? 'text-slate-300' : 'text-slate-700'}>Queries · {compact(totals.queries)}</span></span>
          <span className={`ml-auto ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{ratio.toFixed(2)} queries / page</span>
        </div>
      </div>
    </Card>
  );
}

/* Heat strip: one cell per interval, darker = busier. Gives the shape of load at a glance. */
function IntensityCard({ isDark, data, xKey, totals, apiOk }) {
  const max = Math.max(1, ...data.map((d) => num(d.requests)));
  return (
    <Card isDark={isDark} icon={Zap} title="Request Intensity" subtitle="Load per interval · darker = busier" className="lg:col-span-5">
      <div className="flex flex-col h-full gap-3">
        <div className="flex-1 min-h-[44px] flex items-stretch gap-px">
          {data.length === 0 && (
            <div className={`flex-1 rounded-md flex items-center justify-center text-[11px] font-bold ${isDark ? 'bg-slate-900 text-slate-500' : 'bg-slate-100 text-slate-400'}`}>No traffic recorded</div>
          )}
          {data.map((d, i) => {
            const v = num(d.requests);
            const r = v / max;
            return (
              <div
                key={i}
                title={`${xKey ? d[xKey] : `#${i + 1}`}: ${fmt(v)} requests`}
                className="flex-1 min-w-[2px] rounded-sm hover:ring-1 hover:ring-indigo-300"
                style={{ backgroundColor: v === 0 ? (isDark ? '#1e293b' : '#e2e8f0') : `rgba(99,102,241,${0.18 + 0.82 * r})` }}
              />
            );
          })}
        </div>

        <div className={`flex items-center gap-2 text-[9px] font-black uppercase tracking-wider shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
          <span>Low</span>
          <span className="flex-1 h-1.5 rounded-full" style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.18), rgba(99,102,241,1))' }} />
          <span>High</span>
        </div>

        <div className="grid grid-cols-3 gap-2 shrink-0">
          <Stat isDark={isDark} label="Peak" value={compact(totals.peak)} />
          <Stat isDark={isDark} label="Avg / interval" value={compact(totals.avg)} />
          <Stat isDark={isDark} label="API" value={apiOk ? 'Online' : 'Unreachable'} tone={apiOk ? 'text-emerald-500' : 'text-red-500'} />
        </div>
      </div>
    </Card>
  );
}

function DashboardSkeleton({ isDark }) {
  const block = `rounded-xl animate-pulse ${isDark ? 'bg-slate-900' : 'bg-slate-200'}`;
  return (
    <div className="flex flex-col gap-3 h-full">
      <div className={`${block} h-9 w-full`} />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => <div key={i} className={`${block} h-[104px]`} />)}
      </div>
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-2 gap-3">
        <div className={`${block} lg:col-span-8 min-h-[200px]`} />
        <div className={`${block} lg:col-span-4 min-h-[200px]`} />
        <div className={`${block} lg:col-span-7 min-h-[200px]`} />
        <div className={`${block} lg:col-span-5 min-h-[200px]`} />
      </div>
    </div>
  );
}

/* ───────────────────────── Page ───────────────────────── */

export default function SuperAdminDashboard() {
  const { theme } = useSuperAdminTheme();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [timeframe, setTimeframe] = useState('6months');
  const updatedRef = useRef(null);
  const isDark = theme === 'dark';

  const token = localStorage.getItem('super_admin_token');

  const fetchStats = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/super-admin/dashboard/stats?timeframe=${timeframe}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      updatedRef.current = Date.now();
      setHasError(false);
      // Silent refreshes only touch state when something actually changed, so the page
      // (and every chart) doesn't re-render and redraw every 10 seconds for nothing.
      setData((prev) => (JSON.stringify(prev) === JSON.stringify(res.data) ? prev : res.data));
    } catch (err) {
      console.error('Failed to load stats:', err);
      setHasError(true);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Initial load + timeframe change
  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, timeframe]);

  // Silent refresh every 10 seconds (skipped while the tab is in the background)
  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) fetchStats(true);
    }, 10000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeframe, token]);

  const axisStyle = useMemo(
    () => ({ fontSize: 10, fontWeight: 'bold', fill: isDark ? '#94a3b8' : '#64748b' }),
    [isDark]
  );
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';

  const kpis = data?.kpis || DEFAULT_KPIS;
  const observability = data?.observability || EMPTY;
  const userActivity = data?.user_activity || EMPTY;

  // The x-axis key for observability isn't guaranteed to match user_activity, so detect it.
  const obsKey = useMemo(() => {
    const first = observability[0];
    return first ? ['date', 'time', 'label', 'day', 'name'].find((k) => k in first) : undefined;
  }, [observability]);
  const actKey = useMemo(() => {
    const first = userActivity[0];
    return first ? ['date', 'time', 'label', 'day', 'name'].find((k) => k in first) : undefined;
  }, [userActivity]);

  const obsTotals = useMemo(() => {
    let requests = 0, invocations = 0, errors = 0, peak = 0;
    observability.forEach((o) => {
      const r = num(o.requests);
      requests += r;
      invocations += num(o.invocations);
      errors += num(o.errors);
      if (r > peak) peak = r;
    });
    return {
      requests, invocations, errors, peak,
      avg: observability.length ? requests / observability.length : 0,
      errorRate: requests ? (errors / requests) * 100 : 0,
    };
  }, [observability]);

  const actTotals = useMemo(() => {
    let pages = 0, queries = 0;
    userActivity.forEach((a) => { pages += num(a.unique_pages); queries += num(a.unique_queries); });
    return { pages, queries };
  }, [userActivity]);

  if (loading && !data) return <DashboardSkeleton isDark={isDark} />;

  const growth = num(kpis.user_growth_pct);
  const growthUp = growth >= 0;
  const growthText = growth > 0 ? `+${growth}%` : `${growth}%`;
  const GrowthIcon = growthUp ? TrendingUp : TrendingDown;

  const healthPct = Math.min(100, Math.max(0, parseFloat(kpis.platform_health) || 0));
  const health =
    healthPct >= 99 ? { label: 'Operational', color: '#10b981' }
    : healthPct >= 95 ? { label: 'Degraded', color: '#f59e0b' }
    : { label: 'Critical', color: '#ef4444' };

  const tierTotal = TIER_META.reduce((s, t) => s + num(kpis.tiers?.[t.key]), 0);
  const avgTickets = observability.length ? num(kpis.tickets_processed) / observability.length : 0;

  const goDetails = () => navigate('/super-admin/utilization');

  return (
    <div className="flex flex-col gap-3 h-full min-h-0 overflow-y-auto lg:overflow-hidden">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className={`text-base font-black leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Platform Overview</h2>
          <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Aggregated traffic, users and tier distribution across all tenants
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LiveBadge isDark={isDark} updatedRef={updatedRef} hasError={hasError} />
          <FilterButtons isDark={isDark} timeframe={timeframe} setTimeframe={setTimeframe} />
        </div>
      </div>

      {/* KPI STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 shrink-0">
        <KpiCard
          isDark={isDark}
          label="Total Tenants"
          value={fmt(kpis.total_tenants)}
          icon={Building2}
          accent="#6366f1"
          footer={
            <div className="flex items-center gap-2">
              <span className={`flex-1 flex h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                {TIER_META.map((t) => (
                  <span key={t.key} style={{ width: `${tierTotal ? (num(kpis.tiers?.[t.key]) / tierTotal) * 100 : 0}%`, background: t.color }} />
                ))}
              </span>
              <span className="tabular-nums">{TIER_META.map((t) => num(kpis.tiers?.[t.key])).join(' · ')}</span>
            </div>
          }
        />
        <KpiCard
          isDark={isDark}
          label="Active Users"
          value={fmt(kpis.active_users)}
          icon={Users}
          accent="#10b981"
          visual={<Spark data={userActivity} dataKey="unique_pages" color="#10b981" id="sparkUsers" />}
          footer={
            <span className={`inline-flex items-center gap-1 font-black ${growthUp ? 'text-emerald-500' : 'text-red-500'}`}>
              <GrowthIcon size={12} /> {growthText}
              <span className={`font-semibold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>vs prior period</span>
            </span>
          }
        />
        <KpiCard
          isDark={isDark}
          label="Tickets Processed"
          value={fmt(kpis.tickets_processed)}
          icon={Ticket}
          accent="#f59e0b"
          visual={<Spark data={observability} dataKey="requests" color="#f59e0b" id="sparkTickets" />}
          footer={<span className="tabular-nums">≈ {compact(avgTickets)} per interval</span>}
        />
        <KpiCard
          isDark={isDark}
          label="Platform Health"
          value={kpis.platform_health}
          icon={Activity}
          accent={health.color}
          valueStyle={{ color: health.color }}
          visual={<HealthRing pct={healthPct} color={health.color} isDark={isDark} />}
          footer={
            <span className="inline-flex items-center gap-1.5 font-black" style={{ color: health.color }}>
              {health.label === 'Critical' ? <AlertTriangle size={12} /> : <i className="w-1.5 h-1.5 rounded-full" style={{ background: health.color }} />}
              {health.label}
            </span>
          }
        />
      </div>

      {/* MAIN GRID — fills the remaining height on large screens, stacks and scrolls on small ones */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-2 gap-3">
        <TrafficCard isDark={isDark} data={observability} xKey={obsKey} totals={obsTotals} axisStyle={axisStyle} gridStroke={gridStroke} timeframe={timeframe} />
        <TierCard isDark={isDark} kpis={kpis} />
        <EngagementCard
          isDark={isDark} kpis={kpis} data={userActivity} xKey={actKey} totals={actTotals}
          axisStyle={axisStyle} gridStroke={gridStroke} growthText={growthText} growthUp={growthUp} onDetails={goDetails}
        />
        <IntensityCard isDark={isDark} data={observability} xKey={obsKey} totals={obsTotals} apiOk={!hasError} />
      </div>
    </div>
  );
}

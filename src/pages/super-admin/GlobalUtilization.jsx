import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Users, Database, Server, BarChart3, Trophy, TrendingUp, LayoutGrid, AlertTriangle } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, Treemap, RadialBarChart, RadialBar, PolarAngleAxis,
} from 'recharts';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const EMPTY = [];
const DEFAULT_KPIS = { total_tickets: 0, total_users: 0, storage_gb: 0, uptime: '0%' };
const TREE_COLORS = ['#6366f1', '#8b5cf6', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#14b8a6', '#f97316'];

const nfFull = new Intl.NumberFormat('en-US');
const nfCompact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const num = (v) => Number(v) || 0;
const fmt = (v) => nfFull.format(num(v));
const compact = (v) => nfCompact.format(num(v));

/* Module-level components keep their identity between renders (no flicker, no remount). */

const surface = (isDark) => (isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200 shadow-sm');

function Card({ isDark, icon: Icon, title, subtitle, right, className = '', children }) {
  return (
    <section className={`flex flex-col min-h-[280px] lg:min-h-0 rounded-xl border p-4 ${surface(isDark)} ${className}`}>
      <header className="flex items-start justify-between gap-3 mb-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`p-1.5 rounded-md ${isDark ? 'bg-slate-900 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}><Icon size={14} /></span>
          <div className="min-w-0">
            <h3 className={`text-sm font-black leading-tight truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
            {subtitle && <p className="text-[11px] font-medium text-slate-500 truncate">{subtitle}</p>}
          </div>
        </div>
        {right}
      </header>
      <div className="relative flex-1 min-h-0">{children}</div>
    </section>
  );
}

function Fill({ children }) {
  return <div className="absolute inset-0">{children}</div>;
}

function Empty({ isDark, text }) {
  return (
    <div className={`h-full min-h-[120px] rounded-lg border border-dashed flex items-center justify-center text-xs font-semibold ${isDark ? 'border-slate-800 text-slate-500' : 'border-slate-300 text-slate-400'}`}>
      {text}
    </div>
  );
}

function Stat({ isDark, label, value }) {
  return (
    <div className={`rounded-lg border px-2.5 py-1.5 ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
      <p className="text-[9px] font-black uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`text-sm font-black tabular-nums ${isDark ? 'text-white' : 'text-slate-900'}`}>{value}</p>
    </div>
  );
}

function ChartTooltip({ active, payload, label, isDark }) {
  if (!active || !payload?.length) return null;
  return (
    <div className={`rounded-lg border px-3 py-2 shadow-xl text-[11px] ${isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'}`}>
      {label != null && <p className="font-black mb-1 opacity-70">{label}</p>}
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 font-semibold">
            <i className="inline-block w-2 h-2 rounded-full" style={{ background: p.color || p.stroke }} />{p.name}
          </span>
          <span className="font-black tabular-nums">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

function TreeTooltip({ active, payload, isDark, total }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload || {};
  const share = total ? (num(d.value) / total) * 100 : 0;
  return (
    <div className={`rounded-lg border px-3 py-2 shadow-xl text-[11px] ${isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'}`}>
      <p className="font-black">{d.name}</p>
      <p className="font-semibold tabular-nums">{fmt(d.value)} tickets · {share.toFixed(1)}%</p>
    </div>
  );
}

function TreeCell(props) {
  const { x, y, width, height, index, name, depth } = props;
  if (depth !== undefined && depth < 1) return null;
  const showLabel = width > 64 && height > 34;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={6} ry={6}
        fill={TREE_COLORS[(index || 0) % TREE_COLORS.length]} fillOpacity={0.92}
        stroke={props.stroke} strokeWidth={3} />
      {showLabel && (
        <text x={x + 10} y={y + 20} fill="#fff" fontSize={11} fontWeight={800}>
          {String(name).length > Math.floor(width / 7) ? `${String(name).slice(0, Math.max(3, Math.floor(width / 7) - 1))}…` : name}
        </text>
      )}
      {showLabel && (
        <text x={x + 10} y={y + 35} fill="#fff" fillOpacity={0.8} fontSize={10} fontWeight={700}>
          {compact(props.value)}
        </text>
      )}
    </g>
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

function Ring({ pct, color, isDark }) {
  return (
    <div className="relative w-full h-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart data={[{ v: pct, fill: color }]} innerRadius="68%" outerRadius="100%" startAngle={90} endAngle={-270} barSize={7}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} angleAxisId={0} />
          <RadialBar dataKey="v" angleAxisId={0} cornerRadius={8} background={{ fill: isDark ? '#1e293b' : '#e2e8f0' }} isAnimationActive={false} />
        </RadialBarChart>
      </ResponsiveContainer>
    </div>
  );
}

function KpiCard({ isDark, label, value, suffix, icon: Icon, accent, footer, visual, valueStyle }) {
  return (
    <div className={`relative overflow-hidden rounded-xl border p-3.5 ${surface(isDark)}`}>
      <span className="absolute inset-x-0 top-0 h-0.5" style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-md" style={{ background: `${accent}1f`, color: accent }}><Icon size={14} /></span>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label}</p>
          </div>
          <h3 className={`mt-2 text-2xl font-black tabular-nums leading-none ${isDark ? 'text-white' : 'text-slate-900'}`} style={valueStyle}>
            {value}{suffix && <span className="ml-1 text-sm font-bold text-slate-500">{suffix}</span>}
          </h3>
          <div className="mt-2 text-[11px] font-semibold text-slate-500">{footer}</div>
        </div>
        {visual && <div className="w-24 h-14 shrink-0">{visual}</div>}
      </div>
    </div>
  );
}

function Skeleton({ isDark }) {
  const b = `rounded-xl animate-pulse ${isDark ? 'bg-slate-900' : 'bg-slate-200'}`;
  return (
    <div className="flex flex-col gap-3 h-full">
      <div className={`${b} h-9 w-64`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className={`${b} h-[104px]`} />)}</div>
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-2 gap-3">
        <div className={`${b} lg:col-span-8 min-h-[200px]`} />
        <div className={`${b} lg:col-span-4 lg:row-span-2 min-h-[200px]`} />
        <div className={`${b} lg:col-span-8 min-h-[200px]`} />
      </div>
    </div>
  );
}

export default function GlobalUtilization() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [kpis, setKpis] = useState(DEFAULT_KPIS);
  const [utilizationData, setUtilizationData] = useState(EMPTY);
  const [tenantUsage, setTenantUsage] = useState(EMPTY);

  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    const fetchGlobalUtilization = async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await axios.get(`${API_URL}/super-admin/utilization/global`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setKpis({ ...DEFAULT_KPIS, ...(res.data.kpis || {}) });
        setUtilizationData(res.data.trend_data || EMPTY);
        setTenantUsage(res.data.tenant_usage || EMPTY);
      } catch (err) {
        console.error('Failed to load global utilization data', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchGlobalUtilization();
  }, [token]);

  const axisStyle = useMemo(() => ({ fontSize: 10, fontWeight: 'bold', fill: isDark ? '#94a3b8' : '#64748b' }), [isDark]);
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';

  const trend = useMemo(() => {
    let total = 0, peak = 0, peakLabel = '';
    utilizationData.forEach((d) => {
      const t = num(d.tickets);
      total += t;
      if (t > peak) { peak = t; peakLabel = d.name; }
    });
    return { total, peak, peakLabel, avg: utilizationData.length ? total / utilizationData.length : 0 };
  }, [utilizationData]);

  const ranked = useMemo(
    () => [...tenantUsage].map((t) => ({ name: t.name, value: num(t.tickets) })).sort((a, b) => b.value - a.value),
    [tenantUsage]
  );
  const usageTotal = useMemo(() => ranked.reduce((s, t) => s + t.value, 0), [ranked]);
  const treeData = useMemo(() => ranked.filter((t) => t.value > 0), [ranked]);

  if (loading) return <Skeleton isDark={isDark} />;

  const uptimePct = Math.min(100, Math.max(0, parseFloat(kpis.uptime) || 0));
  const upColor = uptimePct >= 99 ? '#10b981' : uptimePct >= 95 ? '#f59e0b' : '#ef4444';
  const topShare = usageTotal && ranked[0] ? (ranked[0].value / usageTotal) * 100 : 0;

  return (
    <div className="flex flex-col gap-3 h-full min-h-0 overflow-y-auto lg:overflow-hidden">
      {/* HEADER */}
      <div className="flex items-end justify-between gap-2 shrink-0">
        <div>
          <h2 className={`text-base font-black leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Global Utilization</h2>
          <p className="text-xs font-medium text-slate-500">Platform-wide ticket volume, users, storage and tenant consumption</p>
        </div>
        {error && (
          <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-500 text-[10px] font-black uppercase tracking-wider">
            <AlertTriangle size={12} /> Failed to load data
          </span>
        )}
      </div>

      {/* KPI STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 shrink-0">
        <KpiCard isDark={isDark} label="Total Tickets" value={fmt(kpis.total_tickets)} icon={BarChart3} accent="#6366f1"
          visual={<Spark data={utilizationData} dataKey="tickets" color="#6366f1" id="uSparkTickets" />}
          footer={<span className="tabular-nums">Avg {compact(trend.avg)} per period</span>} />
        <KpiCard isDark={isDark} label="Active Users" value={fmt(kpis.total_users)} icon={Users} accent="#10b981"
          footer={<span className="tabular-nums">{kpis.total_users ? (num(kpis.total_tickets) / num(kpis.total_users)).toFixed(1) : '0.0'} tickets per user</span>} />
        <KpiCard isDark={isDark} label="Storage Used" value={kpis.storage_gb} suffix="GB" icon={Database} accent="#f59e0b"
          footer={<span>Across all tenants</span>} />
        <KpiCard isDark={isDark} label="Uptime" value={kpis.uptime} icon={Server} accent={upColor} valueStyle={{ color: upColor }}
          visual={<Ring pct={uptimePct} color={upColor} isDark={isDark} />}
          footer={<span className="font-black" style={{ color: upColor }}>{uptimePct >= 99 ? 'Operational' : uptimePct >= 95 ? 'Degraded' : 'Critical'}</span>} />
      </div>

      {/* MAIN GRID */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-2 gap-3">
        {/* Trend */}
        <Card isDark={isDark} icon={TrendingUp} title="Platform Activity Trend" subtitle="Tickets over time, with period average" className="lg:col-span-8"
          right={
            <div className="hidden md:grid grid-cols-3 gap-2">
              <Stat isDark={isDark} label="Total" value={compact(trend.total)} />
              <Stat isDark={isDark} label={trend.peakLabel ? `Peak · ${trend.peakLabel}` : 'Peak'} value={compact(trend.peak)} />
              <Stat isDark={isDark} label="Average" value={compact(trend.avg)} />
            </div>
          }>
          {utilizationData.length === 0 ? <Empty isDark={isDark} text="No trend data available." /> : (
            <Fill>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={utilizationData} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gUtilTickets" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={axisStyle} minTickGap={24} interval="preserveStartEnd" />
                  <YAxis tickLine={false} axisLine={false} tick={axisStyle} width={40} tickFormatter={compact} />
                  <Tooltip content={<ChartTooltip isDark={isDark} />} cursor={{ stroke: isDark ? '#475569' : '#cbd5e1', strokeDasharray: '3 3' }} />
                  <ReferenceLine y={trend.avg} stroke="#f59e0b" strokeDasharray="4 4" strokeOpacity={0.7} />
                  <Area type="monotone" dataKey="tickets" name="Tickets" stroke="#6366f1" strokeWidth={2.5} fill="url(#gUtilTickets)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </Fill>
          )}
        </Card>

        {/* Leaderboard */}
        <Card isDark={isDark} icon={Trophy} title="Top Tenants by Usage" subtitle={`${ranked.length} tenant${ranked.length === 1 ? '' : 's'} ranked by tickets`} className="lg:col-span-4 lg:row-span-2">
          {ranked.length === 0 ? <Empty isDark={isDark} text="No tenant usage data available." /> : (
            <ol className="absolute inset-0 overflow-y-auto pr-1 space-y-2.5">
              {ranked.map((t, i) => {
                const pctOfTop = ranked[0].value ? (t.value / ranked[0].value) * 100 : 0;
                const share = usageTotal ? (t.value / usageTotal) * 100 : 0;
                const medal = i === 0 ? 'bg-amber-500/15 text-amber-500' : i === 1 ? 'bg-slate-400/15 text-slate-400' : i === 2 ? 'bg-orange-500/15 text-orange-500' : isDark ? 'bg-slate-900 text-slate-500' : 'bg-slate-100 text-slate-500';
                return (
                  <li key={`${t.name}-${i}`} className={`rounded-lg border p-2.5 ${isDark ? 'border-slate-800 bg-slate-900/40' : 'border-slate-200 bg-slate-50'}`}>
                    <div className="flex items-center gap-2.5">
                      <span className={`w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-black shrink-0 ${medal}`}>{i + 1}</span>
                      <span className={`flex-1 truncate text-xs font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{t.name}</span>
                      <span className={`text-xs font-black tabular-nums ${isDark ? 'text-white' : 'text-slate-900'}`}>{fmt(t.value)}</span>
                      <span className="w-10 text-right text-[10px] font-bold tabular-nums text-slate-500">{share.toFixed(1)}%</span>
                    </div>
                    <div className={`mt-2 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                      <div className="h-full rounded-full" style={{ width: `${pctOfTop}%`, background: 'linear-gradient(90deg,#6366f1,#8b5cf6)' }} />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>

        {/* Treemap */}
        <Card isDark={isDark} icon={LayoutGrid} title="Usage Share" subtitle={topShare ? `Largest tenant holds ${topShare.toFixed(0)}% of all tickets` : 'Tenant share of ticket volume'} className="lg:col-span-8">
          {treeData.length === 0 ? <Empty isDark={isDark} text="No tenant usage data available." /> : (
            <Fill>
              <ResponsiveContainer width="100%" height="100%">
                <Treemap
                  data={treeData}
                  dataKey="value"
                  nameKey="name"
                  stroke={isDark ? '#020617' : '#ffffff'}
                  isAnimationActive={false}
                  content={<TreeCell />}
                >
                  <Tooltip content={<TreeTooltip isDark={isDark} total={usageTotal} />} />
                </Treemap>
              </ResponsiveContainer>
            </Fill>
          )}
        </Card>
      </div>
    </div>
  );
}

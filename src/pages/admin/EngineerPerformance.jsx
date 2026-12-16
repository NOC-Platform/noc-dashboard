import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useTheme } from '../../ThemeContext';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { CheckCircle2, Clock, ShieldCheck, AlertTriangle, Trophy } from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const REGIONS = ['Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East','Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North'];

const CARD = 'rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-700/70 dark:bg-gray-800';
const SELECT = 'rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200';

const slaColor = (v) => (v >= 90 ? 'bg-emerald-500' : v >= 75 ? 'bg-amber-500' : 'bg-red-500');
const initials = (name) => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export default function EngineerPerformance() {
  const { isDark } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [failed, setFailed] = useState(false);
  const [region, setRegion] = useState('all');
  const [engineer, setEngineer] = useState('all');
  const token = localStorage.getItem('token');

  useEffect(() => {
    const load = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const [t, e] = await Promise.all([
          axios.get(`${API_URL}/tickets/`, config),
          axios.get(`${API_URL}/technicians/`, config),
        ]);
        setTickets(t.data || []);
        setEngineers(e.data || []);
        setUpdatedAt(new Date());
        setFailed(false);
      } catch (err) {
        console.error('Failed to fetch data', err);
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, [token]);

  const data = useMemo(() => {
    const done = tickets.filter((t) =>
      (t.status === 'resolved' || t.status === 'closed') &&
      (region === 'all' || (t.region || t.customer_region || '').replace(' Region', '').trim() === region) &&
      (engineer === 'all' || String(t.assigned_technician_id) === engineer));

    let met = 0, ms = 0, timed = 0;
    const days = {}, people = {};
    done.forEach((t) => {
      const ok = !t.sla_breached;
      if (ok) met++;
      const end = new Date(t.resolved_at || NaN);
      const diff = end - new Date(t.created_at || NaN);
      if (diff > 0) { ms += diff; timed++; }
      if (!isNaN(end)) {
        const key = new Date(end).setHours(0, 0, 0, 0);
        days[key] = (days[key] || 0) + 1;
      }
      const id = t.assigned_technician_id;
      if (id) {
        people[id] = people[id] || { id, resolved: 0, met: 0 };
        people[id].resolved++;
        if (ok) people[id].met++;
      }
    });

    return {
      total: done.length,
      met,
      breaches: done.length - met,
      sla: done.length ? Math.round((met / done.length) * 100) : 0,
      hours: timed ? (ms / timed / 3600000).toFixed(1) : '—',
      daily: Object.keys(days).map(Number).sort((a, b) => a - b).map((d) => ({
        date: new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        tickets: days[d],
      })),
      top: Object.values(people).sort((a, b) => b.resolved - a.resolved).slice(0, 5).map((p) => ({
        ...p,
        name: engineers.find((e) => String(e.id) === String(p.id))?.name || 'Unknown',
        sla: Math.round((p.met / p.resolved) * 100),
      })),
    };
  }, [tickets, engineers, region, engineer]);

  if (loading) {
    return (
      <div className="grid animate-pulse gap-4 md:grid-cols-4" aria-label="Loading performance data">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-gray-200 dark:bg-gray-800" />)}
      </div>
    );
  }

  const axis = { stroke: isDark ? '#9ca3af' : '#6b7280', tickLine: false, axisLine: false, tick: { fontSize: 12 } };
  const tooltip = {
    contentStyle: { background: isDark ? '#111827' : '#fff', border: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`, borderRadius: 10, fontSize: 13 },
    itemStyle: { color: isDark ? '#fff' : '#111827' },
  };
  const cards = [
    ['Tickets resolved', data.total, CheckCircle2, 'bg-indigo-500/10 text-indigo-500'],
    ['SLA compliance', `${data.sla}%`, ShieldCheck, 'bg-emerald-500/10 text-emerald-500'],
    ['Avg resolution', data.hours === '—' ? '—' : `${data.hours} hrs`, Clock, 'bg-amber-500/10 text-amber-500'],
    ['SLA breaches', data.breaches, AlertTriangle, 'bg-red-500/10 text-red-500'],
  ];

  return (
    <div className="h-[calc(100vh-130px)] space-y-5 overflow-y-auto pb-8 pr-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">Engineer Performance</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
            <span className={`h-2 w-2 rounded-full ${failed ? 'bg-red-500' : 'bg-emerald-500'}`} />
            {failed ? 'Couldn’t refresh. Retrying every 10 seconds.' : `Updated ${updatedAt?.toLocaleTimeString('en-GB')}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Region" value={region} onChange={(e) => setRegion(e.target.value)} className={SELECT}>
            <option value="all">All regions</option>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select aria-label="Engineer" value={engineer} onChange={(e) => setEngineer(e.target.value)} className={SELECT}>
            <option value="all">All engineers</option>
            {engineers.map((e) => <option key={e.id} value={String(e.id)}>{e.name}</option>)}
          </select>
        </div>
      </div>

      {data.total === 0 ? (
        <div className={`${CARD} p-12 text-center text-gray-500`}>No resolved tickets for these filters. Try another region or engineer.</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {cards.map(([label, value, Icon, tint]) => (
              <div key={label} className={`${CARD} p-5`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-gray-500">{label}</p>
                  <span className={`rounded-xl p-2 ${tint}`}><Icon size={18} /></span>
                </div>
                <p className="mt-3 text-3xl font-semibold tabular-nums text-gray-900 dark:text-white">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className={`${CARD} p-5 lg:col-span-2`}>
              <h2 className="mb-4 font-semibold text-gray-900 dark:text-white">Resolved per day</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.daily}>
                    <defs>
                      <linearGradient id="resolvedFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke={isDark ? '#374151' : '#f3f4f6'} />
                    <XAxis dataKey="date" {...axis} />
                    <YAxis allowDecimals={false} width={32} {...axis} />
                    <Tooltip {...tooltip} />
                    <Area type="monotone" dataKey="tickets" name="Tickets" stroke="#6366f1" strokeWidth={2.5} fill="url(#resolvedFill)" dot={{ r: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={`${CARD} flex flex-col p-5`}>
              <h2 className="font-semibold text-gray-900 dark:text-white">SLA breakdown</h2>
              <div className="relative h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={[{ name: 'Met', value: data.met }, { name: 'Breached', value: data.breaches }]} dataKey="value" innerRadius={66} outerRadius={84} stroke="none">
                      <Cell fill="#10b981" />
                      <Cell fill="#ef4444" />
                    </Pie>
                    <Tooltip {...tooltip} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-semibold text-gray-900 dark:text-white">{data.sla}%</span>
                  <span className="text-xs text-gray-500">within SLA</span>
                </div>
              </div>
              {[['Met', data.met, 'bg-emerald-500'], ['Breached', data.breaches, 'bg-red-500']].map(([label, value, dot]) => (
                <div key={label} className="flex items-center gap-2 border-t border-gray-100 py-2 text-sm text-gray-500 dark:border-gray-700">
                  <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
                  <span className="flex-1">{label}</span>
                  <span className="font-semibold tabular-nums text-gray-900 dark:text-white">{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={`${CARD} p-5`}>
            <h2 className="mb-2 flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
              <Trophy size={18} className="text-amber-500" /> Top engineers
            </h2>
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {data.top.map((p, i) => (
                <div key={p.id} className="flex flex-wrap items-center gap-4 py-3">
                  <span className="w-5 text-sm tabular-nums text-gray-400">{i + 1}</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/10 text-xs font-semibold text-indigo-500">{initials(p.name)}</span>
                  <div className="min-w-[8rem] flex-1">
                    <p className="font-medium text-gray-900 dark:text-white">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.resolved} resolved</p>
                  </div>
                  <div className="flex w-56 items-center gap-3">
                    <div className="h-2 flex-1 rounded-full bg-gray-100 dark:bg-gray-700">
                      <div className={`h-full rounded-full ${slaColor(p.sla)}`} style={{ width: `${p.sla}%` }} />
                    </div>
                    <span className="w-11 text-right text-sm font-semibold tabular-nums text-gray-900 dark:text-white">{p.sla}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

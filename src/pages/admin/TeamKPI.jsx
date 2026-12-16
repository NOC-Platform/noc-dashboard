import { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, CheckCircle2, ShieldCheck, Clock, Search, Crown } from 'lucide-react';
import KPIDrawer from './KPIDrawer';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const CARD = 'rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-700/70 dark:bg-gray-800';
const FIELD = 'rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200';

const resolvedOf = (e) => e.resolved ?? e.resolved_count ?? 0;
const slaOf = (e) => e.sla_compliance_pct ?? e.sla_compliance ?? 0;
const timeOf = (e) => (resolvedOf(e) ? `${e.avg_resolution_hours ?? '—'}h` : '—');
const slaBadge = (e) => (!resolvedOf(e) ? 'bg-gray-500/10 text-gray-500' : slaOf(e) >= 90 ? 'bg-emerald-500/10 text-emerald-600' : slaOf(e) >= 75 ? 'bg-amber-500/10 text-amber-600' : 'bg-red-500/10 text-red-600');

function Ring({ value, color, track, inner, text }) {
  return (
    <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(${color} ${(value || 0) * 3.6}deg, ${track} 0deg)` }}>
      <span className={`flex h-16 w-16 items-center justify-center rounded-full text-lg font-bold ${inner} ${text}`}>{value == null ? '—' : `${value}%`}</span>
    </span>
  );
}

export default function TeamKPI() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('resolved');
  const [selectedId, setSelectedId] = useState(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/analytics/team-performance`, { headers: { Authorization: `Bearer ${token}` } });
        setTeams(res.data || []);
        setFailed(false);
        setUpdatedAt(new Date());
      } catch (err) {
        console.error(err);
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [token]);

  if (loading) {
    return (
      <div className="grid animate-pulse gap-4 md:grid-cols-4" aria-label="Loading">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-gray-200 dark:bg-gray-800" />)}
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const rows = teams
    .filter((t) => !q || `${t.name || ''} ${t.lead_name || ''}`.toLowerCase().includes(q))
    .sort((a, b) => {
      const idle = (resolvedOf(a) === 0) - (resolvedOf(b) === 0);
      if (idle) return idle;
      if (sortBy === 'sla') return slaOf(b) - slaOf(a);
      if (sortBy === 'time') return (a.avg_resolution_hours || 0) - (b.avg_resolution_hours || 0);
      return resolvedOf(b) - resolvedOf(a);
    });

  const total = rows.reduce((s, e) => s + resolvedOf(e), 0);
  const weighted = (get) => rows.reduce((s, e) => s + resolvedOf(e) * get(e), 0) / total;
  const cards = [
    ['Teams', rows.length, Users, 'bg-indigo-500/10 text-indigo-500'],
    ['Tickets resolved', total, CheckCircle2, 'bg-blue-500/10 text-blue-500'],
    ['SLA compliance', total ? `${Math.round(weighted(slaOf))}%` : '—', ShieldCheck, 'bg-emerald-500/10 text-emerald-500'],
    ['Avg resolution', total ? `${weighted((e) => e.avg_resolution_hours || 0).toFixed(1)}h` : '—', Clock, 'bg-amber-500/10 text-amber-500'],
  ];
  const medals = ['text-amber-500', 'text-slate-400', 'text-orange-600'];

  return (
    <div className="h-[calc(100vh-130px)] space-y-5 overflow-y-auto pb-8 pr-2">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Team KPI</h1>
        <p className="mt-1 flex items-center gap-2 text-gray-500 dark:text-gray-400">
          <span className={`h-2 w-2 rounded-full ${failed ? 'bg-red-500' : 'bg-emerald-500'}`} />
          {failed ? 'Couldn’t refresh. Retrying every 15 seconds.' : `Updated ${updatedAt?.toLocaleTimeString('en-GB')}`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-12 gap-y-5 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-6 text-white shadow-sm">
        <div className="flex items-center gap-4">
          <Ring value={total ? Math.round(weighted(slaOf)) : null} color="#fff" track="rgba(255,255,255,0.25)" inner="bg-indigo-600" text="text-white" />
          <div>
            <p className="text-lg font-bold">SLA compliance</p>
            <p className="text-sm text-indigo-100">Across the teams shown</p>
          </div>
        </div>
        {cards.filter(([label]) => label !== 'SLA compliance').map(([label, value, Icon]) => (
          <div key={label}>
            <p className="flex items-center gap-2 text-sm font-medium text-indigo-100"><Icon size={16} />{label}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search teams or leads" className={`${FIELD} w-full pl-9`} />
        </div>
        <select aria-label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value)} className={FIELD}>
          <option value="resolved">Most resolved</option>
          <option value="sla">Best SLA</option>
          <option value="time">Fastest resolution</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <div className={`${CARD} p-12 text-center text-gray-500`}>No teams match your search.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((t, i) => {
            const share = total ? Math.round((resolvedOf(t) / total) * 100) : 0;
            const sla = resolvedOf(t) ? slaOf(t) : null;
            return (
              <button key={t.id} onClick={() => setSelectedId(t.id)} className={`${CARD} min-w-0 p-5 text-left hover:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500`}>
                <div className="flex items-center gap-4">
                  <Ring value={sla} color={sla >= 90 ? '#10b981' : sla >= 75 ? '#f59e0b' : '#ef4444'} track="rgba(148,163,184,0.25)" inner="bg-white dark:bg-gray-800" text="text-gray-900 dark:text-white" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-bold text-gray-900 dark:text-white">{t.name}</p>
                    <p className="flex items-center gap-1 text-sm text-gray-500"><Crown size={13} className="shrink-0 text-amber-500" /><span className="truncate">{t.lead_name || 'No lead'}</span></p>
                    <p className="text-sm text-gray-500">{t.member_count ?? 0} {t.member_count === 1 ? 'member' : 'members'}</p>
                  </div>
                  <span className={`self-start rounded-lg bg-gray-500/10 px-2 py-1 text-xs font-bold ${medals[i] || 'text-gray-400'}`}>#{i + 1}</span>
                </div>
                <div className="mt-4 flex justify-between border-t border-gray-100 pt-3 text-sm text-gray-500 dark:border-gray-700">
                  <span><b className="text-gray-900 dark:text-white">{resolvedOf(t)}</b> resolved</span>
                  <span>Avg <b className="text-gray-900 dark:text-white">{timeOf(t)}</b></span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-gray-100 dark:bg-gray-700">
                  <div className="h-full rounded-full bg-indigo-500" style={{ width: `${share}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-gray-500">{share}% of resolved tickets</p>
              </button>
            );
          })}
        </div>
      )}

      {selectedId && <KPIDrawer type="team" entityId={selectedId} onClose={() => setSelectedId(null)} rankingsData={teams} />}
    </div>
  );
}

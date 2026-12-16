import { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, CheckCircle2, ShieldCheck, Clock, Search, ChevronRight, Trophy } from 'lucide-react';
import { useTerminology } from '../../TerminologyContext';
import KPIDrawer from './KPIDrawer';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const REGIONS = ['Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East','Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North'];

const CARD = 'rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-700/70 dark:bg-gray-800';
const FIELD = 'rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200';

const resolvedOf = (e) => e.resolved ?? e.resolved_count ?? 0;
const slaOf = (e) => e.sla_compliance_pct ?? e.sla_compliance ?? 0;
const timeOf = (e) => (resolvedOf(e) ? `${e.avg_resolution_hours ?? '—'}h` : '—');
const initials = (name) => (name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
const slaBadge = (e) => (!resolvedOf(e) ? 'bg-gray-500/10 text-gray-500' : slaOf(e) >= 90 ? 'bg-emerald-500/10 text-emerald-600' : slaOf(e) >= 75 ? 'bg-amber-500/10 text-amber-600' : 'bg-red-500/10 text-red-600');

function Person({ e }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 text-xs font-semibold text-indigo-500">{initials(e.name)}</span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-gray-900 dark:text-white">{e.name}</p>
        <p className="truncate text-xs text-gray-500">{e.email}</p>
      </div>
    </div>
  );
}

export default function EngineerKPI() {
  const { tp } = useTerminology();
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [region, setRegion] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('resolved');
  const [selectedId, setSelectedId] = useState(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/analytics/engineer-performance`, { headers: { Authorization: `Bearer ${token}` } });
        setEngineers(res.data || []);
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

  const noun = tp('engineers', 'engineers');
  const q = search.trim().toLowerCase();
  const rows = engineers
    .filter((e) => (region === 'all' || (e.region || '').replace(' Region', '').trim() === region) && (!q || `${e.name || ''} ${e.email || ''}`.toLowerCase().includes(q)))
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
    [noun, rows.length, Users, 'bg-indigo-500/10 text-indigo-500'],
    ['Tickets resolved', total, CheckCircle2, 'bg-blue-500/10 text-blue-500'],
    ['SLA compliance', total ? `${Math.round(weighted(slaOf))}%` : '—', ShieldCheck, 'bg-emerald-500/10 text-emerald-500'],
    ['Avg resolution', total ? `${weighted((e) => e.avg_resolution_hours || 0).toFixed(1)}h` : '—', Clock, 'bg-amber-500/10 text-amber-500'],
  ];
  const podium = rows.filter((e) => resolvedOf(e) > 0).slice(0, 3);
  const medals = ['text-amber-500', 'text-slate-400', 'text-orange-600'];

  return (
    <div className="h-[calc(100vh-130px)] space-y-5 overflow-y-auto pb-8 pr-2">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{noun} KPI</h1>
        <p className="mt-1 flex items-center gap-2 text-gray-500 dark:text-gray-400">
          <span className={`h-2 w-2 rounded-full ${failed ? 'bg-red-500' : 'bg-emerald-500'}`} />
          {failed ? 'Couldn’t refresh. Retrying every 15 seconds.' : `Updated ${updatedAt?.toLocaleTimeString('en-GB')}`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(([label, value, Icon, tint]) => (
          <div key={label} className={`${CARD} p-5`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
              <span className={`rounded-xl p-2 ${tint}`}><Icon size={18} /></span>
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-gray-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${noun.toLowerCase()} by name or email`} className={`${FIELD} w-full pl-9`} />
        </div>
        <select aria-label="Region" value={region} onChange={(e) => setRegion(e.target.value)} className={FIELD}>
          <option value="all">All regions</option>
          {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select aria-label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value)} className={FIELD}>
          <option value="resolved">Most resolved</option>
          <option value="sla">Best SLA</option>
          <option value="time">Fastest resolution</option>
        </select>
      </div>

      {podium.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          {podium.map((e, i) => (
            <button key={e.id} onClick={() => setSelectedId(e.id)} className={`${CARD} p-5 text-left hover:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500`}>
              <div className="flex items-start justify-between gap-2">
                <Person e={e} />
                <span className={`flex items-center gap-1 text-sm font-semibold ${medals[i]}`}><Trophy size={16} />{i + 1}</span>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <p className="text-sm text-gray-500"><span className="text-2xl font-bold text-gray-900 dark:text-white">{resolvedOf(e)}</span> resolved</p>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${slaBadge(e)}`}>{slaOf(e)}% SLA</span>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className={`${CARD} overflow-x-auto`}>
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-700">
            <tr>{['#', 'Name', 'Region', 'Resolved', 'Avg time', 'SLA', ''].map((h, i) => <th key={i} className="px-5 py-3.5 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-600 dark:divide-gray-700 dark:text-gray-300">
            {rows.length === 0 && <tr><td colSpan={7} className="py-12 text-center text-gray-500">No matches. Clear the search or choose another region.</td></tr>}
            {rows.map((e, i) => (
              <tr key={e.id} tabIndex={0} onClick={() => setSelectedId(e.id)} onKeyDown={(ev) => ev.key === 'Enter' && setSelectedId(e.id)} className="cursor-pointer hover:bg-indigo-50/60 focus:bg-indigo-50 focus:outline-none dark:hover:bg-gray-700/50 dark:focus:bg-gray-700">
                <td className="px-5 py-3.5 tabular-nums text-gray-400">{i + 1}</td>
                <td className="px-5 py-3.5"><Person e={e} /></td>
                <td className="px-5 py-3.5">{e.region || '—'}</td>
                <td className="px-5 py-3.5 font-semibold tabular-nums">{resolvedOf(e)}</td>
                <td className="px-5 py-3.5 tabular-nums">{timeOf(e)}</td>
                <td className="px-5 py-3.5"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${slaBadge(e)}`}>{resolvedOf(e) ? `${slaOf(e)}%` : '—'}</span></td>
                <td className="pr-4"><ChevronRight size={16} className="text-gray-400" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedId && <KPIDrawer type="engineer" entityId={selectedId} onClose={() => setSelectedId(null)} rankingsData={engineers} />}
    </div>
  );
}

import { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, CheckCircle2, ShieldCheck, Clock, Search, Trophy } from 'lucide-react';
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

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value, Icon, tint]) => (
          <div key={label} className={`${CARD} flex items-center gap-3 px-4 py-3`}>
            <span className={`rounded-xl p-2 ${tint}`}><Icon size={16} /></span>
            <p className="flex-1 text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
            <p className="text-xl font-bold tabular-nums text-gray-900 dark:text-white">{value}</p>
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

      {rows.length === 0 ? (
        <div className={`${CARD} p-12 text-center text-gray-500`}>No matches. Clear the search or choose another region.</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {rows.map((e, i) => (
            <button key={e.id} onClick={() => setSelectedId(e.id)} className={`${CARD} flex min-w-0 flex-col items-center p-4 text-center hover:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500`}>
              <span className={`flex items-center gap-1 self-start text-sm font-semibold ${resolvedOf(e) ? medals[i] || 'text-gray-400' : 'text-gray-400'}`}>
                {i < 3 && resolvedOf(e) > 0 && <Trophy size={14} />}#{i + 1}
              </span>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/10 text-sm font-semibold text-indigo-500">{initials(e.name)}</span>
              <p className="mt-2 w-full truncate font-semibold text-gray-900 dark:text-white" title={e.name}>{e.name}</p>
              <p className="w-full truncate text-xs text-gray-500" title={e.email}>{e.email}</p>
              <p className="mt-1 text-xs text-gray-500">{e.region || 'No region'}</p>
              <div className="mt-3 grid w-full grid-cols-2 border-t border-gray-100 pt-3 dark:border-gray-700">
                {[['Resolved', resolvedOf(e)], ['Avg time', timeOf(e)]].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-lg font-bold tabular-nums text-gray-900 dark:text-white">{value}</p>
                    <p className="text-xs text-gray-500">{label}</p>
                  </div>
                ))}
              </div>
              <span className={`mt-3 rounded-full px-2.5 py-1 text-xs font-semibold ${slaBadge(e)}`}>{resolvedOf(e) ? `${slaOf(e)}% SLA` : 'No SLA data'}</span>
            </button>
          ))}
        </div>
      )}

      {selectedId && <KPIDrawer type="engineer" entityId={selectedId} onClose={() => setSelectedId(null)} rankingsData={engineers} />}
    </div>
  );
}

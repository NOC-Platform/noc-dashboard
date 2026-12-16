import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Users, Clock, ShieldCheck, TrendingUp, Filter, Search, Trophy, ChevronRight } from 'lucide-react';
import { useTerminology } from '../../TerminologyContext';
import KPIDrawer from './KPIDrawer';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const REGIONS = ['Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East','Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North'];

export default function EngineerKPI() {
  const { tp } = useTerminology();
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [regionFilter, setRegionFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('resolved');
  const [selectedId, setSelectedId] = useState(null);

  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get(`${API_URL}/analytics/engineer-performance`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEngineers(res.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
    const interval = setInterval(fetch, 15000);
    return () => clearInterval(interval);
  }, [token]);

  const stats = useMemo(() => {
    const resolved = engineers.reduce((s, e) => s + (e.resolved || e.resolved_count || 0), 0);
    const sla_met = engineers.reduce((s, e) => s + Math.round((e.resolved || e.resolved_count || 0) * (e.sla_compliance_pct ?? e.sla_compliance ?? 0) / 100), 0);
    const avg_time = engineers.length
      ? engineers.reduce((s, e) => s + (e.avg_resolution_hours || 0), 0) / engineers.length
      : 0;
    return {
      resolved,
      sla_compliance: resolved ? Math.round((sla_met / resolved) * 100) : 0,
      avg_resolution_hours: avg_time.toFixed(1),
    };
  }, [engineers]);

  const filtered = useMemo(() => {
    let list = [...engineers];
    if (regionFilter !== 'all') list = list.filter(e => e.region === regionFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(e => (e.name || '').toLowerCase().includes(q) || (e.email || '').toLowerCase().includes(q));
    }
    list.sort((a, b) => {
      if (sortBy === 'resolved') return (b.resolved || b.resolved_count || 0) - (a.resolved || a.resolved_count || 0);
      if (sortBy === 'sla') return (b.sla_compliance_pct ?? b.sla_compliance ?? 0) - (a.sla_compliance_pct ?? a.sla_compliance ?? 0);
      return (a.avg_resolution_hours || 0) - (b.avg_resolution_hours || 0);
    });
    return list;
  }, [engineers, regionFilter, search, sortBy]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Engineers KPI</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Individual performance metrics per engineer — resolved count, SLA compliance, and avg resolution time.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-500"><TrendingUp size={18} /></div>
          <div><p className="text-sm text-gray-500">Total Resolved</p><p className="text-2xl font-bold">{stats.resolved}</p></div>
        </div>
        <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-green-500/10 text-green-500"><ShieldCheck size={18} /></div>
          <div><p className="text-sm text-gray-500">SLA Compliance</p><p className="text-2xl font-bold text-green-500">{stats.sla_compliance}%</p></div>
        </div>
        <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-orange-500/10 text-orange-500"><Clock size={18} /></div>
          <div><p className="text-sm text-gray-500">Avg Resolution</p><p className="text-2xl font-bold">{stats.avg_resolution_hours}h</p></div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${tp('engineers', 'engineers').toLowerCase()}...`}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm"
          />
        </div>
        <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm">
          <option value="all">All Regions</option>
          {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm">
          <option value="resolved">Sort by Resolved</option>
          <option value="sla">Sort by SLA Compliance</option>
          <option value="time">Sort by Fastest Resolution</option>
        </select>
      </div>

      <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 dark:bg-gray-900 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-6 py-3">Rank</th>
              <th className="px-6 py-3">Engineer</th>
              <th className="px-6 py-3">Region</th>
              <th className="px-6 py-3 text-center">Resolved</th>
              <th className="px-6 py-3 text-center">Avg Time</th>
              <th className="px-6 py-3 text-right">SLA</th>
              <th className="w-8"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filtered.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-12 text-gray-500">No engineers match the filters.</td></tr>
            ) : filtered.map((eng, idx) => {
              const resolved = eng.resolved ?? eng.resolved_count ?? 0;
              const sla = eng.sla_compliance_pct ?? eng.sla_compliance ?? 0;
              return (
                <tr
                  key={eng.id}
                  onClick={() => setSelectedId(eng.id)}
                  className="hover:bg-indigo-50/40 dark:hover:bg-gray-700/50 cursor-pointer group transition-colors"
                >
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                      idx === 0 ? 'bg-amber-500/20 text-amber-600' :
                      idx === 1 ? 'bg-slate-400/20 text-slate-500' :
                      idx === 2 ? 'bg-orange-500/20 text-orange-600' :
                      'bg-gray-100 dark:bg-gray-700 text-gray-500'
                    }`}>{idx + 1}</span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-bold text-gray-900 dark:text-white">{eng.name}</p>
                    <p className="text-xs text-gray-500">{eng.email}</p>
                  </td>
                  <td className="px-6 py-4 text-gray-500">{eng.region || 'N/A'}</td>
                  <td className="px-6 py-4 text-center font-bold tabular-nums">{resolved}</td>
                  <td className="px-6 py-4 text-center tabular-nums">{eng.avg_resolution_hours}h</td>
                  <td className="px-6 py-4 text-right">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${
                      sla >= 90 ? 'bg-green-500/10 text-green-600' :
                      sla >= 75 ? 'bg-orange-500/10 text-orange-600' :
                      'bg-red-500/10 text-red-600'
                    }`}>{sla}%</span>
                  </td>
                  <td className="px-3 py-4 text-gray-400 group-hover:text-indigo-500 transition-colors">
                    <ChevronRight size={16} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* KPI Drawer */}
      {selectedId && (
        <KPIDrawer
          type="engineer"
          entityId={selectedId}
          onClose={() => setSelectedId(null)}
          rankingsData={engineers}
        />
      )}
    </div>
  );
}
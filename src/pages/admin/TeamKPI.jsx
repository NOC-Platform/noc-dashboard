import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Users, Clock, ShieldCheck, TrendingUp, Search, Crown, Trophy, Users2 } from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

export default function TeamKPI() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('resolved');

  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get(`${API_URL}/analytics/team-performance`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTeams(res.data || []);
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
    const resolved = teams.reduce((s, t) => s + t.resolved, 0);
    const sla_met = teams.reduce((s, t) => s + Math.round(t.resolved * t.sla_compliance / 100), 0);
    const avg_time = teams.length
      ? teams.reduce((s, t) => s + t.avg_resolution_hours, 0) / teams.length
      : 0;
    return {
      total: teams.length,
      resolved,
      sla_compliance: resolved ? Math.round((sla_met / resolved) * 100) : 0,
      avg_resolution_hours: avg_time.toFixed(1),
    };
  }, [teams]);

  const filtered = useMemo(() => {
    let list = [...teams];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(t => (t.name || '').toLowerCase().includes(q) || (t.lead_name || '').toLowerCase().includes(q));
    }
    list.sort((a, b) => {
      if (sortBy === 'resolved') return b.resolved - a.resolved;
      if (sortBy === 'sla') return b.sla_compliance - a.sla_compliance;
      return a.avg_resolution_hours - b.avg_resolution_hours;
    });
    return list;
  }, [teams, search, sortBy]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Team KPI</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Aggregated team performance metrics — resolved tickets, SLA compliance, and resolution time per team.</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-500"><Users2 size={18} /></div>
          <div>
            <p className="text-sm text-gray-500">Teams</p>
            <p className="text-2xl font-bold">{stats.total}</p>
          </div>
        </div>
        <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-500"><TrendingUp size={18} /></div>
          <div>
            <p className="text-sm text-gray-500">Total Resolved</p>
            <p className="text-2xl font-bold">{stats.resolved}</p>
          </div>
        </div>
        <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-green-500/10 text-green-500"><ShieldCheck size={18} /></div>
          <div>
            <p className="text-sm text-gray-500">SLA Compliance</p>
            <p className="text-2xl font-bold text-green-500">{stats.sla_compliance}%</p>
          </div>
        </div>
        <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-orange-500/10 text-orange-500"><Clock size={18} /></div>
          <div>
            <p className="text-sm text-gray-500">Avg Resolution</p>
            <p className="text-2xl font-bold">{stats.avg_resolution_hours}h</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search teams or leads..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm"
          />
        </div>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm">
          <option value="resolved">Sort by Resolved</option>
          <option value="sla">Sort by SLA Compliance</option>
          <option value="time">Sort by Fastest Resolution</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 dark:bg-gray-900 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-6 py-3">Rank</th>
              <th className="px-6 py-3">Team</th>
              <th className="px-6 py-3">Lead</th>
              <th className="px-6 py-3 text-center">Members</th>
              <th className="px-6 py-3 text-center">Resolved</th>
              <th className="px-6 py-3 text-center">Avg Time</th>
              <th className="px-6 py-3 text-right">SLA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filtered.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-12 text-gray-500">No teams match the filters.</td></tr>
            ) : filtered.map((tm, idx) => (
              <tr key={tm.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                    idx === 0 ? 'bg-amber-500/20 text-amber-600' :
                    idx === 1 ? 'bg-slate-400/20 text-slate-500' :
                    idx === 2 ? 'bg-orange-500/20 text-orange-600' :
                    'bg-gray-100 dark:bg-gray-700 text-gray-500'
                  }`}>{idx + 1}</span>
                </td>
                <td className="px-6 py-4 font-bold text-gray-900 dark:text-white">{tm.name}</td>
                <td className="px-6 py-4">
                  {tm.lead_name ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-yellow-600 dark:text-yellow-400">
                      <Crown size={12} /> {tm.lead_name}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </td>
                <td className="px-6 py-4 text-center tabular-nums">{tm.member_count}</td>
                <td className="px-6 py-4 text-center font-bold tabular-nums">{tm.resolved}</td>
                <td className="px-6 py-4 text-center tabular-nums">{tm.avg_resolution_hours}h</td>
                <td className="px-6 py-4 text-right">
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${
                    tm.sla_compliance >= 90 ? 'bg-green-500/10 text-green-600' :
                    tm.sla_compliance >= 75 ? 'bg-orange-500/10 text-orange-600' :
                    'bg-red-500/10 text-red-600'
                  }`}>{tm.sla_compliance}%</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useTheme } from '../../ThemeContext';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell
} from 'recharts';
import { Filter, Users, Clock, ShieldCheck, TrendingUp } from 'lucide-react';

const ALL_REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern',
  'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah',
  'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'
];

export default function EngineerPerformance() {
  const { isDark } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [regionFilter, setRegionFilter] = useState('all');
  const [engineerFilter, setEngineerFilter] = useState('all');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ticketsRes, techsRes] = await Promise.all([
          axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setTickets(ticketsRes.data || []);
        setEngineers(techsRes.data || []);
      } catch (err) {
        console.error("Failed to fetch data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  // --- COMPLEX DATA PROCESSING ENGINE ---
  const analytics = useMemo(() => {
    if (!tickets.length || !engineers.length) return null;

    // 1. Filter Tickets
    const filteredTickets = tickets.filter(t => {
      const rawRegion = t.region || t.customer_region || '';
      const cleanRegion = rawRegion.replace(' Region', '').trim();
      const matchesRegion = regionFilter === 'all' || cleanRegion === regionFilter;
      const matchesEngineer = engineerFilter === 'all' || t.assigned_technician_id === engineerFilter;
      return matchesRegion && matchesEngineer;
    });

    let totalResolved = 0;
    let slaMet = 0;
    let totalResolutionTimeMs = 0;
    let validResolutionTimes = 0;
    const dailyVolume = {};
    const leaderboard = {};

    filteredTickets.forEach(t => {
      // Only calculate for resolved/closed
      if (t.status === 'resolved' || t.status === 'closed') {
        totalResolved++;

        if (!t.sla_breached) slaMet++;

        if (t.created_at && t.resolved_at) {
          const created = new Date(t.created_at).getTime();
          const resolved = new Date(t.resolved_at).getTime();
          if (resolved > created) {
            totalResolutionTimeMs += (resolved - created);
            validResolutionTimes++;
          }
        }

        const date = new Date(t.resolved_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
        dailyVolume[date] = (dailyVolume[date] || 0) + 1;

        // Leaderboard stats
        const engId = t.assigned_technician_id;
        if (engId) {
          if (!leaderboard[engId]) leaderboard[engId] = { resolved: 0, slaMet: 0 };
          leaderboard[engId].resolved++;
          if (!t.sla_breached) leaderboard[engId].slaMet++;
        }
      }
    });

    const slaPercentage = totalResolved > 0 ? Math.round((slaMet / totalResolved) * 100) : 0;
    const avgResolutionHrs = validResolutionTimes > 0
      ? (totalResolutionTimeMs / validResolutionTimes / (1000 * 60 * 60)).toFixed(1)
      : 0;

    const areaChartData = Object.keys(dailyVolume)
      .map(date => ({ date, tickets: dailyVolume[date] }))
      .reverse();

    const pieData = [
      { name: 'SLA Met', value: slaMet },
      { name: 'SLA Breached', value: totalResolved - slaMet }
    ];

    const leaderboardArray = Object.keys(leaderboard).map(id => {
      const eng = engineers.find(e => e.id === id);
      const stats = leaderboard[id];
      return {
        name: eng ? eng.name : 'Unknown',
        resolved: stats.resolved,
        slaPercent: Math.round((stats.slaMet / stats.resolved) * 100)
      };
    }).sort((a, b) => b.resolved - a.resolved).slice(0, 5); // Top 5

    return {
      totalResolved,
      slaPercentage,
      avgResolutionHrs,
      slaBreaches: totalResolved - slaMet,
      areaChartData,
      pieData,
      leaderboardArray
    };
  }, [tickets, engineers, regionFilter, engineerFilter]);

  if (loading) {
    return <div className="p-8 text-center text-gray-500 animate-pulse text-lg">Loading performance data...</div>;
  }

  const tooltipStyle = {
    backgroundColor: isDark ? '#1f2937' : '#fff',
    borderColor: isDark ? '#374151' : '#e5e7eb',
    color: isDark ? '#fff' : '#000',
    borderRadius: '8px'
  };

  return (
    <div className="flex flex-col h-[calc(100vh-130px)] overflow-y-auto pr-2 pb-8">

      {/* HEADER & FILTERS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 shrink-0">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Engineer Performance</h1>
          <p className="text-gray-500 dark:text-gray-400">Track KPIs, SLAs, and resolution density by engineer and region.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Region Filter */}
          <div className="flex items-center gap-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 shadow-sm">
            <Filter size={16} className="text-gray-500" />
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="bg-transparent text-sm text-gray-900 dark:text-white outline-none cursor-pointer"
            >
              {/* ADDED DARK MODE CLASSES TO OPTIONS */}
              <option value="all" className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white">All Regions</option>
              {ALL_REGIONS.map(r => (
                <option key={r} value={r} className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white">
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Engineer Filter */}
          <div className="flex items-center gap-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 shadow-sm">
            <Users size={16} className="text-gray-500" />
            <select
              value={engineerFilter}
              onChange={(e) => setEngineerFilter(e.target.value)}
              className="bg-transparent text-sm text-gray-900 dark:text-white outline-none cursor-pointer"
            >
              {/* ADDED DARK MODE CLASSES TO OPTIONS */}
              <option value="all" className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white">All Engineers</option>
              {engineers.map(e => (
                <option key={e.id} value={e.id} className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white">
                  {e.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {!analytics || analytics.totalResolved === 0 ? (
        <div className="p-12 text-center text-gray-500 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          No resolved tickets match the selected filters.
        </div>
      ) : (
        <>
          {/* TOP KPI CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 shrink-0">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Resolved</p>
                  <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{analytics.totalResolved}</h3>
                </div>
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-500">
                  <TrendingUp size={20} />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Avg Resolution Time</p>
                  <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{analytics.avgResolutionHrs} <span className="text-lg text-gray-500">hrs</span></h3>
                </div>
                <div className="p-2 bg-orange-50 dark:bg-orange-900/30 rounded-lg text-orange-500">
                  <Clock size={20} />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">SLA Compliance</p>
                  <h3 className="text-3xl font-bold text-green-500 mt-2">{analytics.slaPercentage}%</h3>
                </div>
                <div className="p-2 bg-green-50 dark:bg-green-900/30 rounded-lg text-green-500">
                  <ShieldCheck size={20} />
                </div>
              </div>
            </div>
          </div>

          {/* CHARTS ROW */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

            {/* Area Chart (Density) */}
            <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Resolution Density</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.areaChartData}>
                    <defs>
                      <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#374151" : "#e5e7eb"} />
                    <XAxis dataKey="date" stroke={isDark ? "#9ca3af" : "#4b5563"} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                    <YAxis stroke={isDark ? "#9ca3af" : "#4b5563"} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area type="monotone" dataKey="tickets" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorTickets)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* SLA Donut Chart */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 flex flex-col">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">SLA Breakdown</h2>
              <p className="text-xs text-gray-500 mb-4">Met vs Breached</p>
              <div className="flex-1 min-h-[200px] flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={85}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      <Cell fill="#10b981" />
                      <Cell fill="#ef4444" />
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center Text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-gray-900 dark:text-white">{analytics.slaPercentage}%</span>
                  <span className="text-xs text-gray-500 font-medium">Total SLA</span>
                </div>
              </div>
              <div className="flex justify-center gap-4 mt-4 text-sm">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-green-500"></div> <span className="text-gray-600 dark:text-gray-400">Met</span></div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-red-500"></div> <span className="text-gray-600 dark:text-gray-400">Breached</span></div>
              </div>
            </div>
          </div>

          {/* LEADERBOARD TABLE */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Top Performing Engineers</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-gray-500 border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="pb-3 font-semibold">Engineer</th>
                    <th className="pb-3 text-center font-semibold">Tickets Resolved</th>
                    <th className="pb-3 text-right font-semibold">SLA Compliance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                  {analytics.leaderboardArray.map((eng, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="py-3 font-medium text-gray-900 dark:text-white flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-xs font-bold text-gray-500">
                          {index + 1}
                        </span>
                        {eng.name}
                      </td>
                      <td className="py-3 text-center text-gray-600 dark:text-gray-400 font-bold">{eng.resolved}</td>
                      <td className="py-3 text-right">
                        <span className={`px-2 py-1 rounded-md text-xs font-bold ${eng.slaPercent >= 90 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : eng.slaPercent >= 75 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                          {eng.slaPercent}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
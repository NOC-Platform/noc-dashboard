import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useTheme } from './ThemeContext';
import { CheckCircle, Clock, AlertTriangle, ShieldCheck, TrendingUp } from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, 
  BarChart, Bar, CartesianGrid, PieChart, Pie, Cell, Legend 
} from 'recharts';

const COLORS = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#8b5cf6'];

export default function Analytics() {
  const { isDark } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
        setTickets(res.data || []);
      } catch (err) {
        console.error("Failed to fetch tickets", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 10000); // Auto-refresh every 10s
    return () => clearInterval(interval);
  }, []);

  // --- PROCESS DATA FOR KPIs & CHARTS ---
  const analytics = useMemo(() => {
    if (!tickets || tickets.length === 0) return null;

    let totalTickets = tickets.length;
    let slaMet = 0;
    let totalResolutionTimeMs = 0;
    let validResolutionTimes = 0;

    const regionData = [];
    const severityData = [];
    const trendDataObj = {};

    tickets.forEach(t => {
      // 1. SLA Check
      if (!t.sla_breached) slaMet++;

      // 2. Resolution Time (Only for resolved/closed tickets)
      if ((t.status === 'resolved' || t.status === 'closed') && t.created_at && t.resolved_at) {
        const created = new Date(t.created_at).getTime();
        const resolved = new Date(t.resolved_at).getTime();
        if (resolved > created) {
          totalResolutionTimeMs += (resolved - created);
          validResolutionTimes++;
        }
      }

      // 3. Region Data
      const rawRegion = t.region || t.customer_region || 'Unknown';
      const cleanRegion = rawRegion.replace(' Region', '').trim();
      const existingRegion = regionData.find(item => item.name === cleanRegion);
      if (existingRegion) existingRegion.value += 1; 
      else regionData.push({ name: cleanRegion, value: 1 });

      // 4. Severity Data
      const sev = t.severity || 'WARNING';
      const existingSev = severityData.find(item => item.name === sev);
      if (existingSev) existingSev.value += 1; 
      else severityData.push({ name: sev, value: 1 });

      // 5. Trend Data
      const date = new Date(t.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      trendDataObj[date] = (trendDataObj[date] || 0) + 1;
    });

    const slaPercentage = Math.round((slaMet / totalTickets) * 100);
    const avgResolutionHrs = validResolutionTimes > 0 
      ? (totalResolutionTimeMs / validResolutionTimes / (1000 * 60 * 60)).toFixed(1) 
      : 0;

    // Convert objects to arrays for charts
    const formattedRegionData = regionData.sort((a, b) => b.value - a.value);
    const formattedSeverityData = severityData.sort((a, b) => b.value - a.value);
    const formattedTrendData = Object.keys(trendDataObj)
      .map(date => ({ date, alerts: trendDataObj[date] }))
      .reverse(); // Show oldest to newest

    return {
      totalTickets,
      slaPercentage,
      avgResolutionHrs,
      slaBreaches: totalTickets - Math.round(totalTickets * slaPercentage / 100),
      regionData: formattedRegionData,
      severityData: formattedSeverityData,
      trendData: formattedTrendData
    };
  }, [tickets]);

  if (loading) {
    return <div className="p-8 text-center text-gray-500 animate-pulse text-lg">Loading Analytics...</div>;
  }

  if (!analytics) {
    return <div className="p-8 text-center text-gray-500">No tickets available to generate analytics.</div>;
  }

  const tooltipStyle = { 
    backgroundColor: isDark ? '#1f2937' : '#fff', 
    borderColor: isDark ? '#374151' : '#e5e7eb', 
    color: isDark ? '#fff' : '#000',
    borderRadius: '8px'
  };

  return (
    <div className="flex flex-col h-[calc(100vh-130px)] overflow-y-auto pr-2 pb-8">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">Analytics & KPI Insights</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">Full network breakdown, SLA tracking, and regional heatmaps.</p>
      </div>

      {/* TOP KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 shrink-0">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Alarms</p>
            <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{analytics.totalTickets}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <TrendingUp size={24} />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">SLA Compliance</p>
            <h3 className="text-3xl font-bold text-green-600 dark:text-green-400 mt-1">{analytics.slaPercentage}%</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
            <ShieldCheck size={24} />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Avg Resolution</p>
            <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{analytics.avgResolutionHrs}<span className="text-lg text-gray-500">h</span></h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400">
            <Clock size={24} />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">SLA Breaches</p>
            <h3 className="text-3xl font-bold text-red-600 dark:text-red-400 mt-1">{analytics.slaBreaches}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400">
            <AlertTriangle size={24} />
          </div>
        </div>
      </div>

      {/* CHARTS ROW 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        
        {/* Alarm Trends Line Chart */}
        <div className="lg:col-span-2 p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="text-blue-500" size={20} />
            <h2 className="text-base md:text-lg font-bold text-gray-900 dark:text-white">Alarm Trends</h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.trendData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#374151" : "#e5e7eb"} />
                <XAxis dataKey="date" stroke={isDark ? "#9ca3af" : "#4b5563"} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis stroke={isDark ? "#9ca3af" : "#4b5563"} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip contentStyle={tooltipStyle} itemStyle={{ color: '#3b82f6' }} />
                <Line type="monotone" dataKey="alerts" name="Alarms" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6' }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Donut Chart */}
        <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-base md:text-lg font-bold mb-6 text-gray-900 dark:text-white">Alarms by Severity</h2>
          <div className="h-72 flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {analytics.severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={tooltipStyle} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* CHARTS ROW 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Regional Alarm Density Bar Chart */}
        <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-base md:text-lg font-bold mb-6 text-gray-900 dark:text-white">Regional Alarm Density</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.regionData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? "#374151" : "#e5e7eb"} />
                <XAxis type="number" stroke={isDark ? "#9ca3af" : "#4b5563"} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis dataKey="name" type="category" stroke={isDark ? "#9ca3af" : "#4b5563"} width={90} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                <RechartsTooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? '#374151' : '#f3f4f6' }} />
                <Bar dataKey="value" name="Alarms" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Performance Summary Table */}
        <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-base md:text-lg font-bold mb-6 text-gray-900 dark:text-white">Performance Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-gray-500 border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="pb-3 font-semibold">Metric</th>
                  <th className="pb-3 text-right font-semibold">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                <tr>
                  <td className="py-4 text-gray-600 dark:text-gray-400">Total Alarms</td>
                  <td className="py-4 text-right font-bold text-gray-900 dark:text-white">{analytics.totalTickets}</td>
                </tr>
                <tr>
                  <td className="py-4 text-gray-600 dark:text-gray-400">SLA Met</td>
                  <td className="py-4 text-right font-bold text-green-500">{Math.round(analytics.totalTickets * analytics.slaPercentage / 100)}</td>
                </tr>
                <tr>
                  <td className="py-4 text-gray-600 dark:text-gray-400">SLA Breached</td>
                  <td className="py-4 text-right font-bold text-red-500">{analytics.slaBreaches}</td>
                </tr>
                <tr>
                  <td className="py-4 text-gray-600 dark:text-gray-400">Avg Time to Resolve</td>
                  <td className="py-4 text-right font-bold text-blue-500">{analytics.avgResolutionHrs} hours</td>
                </tr>
                <tr>
                  <td className="py-4 text-gray-600 dark:text-gray-400">Top Region</td>
                  <td className="py-4 text-right font-bold text-gray-900 dark:text-white">
                    {analytics.regionData[0]?.name || 'N/A'} ({analytics.regionData[0]?.value || 0})
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
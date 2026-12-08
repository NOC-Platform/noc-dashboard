import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { CheckCircle, Clock, AlertTriangle, ShieldCheck, TrendingUp } from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';

const ALL_REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern',
  'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah',
  'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'
];

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function ClosedJobs() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const ticketsRes = await axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${token}` } });
        const closed = ticketsRes.data.filter(t => 
          t.status.toLowerCase() === 'resolved' || t.status.toLowerCase() === 'closed'
        );
        setTickets(closed);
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

  // --- PROCESS DATA FOR KPIs & CHARTS ---
  const analytics = useMemo(() => {
    if (tickets.length === 0) return null;

    let slaMet = 0;
    let totalResolutionTimeMs = 0;
    let validResolutionTimes = 0;

    const regionCounts = {};
    const severityCounts = {};
    const trendData = {};

    tickets.forEach(t => {
      // 1. SLA Check
      if (!t.sla_breached) slaMet++;

      // 2. Resolution Time
      if (t.created_at && t.resolved_at) {
        const created = new Date(t.created_at).getTime();
        const resolved = new Date(t.resolved_at).getTime();
        if (resolved > created) {
          totalResolutionTimeMs += (resolved - created);
          validResolutionTimes++;
        }
      }

      // 3. Region Count
      const rawRegion = t.region || t.customer_region || 'Unknown';
      const cleanRegion = rawRegion.replace(' Region', '').trim();
      regionCounts[cleanRegion] = (regionCounts[cleanRegion] || 0) + 1;

      // 4. Severity Count
      const sev = t.severity || 'WARNING';
      severityCounts[sev] = (severityCounts[sev] || 0) + 1;

      // 5. Trend Data (Group by Date)
      if (t.resolved_at) {
        const date = new Date(t.resolved_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        trendData[date] = (trendData[date] || 0) + 1;
      }
    });

    const slaPercentage = Math.round((slaMet / tickets.length) * 100);
    const avgResolutionHrs = validResolutionTimes > 0 
      ? (totalResolutionTimeMs / validResolutionTimes / (1000 * 60 * 60)).toFixed(1) 
      : 0;

    const regionChartData = Object.keys(regionCounts)
      .map(key => ({ name: key, value: regionCounts[key] }))
      .sort((a, b) => b.value - a.value);

    const severityChartData = Object.keys(severityCounts)
      .map(key => ({ name: key, value: severityCounts[key] }));

    const trendChartData = Object.keys(trendData)
      .map(key => ({ date: key, tickets: trendData[key] }))
      .reverse(); // Reverse to show oldest to newest

    return {
      totalClosed: tickets.length,
      slaPercentage,
      avgResolutionHrs,
      regionChartData,
      severityChartData,
      trendChartData
    };
  }, [tickets]);

  if (loading) {
    return <div className="p-8 text-center text-gray-500 animate-pulse">Loading Analytics...</div>;
  }

  if (!analytics) {
    return <div className="p-8 text-center text-gray-500">No closed jobs available to generate analytics.</div>;
  }

  return (
    <div className="flex flex-col h-[calc(100vh-130px)] overflow-y-auto pr-2 pb-8">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">KPI & Analytics Dashboard</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">Deep dive into closed jobs, SLA performance, and alarm trends.</p>
      </div>

      {/* TOP KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Closed</p>
            <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{analytics.totalClosed}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <CheckCircle size={24} />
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
            <h3 className="text-3xl font-bold text-red-600 dark:text-red-400 mt-1">{analytics.totalClosed - Math.round(analytics.totalClosed * analytics.slaPercentage / 100)}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400">
            <AlertTriangle size={24} />
          </div>
        </div>
      </div>

      {/* CHARTS ROW 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Trend Line Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="text-blue-500" size={20} />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Job Resolution Trend</h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.trendChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.2} />
                <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff', borderRadius: '8px' }}
                  itemStyle={{ color: '#60a5fa' }}
                />
                <Line type="monotone" dataKey="tickets" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6' }} activeDot={{ r: 8 }} name="Tickets Closed" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Donut Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Alarms by Severity</h2>
          <div className="h-72 flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.severityChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {analytics.severityChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff', borderRadius: '8px' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* CHARTS ROW 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Region Bar Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Job Density by Region</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.regionChartData} layout="vertical" margin={{ left: 40, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#374151" opacity={0.2} />
                <XAxis type="number" stroke="#6b7280" tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis dataKey="name" type="category" stroke="#6b7280" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff', borderRadius: '8px' }}
                  cursor={{ fill: '#374151', opacity: 0.1 }}
                />
                <Bar dataKey="value" name="Closed Jobs" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* SLA Performance Summary Table */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Performance Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-gray-500 border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="pb-3">Metric</th>
                  <th className="pb-3 text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                <tr>
                  <td className="py-4 text-gray-600 dark:text-gray-400">Total Tickets Resolved</td>
                  <td className="py-4 text-right font-bold text-gray-900 dark:text-white">{analytics.totalClosed}</td>
                </tr>
                <tr>
                  <td className="py-4 text-gray-600 dark:text-gray-400">SLA Met</td>
                  <td className="py-4 text-right font-bold text-green-500">{Math.round(analytics.totalClosed * analytics.slaPercentage / 100)}</td>
                </tr>
                <tr>
                  <td className="py-4 text-gray-600 dark:text-gray-400">SLA Breached</td>
                  <td className="py-4 text-right font-bold text-red-500">{analytics.totalClosed - Math.round(analytics.totalClosed * analytics.slaPercentage / 100)}</td>
                </tr>
                <tr>
                  <td className="py-4 text-gray-600 dark:text-gray-400">Avg Time to Resolve</td>
                  <td className="py-4 text-right font-bold text-blue-500">{analytics.avgResolutionHrs} hours</td>
                </tr>
                <tr>
                  <td className="py-4 text-gray-600 dark:text-gray-400">Top Region</td>
                  <td className="py-4 text-right font-bold text-gray-900 dark:text-white">
                    {analytics.regionChartData[0]?.name || 'N/A'} ({analytics.regionChartData[0]?.value || 0})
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
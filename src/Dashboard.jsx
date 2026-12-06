import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Layout from './Layout';
import { useTheme } from './ThemeContext';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';
import { AlertTriangle, CheckCircle, Users, Clock } from 'lucide-react';

export default function Dashboard() {
  const theme = useTheme();
  const isDark = theme?.isDark ?? true;

  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const ticketsRes = await axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${token}` } });
        const techRes = await axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } });
        setTickets(ticketsRes.data || []);
        setTechnicians(techRes.data || []);
      } catch (err) {
        console.error("Fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  if (loading) {
    return (
      <Layout role="admin">
        <div className="flex items-center justify-center h-full">
          <p className="text-gray-500 font-medium">Loading Dashboard...</p>
        </div>
      </Layout>
    );
  }

  const activeTickets = tickets.filter(t => t.status !== 'resolved' && t.status !== 'closed');
  const resolvedTickets = tickets.filter(t => t.status === 'resolved' || t.status === 'closed');
  const slaBreaches = tickets.filter(t => t.sla_breached && t.status !== 'resolved');
  const availableEngineers = technicians.filter(t => t.status === 'available');

  const regionData = tickets.reduce((acc, t) => {
    const r = t.region || 'Unassigned';
    const existing = acc.find(item => item.name === r);
    if (existing) existing.value += 1;
    else acc.push({ name: r, value: 1 });
    return acc;
  }, []).sort((a, b) => b.value - a.value).slice(0, 8);

  const severityData = [
    { name: 'Disaster', value: tickets.filter(t => t.severity?.toLowerCase() === 'disaster').length, color: '#ef4444' },
    { name: 'High', value: tickets.filter(t => t.severity?.toLowerCase() === 'high').length, color: '#f97316' },
    { name: 'Average', value: tickets.filter(t => t.severity?.toLowerCase() === 'average').length, color: '#eab308' },
    { name: 'Warning', value: tickets.filter(t => t.severity?.toLowerCase() === 'warning').length, color: '#3b82f6' },
  ].filter(item => item.value > 0);

  const trendData = tickets.reduce((acc, t) => {
    const date = new Date(t.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const existing = acc.find(item => item.date === date);
    if (existing) existing.alerts += 1;
    else acc.push({ date, alerts: 1 });
    return acc;
  }, []);

  const recentActivity = tickets.slice(0, 10);

  return (
    <Layout role="admin">
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Executive Dashboard</h1>
        <p className="text-gray-500 dark:text-gray-400">Real-time snapshot of your network operations.</p>
      </div>

      {/* TOP STAT CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
        <div className="p-3 md:p-4 rounded-xl border shadow-sm flex items-center gap-2 md:gap-4 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-gray-500 font-medium truncate">Active Tickets</p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">{activeTickets.length}</h3>
          </div>
        </div>

        <div className="p-3 md:p-4 rounded-xl border shadow-sm flex items-center gap-2 md:gap-4 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400 shrink-0">
            <CheckCircle size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-gray-500 font-medium truncate">Resolved</p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">{resolvedTickets.length}</h3>
          </div>
        </div>

        <div className="p-3 md:p-4 rounded-xl border shadow-sm flex items-center gap-2 md:gap-4 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
            <Users size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-gray-500 font-medium truncate">Engineers Available</p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">{availableEngineers.length} / {technicians.length}</h3>
          </div>
        </div>

        <div className="p-3 md:p-4 rounded-xl border shadow-sm flex items-center gap-2 md:gap-4 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
            <Clock size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-gray-500 font-medium truncate">SLA Breaches</p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">{slaBreaches.length}</h3>
          </div>
        </div>
      </div>

      {/* MIDDLE CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* NEW HORIZONTAL BAR CHART */}
        <div className="lg:col-span-2 p-4 rounded-xl border shadow-sm bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-bold mb-2 text-gray-900 dark:text-white">Top 8 Regions</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              {/* layout="vertical" flips the chart - regions on Y-axis, bars extend horizontally */}
              <BarChart
                data={regionData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} horizontal={false} />
                <XAxis type="number" stroke={isDark ? "#9ca3af" : "#4b5563"} allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke={isDark ? "#9ca3af" : "#4b5563"}
                  tick={{ fontSize: 12 }}
                  width={110}
                />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', borderColor: isDark ? '#374151' : '#e5e7eb', color: isDark ? '#fff' : '#000' }} />
                {/* barSize={20} makes bars thicker */}
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-4 rounded-xl border shadow-sm bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-bold mb-2 text-gray-900 dark:text-white">Severity</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={severityData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5}>
                  {severityData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', borderColor: isDark ? '#374151' : '#e5e7eb', color: isDark ? '#fff' : '#000' }} />
                <Legend verticalAlign="bottom" height={30} iconType="circle" wrapperStyle={{ fontSize: '12px', color: isDark ? '#9ca3af' : '#4b5563' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-4 rounded-xl border shadow-sm bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-bold mb-2 text-gray-900 dark:text-white">Ticket Trends</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} vertical={false} />
                <XAxis dataKey="date" stroke={isDark ? "#9ca3af" : "#4b5563"} tick={{ fontSize: 12 }} />
                <YAxis stroke={isDark ? "#9ca3af" : "#4b5563"} tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', borderColor: isDark ? '#374151' : '#e5e7eb', color: isDark ? '#fff' : '#000' }} />
                <Line type="monotone" dataKey="alerts" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-4 rounded-xl border shadow-sm flex flex-col bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Recent Activity</h2>
            <button onClick={() => navigate('/jobs')} className="text-xs text-blue-500 hover:underline">View All</button>
          </div>

          <div className="overflow-y-auto max-h-[280px] pr-2 space-y-3">
            {recentActivity.map(t => (
              <div key={t.id} className="flex flex-col gap-1 pb-3 border-b border-gray-100 dark:border-gray-700 last:border-0">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-bold text-gray-900 dark:text-white block">{t.title}</span>
                    <span className="text-xs text-gray-600 dark:text-gray-400 block mt-0.5 line-clamp-2">{t.description}</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-200 whitespace-nowrap">{new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300">{t.status}</span>
                  <span className="text-xs text-gray-500">{t.region}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
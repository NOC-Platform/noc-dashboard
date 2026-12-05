import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Layout from './Layout';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, 
  LineChart, Line, PieChart, Pie, Cell, Legend 
} from 'recharts';
import { AlertTriangle, CheckCircle, Users, Clock } from 'lucide-react';

export default function Dashboard() {
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const navigate = useNavigate();
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');
  const isDark = document.documentElement.classList.contains('dark');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const ticketsRes = await axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${token}` } });
        const techRes = await axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } });
        setTickets(ticketsRes.data);
        setTechnicians(techRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // --- CALCULATIONS ---
  const activeTickets = tickets.filter(t => t.status !== 'resolved' && t.status !== 'closed');
  const resolvedTickets = tickets.filter(t => t.status === 'resolved' || t.status === 'closed');
  const slaBreaches = tickets.filter(t => t.sla_breached && t.status !== 'resolved');
  const availableEngineers = technicians.filter(t => t.status === 'available');

  // Group by Region
  const regionData = tickets.reduce((acc, t) => {
    const r = t.region || 'Unassigned';
    const existing = acc.find(item => item.name === r);
    if (existing) existing.value += 1; 
    else acc.push({ name: r, value: 1 });
    return acc;
  }, []).sort((a,b) => b.value - a.value).slice(0, 5); // Top 5 regions

  // Group by Severity (for Donut Chart)
  const severityData = [
    { name: 'Disaster', value: tickets.filter(t => t.severity === 'DISASTER' || t.severity === 'disaster').length, color: '#ef4444' },
    { name: 'High', value: tickets.filter(t => t.severity === 'HIGH' || t.severity === 'high').length, color: '#f97316' },
    { name: 'Average', value: tickets.filter(t => t.severity === 'AVERAGE' || t.severity === 'average').length, color: '#eab308' },
    { name: 'Warning', value: tickets.filter(t => t.severity === 'WARNING' || t.severity === 'warning').length, color: '#3b82f6' },
  ].filter(item => item.value > 0);

  // Ticket Trend over last 7 days
  const trendData = tickets.reduce((acc, t) => {
    const date = new Date(t.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const existing = acc.find(item => item.date === date);
    if (existing) existing.alerts += 1; 
    else acc.push({ date, alerts: 1 });
    return acc;
  }, []);

  const recentActivity = tickets.slice(0, 4); // Latest 4 tickets

  if (loading) return <Layout role="admin"><p className="text-gray-500">Loading Analytics...</p></Layout>;

  return (
    <Layout role="admin">
      <div className="mb-8">
        <h1 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Executive Dashboard</h1>
        <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>Real-time snapshot of your network operations.</p>
      </div>

      {/* TOP STAT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className={`p-6 rounded-xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <AlertTriangle size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Active Tickets</p>
            <h3 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{activeTickets.length}</h3>
          </div>
        </div>

        <div className={`p-6 rounded-xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Resolved (All Time)</p>
            <h3 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{resolvedTickets.length}</h3>
          </div>
        </div>

        <div className={`p-6 rounded-xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400">
            <Users size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Available Engineers</p>
            <h3 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{availableEngineers.length} / {technicians.length}</h3>
          </div>
        </div>

        <div className={`p-6 rounded-xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">SLA Breaches</p>
            <h3 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{slaBreaches.length}</h3>
          </div>
        </div>
      </div>

      {/* MIDDLE CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* REGION BAR CHART */}
        <div className={`lg:col-span-2 p-6 rounded-xl border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <h2 className="text-lg font-bold mb-4">Top 5 Regions by Alerts</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} vertical={false} />
                <XAxis dataKey="name" stroke={isDark ? "#9ca3af" : "#4b5563"} />
                <YAxis stroke={isDark ? "#9ca3af" : "#4b5563"} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff' }} />
                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* SEVERITY DONUT CHART */}
        <div className={`p-6 rounded-xl border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <h2 className="text-lg font-bold mb-4">Severity Distribution</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={severityData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5}>
                  {severityData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff' }} />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* TREND LINE CHART */}
        <div className={`lg:col-span-2 p-6 rounded-xl border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <h2 className="text-lg font-bold mb-4">Ticket Trends</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} vertical={false} />
                <XAxis dataKey="date" stroke={isDark ? "#9ca3af" : "#4b5563"} />
                <YAxis stroke={isDark ? "#9ca3af" : "#4b5563"} />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff' }} />
                <Line type="monotone" dataKey="alerts" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* RECENT ACTIVITY MINI LIST */}
        <div className={`p-6 rounded-xl border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold">Recent Activity</h2>
            <button onClick={() => navigate('/jobs')} className="text-sm text-blue-500 hover:underline">View All</button>
          </div>
          <div className="space-y-4">
            {recentActivity.map(t => (
              <div key={t.id} className={`flex flex-col gap-1 pb-3 border-b last:border-0 ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
                <div className="flex justify-between items-start">
                  <span className="text-sm font-bold truncate max-w-[180px]">{t.title}</span>
                  <span className="text-xs text-gray-500 whitespace-nowrap">{new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="flex items-center gap-2">
                   <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 capitalize">{t.status}</span>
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
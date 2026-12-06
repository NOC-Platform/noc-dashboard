import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import DispatcherLayout from '../../layouts/DispatcherLayout';
import { useTheme } from '../../ThemeContext';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { AlertTriangle, CheckCircle, Users, Clock, Inbox, UserX, Activity } from 'lucide-react';

export default function DispatcherDashboard() {
  const { isDark } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ticketsRes, techRes] = await Promise.all([
          axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        setTickets(ticketsRes.data || []);
        setTechnicians(techRes.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [token]);

  if (loading) {
    return (
      <DispatcherLayout>
        <div className="flex items-center justify-center h-full">
          <p className="text-gray-500">Loading Dispatcher Dashboard...</p>
        </div>
      </DispatcherLayout>
    );
  }

  // Dispatcher-specific stats
  const unassigned = tickets.filter(t => !t.assigned_technician_id && t.status !== 'resolved' && t.status !== 'closed');
  const inProgress = tickets.filter(t => t.assigned_technician_id && t.status !== 'resolved' && t.status !== 'closed');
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

  return (
    <DispatcherLayout>
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Dispatcher Dashboard</h1>
        <p className="text-gray-500 dark:text-gray-400">Real-time operations overview.</p>
      </div>

      {/* STAT CARDS - Dispatcher Focus */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
        <div className="p-3 md:p-4 rounded-xl border shadow-sm flex items-center gap-2 md:gap-4 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
            <Inbox size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-sm text-gray-500 font-medium truncate">Unassigned</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{unassigned.length}</h3>
          </div>
        </div>

        <div className="p-3 md:p-4 rounded-xl border shadow-sm flex items-center gap-2 md:gap-4 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <Activity size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-sm text-gray-500 font-medium truncate">In Progress</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{inProgress.length}</h3>
          </div>
        </div>

        <div className="p-3 md:p-4 rounded-xl border shadow-sm flex items-center gap-2 md:gap-4 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400 shrink-0">
            <Users size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-sm text-gray-500 font-medium truncate">Engineers Available</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{availableEngineers.length}/{technicians.length}</h3>
          </div>
        </div>

        <div className="p-3 md:p-4 rounded-xl border shadow-sm flex items-center gap-2 md:gap-4 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
            <Clock size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-sm text-gray-500 font-medium truncate">SLA Breaches</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{slaBreaches.length}</h3>
          </div>
        </div>
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 p-4 rounded-xl border shadow-sm bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-bold mb-2 text-gray-900 dark:text-white">Top 8 Regions</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} horizontal={false} />
                <XAxis type="number" stroke={isDark ? "#9ca3af" : "#4b5563"} allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis dataKey="name" type="category" stroke={isDark ? "#9ca3af" : "#4b5563"} tick={{ fontSize: 12 }} width={110} />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', borderColor: isDark ? '#374151' : '#e5e7eb', color: isDark ? '#fff' : '#000' }} />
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

      {/* UNASSIGNED QUEUE */}
      <div className="p-4 rounded-xl border shadow-sm bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Unassigned Queue</h2>
          <button onClick={() => navigate('/dispatcher/jobs')} className="text-sm text-blue-500 hover:underline">View All →</button>
        </div>
        {unassigned.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center">All tickets are assigned. 🎉</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {unassigned.slice(0, 5).map(t => (
              <div key={t.id} onClick={() => navigate('/dispatcher/jobs')} className="p-3 rounded border border-gray-200 dark:border-gray-700 hover:border-blue-500 cursor-pointer">
                <div className="flex justify-between items-start">
                  <span className="font-bold text-sm text-gray-900 dark:text-white truncate">{t.title}</span>
                  <span className="text-xs text-gray-500">{t.region}</span>
                </div>
                <span className="text-xs text-red-500 font-bold">{t.severity}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </DispatcherLayout>
  );
}
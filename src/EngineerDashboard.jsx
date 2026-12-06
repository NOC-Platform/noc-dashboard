import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Layout from './Layout';
import { Clock, AlertTriangle, ChevronRight, CheckCircle, TrendingUp, ListTodo } from 'lucide-react';

export default function EngineerDashboard() {
  const [tickets, setTickets] = useState([]);
  const [history, setHistory] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());
  const navigate = useNavigate();

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  // Real-time clock
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ticketsRes, historyRes, profileRes] = await Promise.all([
          axios.get(`${API_URL}/engineer/tickets/`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/engineer/tickets/history`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/engineer/me`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: null }))
        ]);
        setTickets(ticketsRes.data || []);
        setHistory(historyRes.data || []);
        setProfile(profileRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getSeverityColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DISASTER': return 'bg-red-500/20 text-red-500 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-500 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
    }
  };

  const getTimeElapsed = (createdAt) => {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const getGreeting = () => {
    const hour = now.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const firstName = profile?.name?.split(' ')[0] || 'Engineer';

  const resolvedToday = history.filter(t => {
    if (!t.resolved_at) return false;
    return new Date(t.resolved_at).toDateString() === now.toDateString();
  }).length;

  if (loading) return <Layout role="engineer"><p className="text-gray-500">Loading...</p></Layout>;

  return (
    <Layout role="engineer">
      {/* GREETING + CLOCK */}
      <div className="mb-4 md:mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-2">
        <div>
          <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">
            {getGreeting()}, {firstName}! 👋
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">
            Here's your workload for today.
          </p>
        </div>
        <div className="text-left md:text-right">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <p className="text-lg md:text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
            {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
        <div className="p-3 md:p-4 rounded-xl border shadow-sm bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-1 text-blue-500">
            <ListTodo size={16} /> <span className="text-xs font-medium">Active Jobs</span>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{tickets.length}</p>
        </div>

        <div className="p-3 md:p-4 rounded-xl border shadow-sm bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-1 text-green-500">
            <CheckCircle size={16} /> <span className="text-xs font-medium">Resolved Today</span>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{resolvedToday}</p>
        </div>

        <div className="p-3 md:p-4 rounded-xl border shadow-sm bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-1 text-orange-500">
            <TrendingUp size={16} /> <span className="text-xs font-medium">Total Resolved</span>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{history.length}</p>
        </div>

        <div className="p-3 md:p-4 rounded-xl border shadow-sm bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-1 text-red-500">
            <AlertTriangle size={16} /> <span className="text-xs font-medium">SLA Risk</span>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
            {tickets.filter(t => {
              if (!t.sla_deadline) return false;
              const timeLeft = new Date(t.sla_deadline) - Date.now();
              return timeLeft > 0 && timeLeft < 3600000;
            }).length}
          </p>
        </div>
      </div>

      {/* ASSIGNED JOBS */}
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white">Assigned to You</h2>
        <button onClick={() => navigate('/engineer/jobs')} className="text-xs md:text-sm text-blue-500 hover:underline">
          View All →
        </button>
      </div>

      {tickets.length === 0 ? (
        <div className="text-center py-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <CheckCircle size={48} className="mx-auto mb-3 text-green-500" />
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">All Clear!</h3>
          <p className="text-sm text-gray-500">No pending jobs assigned to you.</p>
        </div>
      ) : (
        <div className="max-h-[calc(100vh-420px)] md:max-h-[calc(100vh-380px)] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {tickets.map(ticket => (
              <div
                key={ticket.id}
                onClick={() => navigate(`/engineer/jobs/${ticket.id}`)}
                className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 cursor-pointer hover:border-blue-500 dark:hover:border-blue-500 transition-colors"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${getSeverityColor(ticket.severity)}`}>
                    {ticket.severity}
                  </span>
                  <span className="text-[10px] text-gray-500 flex items-center gap-1">
                    <Clock size={10} /> {getTimeElapsed(ticket.created_at)}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1 truncate">{ticket.title}</h3>
                <p className="text-xs text-gray-500 line-clamp-2 mb-2">{ticket.description}</p>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                    {ticket.status.replace('_', ' ')}
                  </span>
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Layout>
  );
}
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useTheme } from './ThemeContext';
import { Clock, ChevronRight, CheckCircle } from 'lucide-react';

export default function EngineerJobs() {
  const { isDark } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  // Fetch data + auto-refresh every 5s
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/tickets/`, { headers: { Authorization: `Bearer ${token}` } });
        setTickets(res.data || []);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const getSeverityColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DISASTER': return 'bg-red-500/20 text-red-500 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-500 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
    }
  };

  if (loading) return <p className="text-gray-500">Loading jobs...</p>;

  return (
    <div>
      <div className="mb-4 md:mb-6">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">My Assigned Jobs</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">{tickets.length} open tickets</p>
      </div>

      {tickets.length === 0 ? (
        <div className="text-center py-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <CheckCircle size={48} className="mx-auto mb-3 text-green-500" />
          <p className="text-sm text-gray-500 dark:text-gray-400">No jobs assigned to you.</p>
        </div>
      ) : (
        <div className="h-[calc(100vh-260px)] md:h-[calc(100vh-240px)] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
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
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <Clock size={10} /> SLA: {ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'N/A'}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1">{ticket.title}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-3">{ticket.description}</p>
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
    </div>
  );
}
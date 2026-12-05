import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';
import { CheckCircle, Clock, Calendar } from 'lucide-react';

export default function EngineerHistory() {
  const [tickets, setTickets] = useState([]);
  const [filter, setFilter] = useState('today'); // 'today', 'week', 'month'
  
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');
  const isDark = document.documentElement.classList.contains('dark');

  useEffect(() => {
    const fetchHistory = async () => {
      const res = await axios.get(`${API_URL}/engineer/tickets/history`, { headers: { Authorization: `Bearer ${token}` } });
      setTickets(res.data);
    };
    fetchHistory();
  }, []);

  // Filter logic
  const now = new Date();
  const filteredData = tickets.filter(t => {
    if (filter === 'today') return new Date(t.resolved_at).toDateString() === now.toDateString();
    if (filter === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return new Date(t.resolved_at) >= weekAgo;
    }
    if (filter === 'month') {
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      return new Date(t.resolved_at) >= monthAgo;
    }
    return true;
  });

  return (
    <Layout role="engineer">
      <div className="mb-8">
        <h1 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>My Performance</h1>
        <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>Track your resolved tickets and productivity.</p>
      </div>

      {/* FILTER BUTTONS */}
      <div className="flex gap-2 mb-6">
        {['today', 'week', 'month'].map(f => (
          <button 
            key={f} 
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg font-medium capitalize transition-colors ${
              filter === f 
                ? 'bg-blue-600 text-white' 
                : (isDark ? 'bg-gray-800 text-gray-400' : 'bg-gray-200 text-gray-600')
            }`}
          >
            {f === 'today' ? 'Today' : f === 'week' ? 'This Week' : 'This Month'}
          </button>
        ))}
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="text-green-500" size={20} />
            <h3 className="text-sm font-semibold text-gray-500">Resolved Jobs</h3>
          </div>
          <p className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{filteredData.length}</p>
        </div>
      </div>

      {/* LIST */}
      <div className={`rounded-lg border overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="font-bold">Resolved Tickets</h2>
        </div>
        {filteredData.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No jobs resolved in this period.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-200'}`}>
              {filteredData.map(t => (
                <tr key={t.id} className={isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                  <td className="px-6 py-4">
                    <div className="font-medium">{t.title}</div>
                    <div className="text-xs text-gray-500">{t.region}</div>
                  </td>
                  <td className="px-6 py-4 text-right text-gray-400">
                    <Clock size={14} className="inline mr-1" />
                    {new Date(t.resolved_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  );
}
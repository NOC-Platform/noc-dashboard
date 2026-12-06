import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';
import { CheckCircle, Clock, Calendar } from 'lucide-react';

export default function EngineerHistory() {
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState('today');
  const [loading, setLoading] = useState(true);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/tickets/history`, { headers: { Authorization: `Bearer ${token}` } });
        setHistory(res.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const filtered = history.filter(t => {
    if (!t.resolved_at) return false;
    const date = new Date(t.resolved_at);
    const now = new Date();
    if (filter === 'today') return date.toDateString() === now.toDateString();
    if (filter === 'week') return (now - date) < 7 * 24 * 60 * 60 * 1000;
    if (filter === 'month') return (now - date) < 30 * 24 * 60 * 60 * 1000;
    return true;
  });

  if (loading) return <Layout role="engineer"><p className="text-gray-500">Loading...</p></Layout>;

  return (
    <Layout role="engineer">
      <div className="mb-4 md:mb-6">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">My History</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">All your resolved jobs.</p>
      </div>

      {/* Filter Buttons */}
      <div className="flex gap-2 mb-4">
        {['today', 'week', 'month'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-bold capitalize ${
              filter === f
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'
            }`}
          >
            {f === 'today' ? 'Today' : f === 'week' ? 'This Week' : 'This Month'}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
            <CheckCircle size={20} />
          </div>
          <div>
            <p className="text-xs text-gray-500">Resolved</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{filtered.length}</p>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <Calendar size={48} className="mx-auto mb-3 text-gray-400" />
          <p className="text-sm text-gray-500">No jobs resolved in this period.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(t => (
            <div key={t.id} className="p-3 md:p-4 rounded-lg border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
              <p className="font-bold text-sm text-gray-900 dark:text-white">{t.title}</p>
              <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                <span>{t.region}</span>
                <span className="flex items-center gap-1"><Clock size={10} /> {new Date(t.resolved_at).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
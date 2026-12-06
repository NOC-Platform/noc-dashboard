import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';
import { CheckCircle, Clock, TrendingUp, Calendar } from 'lucide-react';

export default function EngineerPerformance() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/tickets/history`, { headers: { Authorization: `Bearer ${token}` } });
        setHistory(res.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const today = history.filter(t => t.resolved_at && new Date(t.resolved_at).toDateString() === new Date().toDateString()).length;
  const week = history.filter(t => t.resolved_at && (Date.now() - new Date(t.resolved_at)) < 7 * 24 * 60 * 60 * 1000).length;
  const month = history.filter(t => t.resolved_at && (Date.now() - new Date(t.resolved_at)) < 30 * 24 * 60 * 60 * 1000).length;

  const avgResolution = history.length > 0
    ? Math.round(history.reduce((sum, t) => {
        if (!t.resolved_at) return sum;
        return sum + (new Date(t.resolved_at) - new Date(t.created_at)) / 60000;
      }, 0) / history.length)
    : 0;

  if (loading) return <Layout role="engineer"><p className="text-gray-500">Loading...</p></Layout>;

  return (
    <Layout role="engineer">
      <div className="mb-4 md:mb-6">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">My Performance</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">Your productivity at a glance.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
        <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-2 text-blue-500">
            <CheckCircle size={16} /> <span className="text-xs font-medium">Today</span>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{today}</p>
        </div>
        <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-2 text-green-500">
            <TrendingUp size={16} /> <span className="text-xs font-medium">This Week</span>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{week}</p>
        </div>
        <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-2 text-orange-500">
            <Calendar size={16} /> <span className="text-xs font-medium">This Month</span>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{month}</p>
        </div>
        <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-2 text-purple-500">
            <Clock size={16} /> <span className="text-xs font-medium">Avg Time</span>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{avgResolution}m</p>
        </div>
      </div>

      <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
        <h2 className="font-bold text-sm md:text-base mb-3 text-gray-900 dark:text-white">Recent Resolutions</h2>
        {history.length === 0 ? (
          <p className="text-sm text-gray-500">No history yet.</p>
        ) : (
          <div className="space-y-2">
            {history.slice(0, 5).map(t => (
              <div key={t.id} className="flex justify-between items-center p-2 rounded border border-gray-100 dark:border-gray-700 text-xs">
                <span className="font-medium text-gray-900 dark:text-white truncate">{t.title}</span>
                <span className="text-gray-500 whitespace-nowrap">{new Date(t.resolved_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';
import { FileText, Activity } from 'lucide-react';

export default function SystemLogs() {
  const [tickets, setTickets] = useState([]);
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  useEffect(() => {
    const fetch = async () => {
      const res = await axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      setTickets(res.data.slice(0, 50)); // Last 50 events
    };
    fetch();
  }, []);

  return (
    <Layout role="admin">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">System Activity Logs</h1>
        <p className="text-gray-500 dark:text-gray-400">Audit trail of all recent system events and alerts.</p>
      </div>

      <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
        <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
          <Activity size={20} className="text-green-500" />
          <h2 className="font-bold text-gray-900 dark:text-white">Live Event Stream</h2>
          <span className="ml-auto text-xs px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full font-bold">
            {tickets.length} EVENTS
          </span>
        </div>

        <div className="space-y-2 max-h-[600px] overflow-y-auto">
          {tickets.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No logs available.</p>
          ) : (
            tickets.map(t => (
              <div key={t.id} className="flex items-start gap-4 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700 last:border-0">
                <FileText size={16} className="text-blue-500 mt-1 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{t.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {t.region} • {t.status.toUpperCase()} • {new Date(t.created_at).toLocaleString()}
                  </p>
                </div>
                <span className="text-xs text-gray-400 shrink-0">ID: {t.id.slice(0, 8)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}
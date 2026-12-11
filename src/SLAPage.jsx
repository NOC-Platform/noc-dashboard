import { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { useTerminology } from './TerminologyContext'; // ADDED

export default function SLAPage() {
  const { t, tp } = useTerminology(); // USE HOOK
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    axios.get('https://noc-api-es41.onrender.com/api/v1/tickets/', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
      .then(res => setTickets(res.data));
  }, []);

  const breached = tickets.filter(t => t.sla_breached);
  const healthy = tickets.filter(t => !t.sla_breached && t.status !== 'resolved');

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">SLA Monitoring</h1>
        <p className="text-gray-500 dark:text-gray-400">Track service level agreements and breach events.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
            <ShieldCheck size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500">Healthy {tp('tickets')}</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{healthy.length}</p>
          </div>
        </div>
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400">
            <AlertCircle size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500">SLA Breaches</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{breached.length}</p>
          </div>
        </div>
      </div>

      <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Breached {tp('tickets')}</h2>
        {breached.length === 0 ? (
          <p className="text-green-600 dark:text-green-400 font-medium">No SLA breaches detected. Excellent service levels.</p>
        ) : (
          <ul className="space-y-3">
            {breached.map(t => (
              <li key={t.id} className="p-4 rounded border border-red-500/30 bg-red-50 dark:bg-red-900/10 flex justify-between items-center">
                <span className="font-bold text-gray-900 dark:text-white">{t.title}</span>
                <span className="text-red-600 dark:text-red-400 text-sm font-bold">BREACHED</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
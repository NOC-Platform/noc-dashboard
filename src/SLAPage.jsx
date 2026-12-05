import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';

export default function SLAPage() {
  const [tickets, setTickets] = useState([]);
  const isDark = document.documentElement.classList.contains('dark');
  
  useEffect(() => {
    axios.get('https://noc-api-es41.onrender.com/api/v1/tickets/', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
      .then(res => setTickets(res.data));
  }, []);

  return (
    <Layout role="admin">
      <h1 className={`text-3xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>SLA Monitoring</h1>
      <div className={`p-6 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <h2 className="text-xl font-bold mb-4">Breached Tickets</h2>
        {tickets.filter(t => t.sla_breached).length === 0 ? (
          <p className="text-green-500 font-bold">No SLA breaches. All tickets within resolution time.</p>
        ) : (
          <ul className="space-y-3">
            {tickets.filter(t => t.sla_breached).map(t => (
              <li key={t.id} className={`p-4 rounded border border-red-500/50 bg-red-900/10 flex justify-between`}>
                <span className="font-bold">{t.title}</span>
                <span className="text-red-400">BREACHED</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Layout>
  );
}
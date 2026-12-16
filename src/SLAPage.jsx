import { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertCircle, ShieldCheck, Gauge, Flame, Search, CheckCircle2 } from 'lucide-react';
import { useTerminology } from './TerminologyContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const CARD = 'rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-700/70 dark:bg-gray-800';
const FIELD = 'rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200';
const SEVERITY = {
  disaster: 'bg-red-500/10 text-red-600',
  high: 'bg-orange-500/10 text-orange-600',
  average: 'bg-yellow-500/10 text-yellow-600',
  warning: 'bg-blue-500/10 text-blue-600',
};

const isDone = (ticket) => ticket.status === 'resolved' || ticket.status === 'closed';
const formatDate = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');

export default function SLAPage() {
  const { tp } = useTerminology();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [view, setView] = useState('all');
  const [severity, setSeverity] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
        setTickets(res.data || []);
        setUpdatedAt(new Date());
        setFailed(false);
      } catch (err) {
        console.error('Failed to fetch tickets', err);
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="grid animate-pulse gap-4 md:grid-cols-4" aria-label="Loading">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-gray-200 dark:bg-gray-800" />)}
      </div>
    );
  }

  const noun = tp('tickets');
  const breached = tickets.filter((t) => t.sla_breached);
  const openBreached = breached.filter((t) => !isDone(t));
  const healthy = tickets.filter((t) => !t.sla_breached && !isDone(t));
  const compliance = tickets.length ? Math.round(((tickets.length - breached.length) / tickets.length) * 100) : null;

  const q = search.trim().toLowerCase();
  const rows = breached
    .filter((t) =>
      (view === 'all' || (view === 'open') !== isDone(t)) &&
      (severity === 'all' || t.severity === severity) &&
      (!q || `${t.title || ''} ${t.region || ''}`.toLowerCase().includes(q)))
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

  const cards = [
    ['SLA compliance', compliance == null ? '—' : `${compliance}%`, Gauge, 'bg-indigo-500/10 text-indigo-500'],
    [`Healthy open ${noun}`, healthy.length, ShieldCheck, 'bg-emerald-500/10 text-emerald-500'],
    ['SLA breaches', breached.length, AlertCircle, 'bg-red-500/10 text-red-500'],
    ['Breached and still open', openBreached.length, Flame, 'bg-amber-500/10 text-amber-500'],
  ];
  const tabs = [['all', 'All', breached.length], ['open', 'Open', openBreached.length], ['done', 'Resolved', breached.length - openBreached.length]];

  return (
    <div className="space-y-5 pb-8">
      <div>
{/*         <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">SLA Reports</h1>
 */}        <p className="mt-1 flex items-center gap-2 text-gray-500 dark:text-gray-400">
          <span className={`h-2 w-2 rounded-full ${failed ? 'bg-red-500' : 'bg-emerald-500'}`} />
          {failed ? 'Couldn’t refresh. Retrying every 15 seconds.' : `Updated ${updatedAt?.toLocaleTimeString('en-GB')}`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(([label, value, Icon, tint]) => (
          <div key={label} className={`${CARD} p-5`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
              <span className={`rounded-xl p-2 ${tint}`}><Icon size={18} /></span>
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-gray-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className={`${CARD} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Breached {noun}</h2>
          <div className="flex flex-wrap gap-2">
            <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-gray-900">
              {tabs.map(([id, label, count]) => (
                <button key={id} onClick={() => setView(id)} aria-pressed={view === id} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${view === id ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300' : 'text-gray-500'}`}>
                  {label} ({count})
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input aria-label="Search by title or region" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title or region" className={`${FIELD} pl-9`} />
            </div>
            <select aria-label="Severity" value={severity} onChange={(e) => setSeverity(e.target.value)} className={FIELD}>
              <option value="all">All severities</option>
              {Object.keys(SEVERITY).map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
            </select>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 border-t border-gray-100 py-14 text-center text-gray-500 dark:border-gray-700">
            {breached.length === 0 && <CheckCircle2 size={36} className="text-emerald-500" />}
            <p>{breached.length === 0 ? 'No SLA breaches detected.' : 'No breaches match these filters.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-y border-gray-100 bg-gray-50/80 text-xs uppercase text-gray-500 dark:border-gray-700 dark:bg-gray-900/40">
                <tr>{['Title', 'Severity', 'Region', 'Status', 'Created'].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-600 dark:divide-gray-700 dark:text-gray-300">
                {rows.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                    <td className={`border-l-4 px-5 py-4 font-semibold text-gray-900 dark:text-white ${isDone(t) ? 'border-gray-300 dark:border-gray-600' : 'border-red-500'}`}>{t.title}</td>
                    <td className="px-5 py-4">
                      {t.severity ? <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${SEVERITY[t.severity] || 'bg-gray-500/10 text-gray-500'}`}>{t.severity}</span> : '—'}
                    </td>
                    <td className="px-5 py-4">{t.region || '—'}</td>
                    <td className="px-5 py-4 capitalize">{(t.status || '—').replace(/_/g, ' ')}</td>
                    <td className="px-5 py-4 tabular-nums">{formatDate(t.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

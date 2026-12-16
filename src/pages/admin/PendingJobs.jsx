import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { Search, Clock, CheckCircle2, ArrowLeft, AlertTriangle, RotateCcw } from 'lucide-react';
import { useTerminology } from '../../TerminologyContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const REFRESH_MS = 5000;
const SEVERITY_COLORS = { disaster: '#EF4444', high: '#F97316', average: '#F59E0B', warning: '#2563EB' };
const PANEL = 'rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-800';

const authConfig = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  timeout: 30000,
});
const formatTime = (iso) => (iso ? new Date(iso).toLocaleString() : 'N/A');
const colorOf = (ticket) => SEVERITY_COLORS[ticket.severity?.toLowerCase()] || '#94A3B8';

export default function PendingJobs() {
  const { t, tp } = useTerminology();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [releasing, setReleasing] = useState(null);
  const [error, setError] = useState(null);
  const latestRequest = useRef(0);

  const fetchData = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const res = await axios.get(`${API_URL}/analytics/pending-tickets`, authConfig());
      if (request !== latestRequest.current) return;
      setTickets(res.data || []);
      setOffline(false);
    } catch (err) {
      console.error(err);
      if (request === latestRequest.current) setOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let timer;
    const poll = async () => {
      await fetchData();
      if (active) timer = setTimeout(poll, REFRESH_MS);
    };
    poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fetchData]);

  const handleRelease = async (ticketId) => {
    setReleasing(ticketId);
    setError(null);
    try {
      await axios.post(`${API_URL}/tickets/${ticketId}/transition`, { status: 'assigned' }, authConfig());
      await fetchData();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError({ id: ticketId, message: typeof detail === 'string' ? detail : 'Release failed. Try again.' });
    } finally {
      setReleasing(null);
      setConfirmingId(null);
    }
  };

  if (loading) return <p className="p-8 text-center text-sm text-slate-500">Loading…</p>;

  const search = query.trim().toLowerCase();
  const rows = tickets.filter((x) =>
    `${x.title} ${x.region} ${x.assigned_technician} ${x.latest_reason}`.toLowerCase().includes(search)
  );
  // On desktop the first row is shown when nothing is picked
  const picked = rows.find((x) => x.id === selectedId);
  const current = picked || rows[0];
  const breached = tickets.filter((x) => x.sla_breached).length;
  const noun = t('tickets', 'ticket').toLowerCase() + (tickets.length === 1 ? '' : 's');

  return (
    <div className="flex h-[calc(100dvh-130px)] min-h-[24rem] flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          <strong className="tabular-nums text-slate-900 dark:text-white">{tickets.length}</strong> pending {noun}
          {breached > 0 && <span className="ml-2 font-medium text-red-500">{breached} SLA breached</span>}
          {offline && <span role="status" className="ml-2 font-medium text-amber-600">Connection lost, retrying</span>}
        </p>
        <label className="relative ml-auto">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search pending ${tp('jobs').toLowerCase()}`}
            aria-label={`Search pending ${tp('jobs').toLowerCase()}`}
            className="w-64 rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </label>
      </div>

      {!current ? (
        <div className={`${PANEL} flex flex-1 flex-col items-center justify-center gap-2 text-slate-500`}>
          {!offline && <CheckCircle2 size={32} className="text-emerald-500" />}
          <p className="text-sm">
            {tickets.length ? 'Nothing matches your search.' : offline ? 'Can’t reach the server.' : `No pending ${noun}.`}
          </p>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-5">
          <ul className={`${PANEL} min-h-0 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-700/50 lg:col-span-2 ${picked ? 'hidden lg:block' : ''}`}>
            {rows.map((x) => (
              <li key={x.id}>
                <button
                  onClick={() => { setSelectedId(x.id); setConfirmingId(null); }}
                  aria-current={current.id === x.id}
                  className={`flex w-full gap-3 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
                    current.id === x.id ? 'bg-blue-50 dark:bg-blue-500/10' : 'hover:bg-slate-50 dark:hover:bg-slate-700/40'
                  }`}
                >
                  <span className="w-1 shrink-0 rounded-full" style={{ backgroundColor: colorOf(x) }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{x.title}</span>
                    <span className="block truncate text-xs text-slate-500">{x.latest_reason || 'No reason given'}</span>
                    <span className="block truncate text-xs text-slate-500">{x.severity} · {x.region}</span>
                  </span>
                  {x.sla_breached && <AlertTriangle size={14} className="shrink-0 text-red-500" aria-label="SLA breached" />}
                </button>
              </li>
            ))}
          </ul>

          <section className={`${PANEL} min-h-0 flex-col overflow-y-auto p-5 lg:col-span-3 lg:flex ${picked ? 'flex' : 'hidden'}`}>
            <button onClick={() => setSelectedId(null)} className="mb-3 flex items-center gap-1 text-sm text-blue-600 lg:hidden">
              <ArrowLeft size={14} /> Back to list
            </button>

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{current.title}</h2>
                <p className="text-sm text-slate-500">{current.description}</p>
              </div>
              {confirmingId === current.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Return to dispatch queue?</span>
                  <button onClick={() => setConfirmingId(null)} disabled={releasing !== null} className="rounded-lg px-3 py-2 text-sm text-slate-500 disabled:opacity-50">Cancel</button>
                  <button onClick={() => handleRelease(current.id)} disabled={releasing !== null} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                    {releasing === current.id ? 'Releasing…' : 'Confirm'}
                  </button>
                </div>
              ) : (
                <button onClick={() => setConfirmingId(current.id)} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                  <RotateCcw size={14} /> Release {t('jobs', 'job').toLowerCase()}
                </button>
              )}
            </div>

            {error?.id === current.id && <p role="alert" className="mt-3 text-sm text-red-500">{error.message}</p>}

            <div className="mt-4 rounded-lg border-l-4 border-amber-500 bg-amber-50 p-4 dark:bg-amber-500/10">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">Why it’s pending</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">{current.latest_reason || 'No reason given'}</p>
              <p className="mt-2 flex items-center gap-1 text-xs text-slate-500"><Clock size={11} /> {formatTime(current.reason_at)}</p>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              {[
                ['Severity', current.severity],
                ['Region', current.region],
                ['Assigned to', current.assigned_technician || 'Unassigned'],
                ['Created', formatTime(current.created_at)],
                ['SLA deadline', formatTime(current.sla_deadline)],
                ['SLA status', current.sla_breached ? 'Breached' : 'Not breached'],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className={`font-medium ${value === 'Breached' ? 'text-red-500' : 'text-slate-900 dark:text-white'}`}>{value || 'N/A'}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}

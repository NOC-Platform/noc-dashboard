import { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import { Inbox, Hourglass, CheckCircle2, Timer, LifeBuoy, Plus, Search, X, AlertCircle, Loader2 } from 'lucide-react';
import TicketModal from './super-admin/TicketModal';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_MS = 5000;

const CARD = 'rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-700/70 dark:bg-gray-800';
const FIELD = 'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200';

const SUBJECT_OPTIONS = [
  'Zabbix Integration Issue', 'Login or Authentication Issue', 'Billing or Subscription Inquiry',
  'Missing or Incorrect Data', 'Dashboard or UI Bug', 'API Key or Webhook Problem',
  'Performance or Latency Issue', 'Feature Request', 'Custom',
];
const PRIORITIES = [['low', 'Low'], ['normal', 'Normal'], ['high', 'High'], ['urgent', 'Urgent']];
const PRIORITY_PILL = {
  urgent: 'bg-red-500/10 text-red-600',
  high: 'bg-orange-500/10 text-orange-600',
  normal: 'bg-blue-500/10 text-blue-600',
  low: 'bg-gray-500/10 text-gray-500',
};
const STATUS = {
  open: { label: 'Open', pill: 'bg-blue-500/10 text-blue-600', border: 'border-blue-500' },
  pending: { label: 'Pending', pill: 'bg-amber-500/10 text-amber-600', border: 'border-amber-500' },
  resolved: { label: 'Resolved', pill: 'bg-emerald-500/10 text-emerald-600', border: 'border-gray-300 dark:border-gray-600' },
};

// Tenants see "closed" as resolved
const statusOf = (ticket) => (ticket.status === 'closed' ? 'resolved' : ticket.status);

const span = (ms) => {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const minutes = Math.floor(ms / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
};
const between = (start, end) => (start ? span((end ? new Date(end) : new Date()) - new Date(start)) : '—');
const formatDate = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');

export default function TenantSupport() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState('all');
  const [search, setSearch] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [customSubject, setCustomSubject] = useState('');
  const [desc, setDesc] = useState('');
  const [priority, setPriority] = useState('normal');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

  const fetchTickets = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/tenants/support/tickets`, auth());
      setTickets(res.data || []);
      setUpdatedAt(new Date());
      setFailed(false);
      // Functional update keeps the open ticket fresh, even from the polling interval
      setSelected((cur) => (cur ? (res.data || []).find((tk) => tk.id === cur.id) ?? cur : cur));
    } catch (err) {
      console.error('Failed to fetch tickets', err);
      setFailed(true);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets(false);
    const interval = setInterval(() => fetchTickets(true), POLL_MS);
    return () => clearInterval(interval);
  }, [fetchTickets]);

  const closeCreate = useCallback(() => {
    setShowCreate(false);
    setFormError('');
  }, []);

  useEffect(() => {
    if (!showCreate) return undefined;
    const onKey = (e) => e.key === 'Escape' && !submitting && closeCreate();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showCreate, submitting, closeCreate]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const finalSubject = subject === 'Custom' ? customSubject.trim() : subject;
    if (!finalSubject) return setFormError('Add a subject so we know what this is about.');
    setSubmitting(true);
    setFormError('');
    try {
      await axios.post(`${API_URL}/tenants/support/tickets`, { subject: finalSubject, description: desc, priority }, auth());
      setShowCreate(false);
      setSubject(SUBJECT_OPTIONS[0]);
      setCustomSubject('');
      setDesc('');
      setPriority('normal');
      fetchTickets(false);
    } catch (err) {
      setFormError(err.response?.data?.detail || err.message || 'Something went wrong. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const counts = useMemo(() => {
    const c = { all: tickets.length, open: 0, pending: 0, resolved: 0 };
    tickets.forEach((tk) => { if (c[statusOf(tk)] !== undefined) c[statusOf(tk)] += 1; });
    return c;
  }, [tickets]);

  const avgResolve = useMemo(() => {
    const done = tickets.filter((tk) => statusOf(tk) === 'resolved' && tk.resolved_at && tk.created_at);
    return done.length ? span(done.reduce((sum, tk) => sum + (new Date(tk.resolved_at) - new Date(tk.created_at)), 0) / done.length) : '—';
  }, [tickets]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets
      .filter((tk) => (view === 'all' || statusOf(tk) === view) && (!q || `${tk.subject || ''} ${tk.description || ''}`.toLowerCase().includes(q)))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  }, [tickets, view, search]);

  if (loading) {
    return (
      <div className="space-y-4" aria-label="Loading">
        <div className="grid animate-pulse gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-gray-200 dark:bg-gray-800" />)}
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800" />
      </div>
    );
  }

  const cards = [
    ['Open', counts.open, Inbox, 'bg-blue-500/10 text-blue-500'],
    ['Pending', counts.pending, Hourglass, 'bg-amber-500/10 text-amber-500'],
    ['Resolved', counts.resolved, CheckCircle2, 'bg-emerald-500/10 text-emerald-500'],
    ['Average time to resolve', avgResolve, Timer, 'bg-indigo-500/10 text-indigo-500'],
  ];
  const tabs = [['all', 'All'], ['open', 'Open'], ['pending', 'Pending'], ['resolved', 'Resolved']];

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
          <span className={`h-2 w-2 rounded-full ${failed ? 'bg-red-500' : 'bg-emerald-500'}`} />
          {failed ? `Couldn’t refresh. Retrying every ${POLL_MS / 1000} seconds.` : `Updated ${updatedAt?.toLocaleTimeString('en-GB')}`}
        </p>
        <button onClick={() => setShowCreate(true)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900">
          <Plus size={16} /> New ticket
        </button>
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
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Your tickets</h2>
          <div className="flex flex-wrap gap-2">
            <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-gray-900">
              {tabs.map(([id, label]) => (
                <button key={id} onClick={() => setView(id)} aria-pressed={view === id} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${view === id ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300' : 'text-gray-500'}`}>
                  {label} ({counts[id]})
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input aria-label="Search tickets" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tickets" className={`${FIELD} !w-60 pl-9`} />
            </div>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-3 border-t border-gray-100 py-14 text-center text-gray-500 dark:border-gray-700">
            <LifeBuoy size={36} className="text-gray-300 dark:text-gray-600" />
            <p>{tickets.length === 0 ? 'You have no support tickets yet.' : 'No tickets match these filters.'}</p>
            {tickets.length === 0 && (
              <button onClick={() => setShowCreate(true)} className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700/40">
                Create your first ticket
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-y border-gray-100 bg-gray-50/80 text-xs uppercase text-gray-500 dark:border-gray-700 dark:bg-gray-900/40">
                <tr>{['Subject', 'Priority', 'Status', 'Timeline', 'Time'].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-600 dark:divide-gray-700 dark:text-gray-300">
                {rows.map((tk) => {
                  const status = statusOf(tk);
                  const meta = STATUS[status] || STATUS.open;
                  const done = status === 'resolved';
                  return (
                    <tr
                      key={tk.id}
                      tabIndex={0}
                      onClick={() => setSelected(tk)}
                      onKeyDown={(e) => e.key === 'Enter' && setSelected(tk)}
                      className="cursor-pointer hover:bg-gray-50 focus:outline-none focus-visible:bg-indigo-500/5 dark:hover:bg-gray-700/40"
                    >
                      <td className={`border-l-4 px-5 py-4 font-semibold text-gray-900 dark:text-white ${meta.border}`}>{tk.subject}</td>
                      <td className="px-5 py-4">
                        {tk.priority ? <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${PRIORITY_PILL[tk.priority] || PRIORITY_PILL.low}`}>{tk.priority}</span> : '—'}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${meta.pill}`}>{meta.label}</span>
                      </td>
                      <td className="space-y-0.5 px-5 py-4 text-xs tabular-nums">
                        <p>Created {formatDate(tk.created_at)}</p>
                        {tk.pended_at && <p className="font-medium text-amber-600">Pended {formatDate(tk.pended_at)}</p>}
                        {tk.resolved_at && <p className="font-medium text-emerald-600">Resolved {formatDate(tk.resolved_at)}</p>}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <p className="font-semibold tabular-nums text-gray-900 dark:text-white">{between(tk.created_at, done ? tk.resolved_at : null)}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {done ? 'to resolve' : 'open so far'}
                          {status === 'pending' && tk.pended_at && <span className="text-amber-600"> · pending {between(tk.pended_at, null)}</span>}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && !submitting && closeCreate()}>
          <div role="dialog" aria-modal="true" aria-labelledby="new-ticket-title" className={`${CARD} w-full max-w-lg overflow-hidden shadow-2xl`}>
            <div className="flex items-start justify-between border-b border-gray-100 p-5 dark:border-gray-700">
              <div>
                <h2 id="new-ticket-title" className="text-xl font-bold text-gray-900 dark:text-white">New support ticket</h2>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">The more detail you share, the faster we can help.</p>
              </div>
              <button onClick={closeCreate} disabled={submitting} aria-label="Close" className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 p-5">
              <div>
                <label htmlFor="ticket-subject" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">What do you need help with?</label>
                <select id="ticket-subject" value={subject} onChange={(e) => setSubject(e.target.value)} className={FIELD}>
                  {SUBJECT_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt === 'Custom' ? 'Something else' : opt}</option>)}
                </select>
              </div>

              {subject === 'Custom' && (
                <div>
                  <label htmlFor="ticket-custom" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">Subject</label>
                  <input id="ticket-custom" required autoFocus value={customSubject} onChange={(e) => setCustomSubject(e.target.value)} placeholder="Summarize the issue in a few words" className={FIELD} />
                </div>
              )}

              <div>
                <p className="mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-200">Priority</p>
                <div className="grid grid-cols-4 gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-900">
                  {PRIORITIES.map(([id, label]) => (
                    <button key={id} type="button" onClick={() => setPriority(id)} aria-pressed={priority === id} className={`rounded-lg px-2 py-1.5 text-sm font-medium ${priority === id ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300' : 'text-gray-500'}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="ticket-desc" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">Description</label>
                <textarea id="ticket-desc" required rows={5} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What happened, what you expected, and any error messages you saw." className={`${FIELD} resize-none`} />
              </div>

              {formError && (
                <p role="alert" className="flex items-start gap-2 text-sm text-red-500">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" /> {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-1">
                <button type="button" onClick={closeCreate} disabled={submitting} className="rounded-xl px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">Cancel</button>
                <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-gray-800">
                  {submitting && <Loader2 size={16} className="animate-spin" />}
                  {submitting ? 'Submitting…' : 'Submit ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TicketModal ticket={selected} isOpen={!!selected} onClose={() => setSelected(null)} onRefresh={() => fetchTickets(true)} isTenant={true} />
    </div>
  );
}

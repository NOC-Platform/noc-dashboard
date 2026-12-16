import { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import { LifeBuoy, Plus, Search, X, AlertCircle, Loader2, ChevronRight } from 'lucide-react';
import { useTheme } from '../ThemeContext';
import TicketModal from './super-admin/TicketModal';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_INTERVAL_MS = 5000;

const SUBJECT_OPTIONS = [
  'Zabbix Integration Issue',
  'Login or Authentication Issue',
  'Billing or Subscription Inquiry',
  'Missing or Incorrect Data',
  'Dashboard or UI Bug',
  'API Key or Webhook Problem',
  'Performance or Latency Issue',
  'Feature Request',
  'Custom',
];

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

const STATUS_META = {
  open: { label: 'Open', dot: 'bg-sky-500', pill: 'bg-sky-50 text-sky-700 ring-sky-600/20', pillDark: 'bg-sky-500/10 text-sky-300 ring-sky-400/20' },
  pending: { label: 'Pending', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 ring-amber-600/20', pillDark: 'bg-amber-500/10 text-amber-300 ring-amber-400/20' },
  resolved: { label: 'Resolved', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', pillDark: 'bg-emerald-500/10 text-emerald-300 ring-emerald-400/20' },
};

/* ---------- helpers ---------- */

// "closed" is shown to the tenant as resolved
const normalizeStatus = (status) => (status === 'closed' ? 'resolved' : status);

const formatSpan = (ms) => {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const minutes = Math.floor(ms / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
};

const spanBetween = (start, end) => {
  if (!start) return '—';
  return formatSpan((end ? new Date(end) : new Date()) - new Date(start));
};

const formatStamp = (value) =>
  new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

/* ---------- component ---------- */

export default function TenantSupport() {
  const { isDark } = useTheme();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(SUBJECT_OPTIONS[0]);
  const [customSubject, setCustomSubject] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState('normal');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const token = localStorage.getItem('token');

  /* Theme tokens: one place that decides every colour on the page */
  const ui = isDark
    ? {
        text: 'text-white',
        muted: 'text-slate-400',
        faint: 'text-slate-500',
        surface: 'bg-slate-900 border-slate-800',
        surfaceAlt: 'bg-slate-950 border-slate-800',
        divider: 'divide-slate-800 border-slate-800',
        hover: 'hover:bg-slate-800/60',
        input:
          'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500 focus:border-indigo-400 focus:ring-indigo-400/20',
        ghostBtn: 'text-slate-300 hover:bg-slate-800',
        tab: 'text-slate-400 hover:text-white',
        tabActive: 'bg-slate-700 text-white shadow-sm',
        tabTrack: 'bg-slate-950',
        chip: 'bg-slate-800 text-slate-300',
        iconWrap: 'bg-slate-800 text-indigo-300',
        skeleton: 'bg-slate-800',
      }
    : {
        text: 'text-slate-900',
        muted: 'text-slate-500',
        faint: 'text-slate-400',
        surface: 'bg-white border-slate-200',
        surfaceAlt: 'bg-slate-50 border-slate-200',
        divider: 'divide-slate-100 border-slate-200',
        hover: 'hover:bg-slate-50',
        input:
          'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-indigo-500/20',
        ghostBtn: 'text-slate-600 hover:bg-slate-100',
        tab: 'text-slate-500 hover:text-slate-900',
        tabActive: 'bg-white text-slate-900 shadow-sm',
        tabTrack: 'bg-slate-100',
        chip: 'bg-slate-100 text-slate-600',
        iconWrap: 'bg-indigo-50 text-indigo-600',
        skeleton: 'bg-slate-200',
      };

  const inputClass = `w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors focus:ring-2 ${ui.input}`;

  /* ---------- data ---------- */

  const fetchTickets = useCallback(
    async (isSilent = false) => {
      if (!isSilent) setLoading(true);
      try {
        const res = await axios.get(`${API_URL}/tenants/support/tickets`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTickets(res.data);
        setFetchError('');
        // Functional update so the open ticket stays fresh even from the polling interval
        setSelectedTicket((current) =>
          current ? res.data.find((tk) => tk.id === current.id) ?? current : current
        );
      } catch (err) {
        console.error(err);
        setFetchError('We couldn’t refresh your tickets. Retrying automatically.');
      } finally {
        if (!isSilent) setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    fetchTickets(false);
    const interval = setInterval(() => fetchTickets(true), POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchTickets]);

  // Close the create dialog with Escape
  useEffect(() => {
    if (!showCreate) return;
    const onKey = (e) => e.key === 'Escape' && !submitting && closeCreate();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCreate, submitting]);

  const closeCreate = () => {
    setShowCreate(false);
    setFormError('');
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    const finalSubject = selectedSubject === 'Custom' ? customSubject.trim() : selectedSubject;
    if (!finalSubject) {
      setFormError('Add a subject so we know what this is about.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      await axios.post(
        `${API_URL}/tenants/support/tickets`,
        { subject: finalSubject, description: newDesc, priority: newPriority },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShowCreate(false);
      setSelectedSubject(SUBJECT_OPTIONS[0]);
      setCustomSubject('');
      setNewDesc('');
      setNewPriority('normal');
      fetchTickets(false);
    } catch (err) {
      setFormError(err.response?.data?.detail || err.message || 'Something went wrong. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------- derived ---------- */

  const sortedTickets = useMemo(
    () => [...tickets].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [tickets]
  );

  const counts = useMemo(() => {
    const c = { all: tickets.length, open: 0, pending: 0, resolved: 0 };
    tickets.forEach((tk) => {
      const s = normalizeStatus(tk.status);
      if (c[s] !== undefined) c[s] += 1;
    });
    return c;
  }, [tickets]);

  const avgResolution = useMemo(() => {
    const done = tickets.filter((tk) => normalizeStatus(tk.status) === 'resolved' && tk.resolved_at && tk.created_at);
    if (!done.length) return '—';
    const total = done.reduce((sum, tk) => sum + (new Date(tk.resolved_at) - new Date(tk.created_at)), 0);
    return formatSpan(total / done.length);
  }, [tickets]);

  const visibleTickets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sortedTickets.filter((tk) => {
      const matchesStatus = statusFilter === 'all' || normalizeStatus(tk.status) === statusFilter;
      const matchesSearch = !q || tk.subject?.toLowerCase().includes(q) || tk.description?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [sortedTickets, statusFilter, searchTerm]);

  const tabs = [
    { value: 'all', label: 'All' },
    { value: 'open', label: 'Open' },
    { value: 'pending', label: 'Pending' },
    { value: 'resolved', label: 'Resolved' },
  ];

  /* ---------- render ---------- */

  return (
    <div className={`mx-auto max-w-6xl space-y-5 p-4 md:p-6 ${ui.text}`}>
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Support</h1>
          <p className={`mt-1 text-sm ${ui.muted}`}>Open a ticket and our team will get back to you.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
        >
          <Plus size={16} />
          New ticket
        </button>
      </header>

      {fetchError && (
        <div
          role="alert"
          className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm ${
            isDark ? 'border-amber-500/30 bg-amber-500/10 text-amber-300' : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          <AlertCircle size={16} className="shrink-0" />
          {fetchError}
        </div>
      )}

      {/* Summary strip */}
      <dl className={`grid grid-cols-2 overflow-hidden rounded-xl border shadow-sm md:grid-cols-4 md:divide-x ${ui.surface} ${isDark ? 'md:divide-slate-800' : 'md:divide-slate-200'}`}>
        <Summary ui={ui} label="Open" value={counts.open} dot={STATUS_META.open.dot} />
        <Summary ui={ui} label="Pending" value={counts.pending} dot={STATUS_META.pending.dot} />
        <Summary ui={ui} label="Resolved" value={counts.resolved} dot={STATUS_META.resolved.dot} />
        <Summary ui={ui} label="Average time to resolve" value={avgResolution} />
      </dl>

      {/* Tickets */}
      <section className={`overflow-hidden rounded-xl border shadow-sm ${ui.surface}`}>
        {/* Toolbar */}
        <div className={`flex flex-col gap-3 border-b p-3 md:flex-row md:items-center md:justify-between ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div role="tablist" aria-label="Filter by status" className={`inline-flex self-start rounded-lg p-0.5 ${ui.tabTrack}`}>
            {tabs.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.value)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active ? ui.tabActive : ui.tab
                  }`}
                >
                  {tab.label}
                  <span className={`text-xs tabular-nums ${active ? ui.muted : ui.faint}`}>{counts[tab.value]}</span>
                </button>
              );
            })}
          </div>

          <div className="relative md:w-72">
            <Search className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${ui.faint}`} size={16} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search your tickets"
              aria-label="Search tickets"
              className={`${inputClass} pl-9 pr-8`}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className={`absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 ${ui.faint} hover:text-indigo-500`}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Column headings */}
        <div className={`hidden grid-cols-12 gap-4 border-b px-6 py-2.5 text-xs font-medium md:grid ${ui.surfaceAlt} ${ui.muted}`}>
          <div className="col-span-5">Ticket</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-3">Timeline</div>
          <div className="col-span-2">Time</div>
        </div>

        <div className="max-h-[620px] overflow-y-auto">
          {loading ? (
            <div className="space-y-px" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 px-6 py-5">
                  <div className={`h-9 w-9 animate-pulse rounded-full ${ui.skeleton}`} />
                  <div className="flex-1 space-y-2">
                    <div className={`h-3.5 w-1/3 animate-pulse rounded ${ui.skeleton}`} />
                    <div className={`h-3 w-1/2 animate-pulse rounded ${ui.skeleton}`} />
                  </div>
                </div>
              ))}
              <span className="sr-only">Loading tickets…</span>
            </div>
          ) : visibleTickets.length === 0 ? (
            <EmptyState
              ui={ui}
              isDark={isDark}
              hasTickets={tickets.length > 0}
              onCreate={() => setShowCreate(true)}
              onReset={() => {
                setStatusFilter('all');
                setSearchTerm('');
              }}
            />
          ) : (
            <ul className={`divide-y ${ui.divider.split(' ')[0]}`}>
              {visibleTickets.map((ticket) => {
                const status = normalizeStatus(ticket.status);
                const meta = STATUS_META[status] || STATUS_META.open;
                const isResolved = status === 'resolved';
                const isPending = status === 'pending';

                return (
                  <li key={ticket.id}>
                    <button
                      onClick={() => setSelectedTicket(ticket)}
                      className={`group grid w-full grid-cols-1 gap-3 px-6 py-4 text-left transition-colors focus:outline-none focus-visible:bg-indigo-500/5 md:grid-cols-12 md:items-center md:gap-4 ${ui.hover}`}
                    >
                      {/* Ticket */}
                      <div className="flex min-w-0 items-center gap-3 md:col-span-5">
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${ui.iconWrap}`}>
                          <LifeBuoy size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{ticket.subject}</p>
                          <p className={`mt-0.5 flex items-center gap-2 text-xs ${ui.muted}`}>
                            {ticket.priority && <PriorityTag priority={ticket.priority} isDark={isDark} />}
                            <span className="truncate">Opened {formatStamp(ticket.created_at)}</span>
                          </p>
                        </div>
                      </div>

                      {/* Status */}
                      <div className="md:col-span-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                            isDark ? meta.pillDark : meta.pill
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                          {meta.label}
                        </span>
                      </div>

                      {/* Timeline */}
                      <ol className={`space-y-1 text-xs md:col-span-3 ${ui.muted}`}>
                        <TimelineStep dot={STATUS_META.open.dot} label="Created" value={formatStamp(ticket.created_at)} />
                        {ticket.pended_at && (
                          <TimelineStep dot={STATUS_META.pending.dot} label="Pended" value={formatStamp(ticket.pended_at)} />
                        )}
                        {ticket.resolved_at && (
                          <TimelineStep dot={STATUS_META.resolved.dot} label="Resolved" value={formatStamp(ticket.resolved_at)} />
                        )}
                      </ol>

                      {/* Duration */}
                      <div className="flex items-center justify-between md:col-span-2">
                        <div className="text-xs">
                          <p className="text-sm font-semibold tabular-nums">
                            {spanBetween(ticket.created_at, isResolved ? ticket.resolved_at : null)}
                          </p>
                          <p className={ui.muted}>
                            {isResolved ? 'to resolve' : 'open so far'}
                            {isPending && ticket.pended_at && (
                              <span className="text-amber-500"> · pending {spanBetween(ticket.pended_at, null)}</span>
                            )}
                          </p>
                        </div>
                        <ChevronRight
                          size={16}
                          className={`hidden shrink-0 transition-transform group-hover:translate-x-0.5 md:block ${ui.faint}`}
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Create dialog */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(e) => e.target === e.currentTarget && !submitting && closeCreate()}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-ticket-title"
            className={`w-full max-w-lg overflow-hidden rounded-xl border shadow-2xl ${ui.surface} ${ui.text}`}
          >
            <div className={`flex items-start justify-between border-b p-5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div>
                <h2 id="new-ticket-title" className="text-lg font-semibold">New support ticket</h2>
                <p className={`mt-0.5 text-sm ${ui.muted}`}>The more detail you share, the faster we can help.</p>
              </div>
              <button
                onClick={closeCreate}
                disabled={submitting}
                aria-label="Close"
                className={`rounded-lg p-1.5 transition-colors ${ui.ghostBtn}`}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-4 p-5">
              <div>
                <label htmlFor="ticket-subject" className="mb-1.5 block text-sm font-medium">What do you need help with?</label>
                <select
                  id="ticket-subject"
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className={inputClass}
                >
                  {SUBJECT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt === 'Custom' ? 'Something else' : opt}</option>
                  ))}
                </select>
              </div>

              {selectedSubject === 'Custom' && (
                <div>
                  <label htmlFor="ticket-custom" className="mb-1.5 block text-sm font-medium">Subject</label>
                  <input
                    id="ticket-custom"
                    type="text"
                    required
                    autoFocus
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    placeholder="Summarize the issue in a few words"
                    className={inputClass}
                  />
                </div>
              )}

              <fieldset>
                <legend className="mb-1.5 text-sm font-medium">Priority</legend>
                <div className={`grid grid-cols-4 gap-1 rounded-lg p-0.5 ${ui.tabTrack}`}>
                  {PRIORITIES.map((p) => {
                    const active = newPriority === p.value;
                    return (
                      <button
                        key={p.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setNewPriority(p.value)}
                        className={`rounded-md px-2 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          active ? ui.tabActive : ui.tab
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label htmlFor="ticket-desc" className="mb-1.5 block text-sm font-medium">Description</label>
                <textarea
                  id="ticket-desc"
                  required
                  rows={5}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="What happened, what you expected, and any error messages you saw."
                  className={`${inputClass} resize-none`}
                />
              </div>

              {formError && (
                <p role="alert" className="flex items-start gap-2 text-sm text-rose-500">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={closeCreate}
                  disabled={submitting}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${ui.ghostBtn}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 size={16} className="animate-spin" />}
                  {submitting ? 'Submitting…' : 'Submit ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TicketModal
        ticket={selectedTicket}
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        onRefresh={() => fetchTickets(true)}
        isTenant={true}
      />
    </div>
  );
}

/* ---------- small pieces ---------- */

function Summary({ ui, label, value, dot }) {
  return (
    <div className="px-5 py-4">
      <dt className={`flex items-center gap-2 text-xs font-medium ${ui.muted}`}>
        {dot && <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />}
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function TimelineStep({ dot, label, value }) {
  return (
    <li className="flex items-center gap-2">
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
      <span className="w-14 shrink-0">{label}</span>
      <span className="tabular-nums">{value}</span>
    </li>
  );
}

function PriorityTag({ priority, isDark }) {
  const styles = {
    urgent: isDark ? 'text-rose-300' : 'text-rose-600',
    high: isDark ? 'text-orange-300' : 'text-orange-600',
  };
  // Low and normal stay quiet; only priorities that need attention get colour
  const cls = styles[priority] || (isDark ? 'text-slate-400' : 'text-slate-500');
  return <span className={`shrink-0 font-medium capitalize ${cls}`}>{priority}</span>;
}

function EmptyState({ ui, isDark, hasTickets, onCreate, onReset }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-full ${ui.iconWrap}`}>
        <LifeBuoy size={20} />
      </div>
      <p className="font-medium">{hasTickets ? 'No tickets match your filters' : 'No support tickets yet'}</p>
      <p className={`mt-1 max-w-xs text-sm ${ui.muted}`}>
        {hasTickets
          ? 'Try a different status or clear your search.'
          : 'When something isn’t working, open a ticket and we’ll take a look.'}
      </p>
      <button
        onClick={hasTickets ? onReset : onCreate}
        className={`mt-5 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
          isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
        }`}
      >
        {hasTickets ? 'Clear filters' : 'Create your first ticket'}
      </button>
    </div>
  );
}

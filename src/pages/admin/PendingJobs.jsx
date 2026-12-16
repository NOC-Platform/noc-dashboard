import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Clock,
  ChevronRight,
  Search,
  MapPin,
  User,
  CalendarPlus,
  Timer,
  MessageSquareText,
  RefreshCw,
  Inbox,
  TriangleAlert,
  Undo2,
} from 'lucide-react';
import { useTerminology } from '../../TerminologyContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const REFRESH_MS = 5000;

// Severity -> accent bar + badge styling
const SEVERITY_STYLES = {
  critical: {
    bar: 'bg-red-500',
    badge:
      'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-400/20',
  },
  high: {
    bar: 'bg-orange-500',
    badge:
      'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-400 dark:ring-orange-400/20',
  },
  medium: {
    bar: 'bg-amber-400',
    badge:
      'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-400/20',
  },
  low: {
    bar: 'bg-sky-400',
    badge:
      'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-400 dark:ring-sky-400/20',
  },
};
const DEFAULT_SEVERITY = {
  bar: 'bg-gray-300 dark:bg-gray-600',
  badge:
    'bg-gray-50 text-gray-600 ring-gray-500/20 dark:bg-gray-500/10 dark:text-gray-400 dark:ring-gray-400/20',
};
const getSeverity = (s) => SEVERITY_STYLES[String(s || '').toLowerCase()] || DEFAULT_SEVERITY;

const formatTime = (iso) => {
  if (!iso) return 'N/A';
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// "Overdue by 3h" / "Due in 2d"
const slaText = (iso) => {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(diff)) return null;
  const mins = Math.floor(Math.abs(diff) / 60000);
  const span =
    mins < 60 ? `${mins}m` : mins < 1440 ? `${Math.floor(mins / 60)}h` : `${Math.floor(mins / 1440)}d`;
  return diff < 0 ? `Overdue by ${span}` : `Due in ${span}`;
};

function LoadingSkeleton() {
  return (
    <div className="divide-y divide-gray-100 dark:divide-gray-700/60" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4 animate-pulse">
          <div className="h-10 w-1 rounded-full bg-gray-200 dark:bg-gray-700" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-1/3 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-3 w-2/3 rounded bg-gray-100 dark:bg-gray-700/60" />
          </div>
          <div className="h-5 w-16 rounded-full bg-gray-100 dark:bg-gray-700/60" />
        </div>
      ))}
    </div>
  );
}

function DetailItem({ icon: Icon, label, children, tone = '' }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon size={15} className="mt-0.5 shrink-0 text-gray-400 dark:text-gray-500" />
      <div className="min-w-0">
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        <p className={`text-sm font-medium ${tone || 'text-gray-900 dark:text-gray-100'}`}>
          {children}
        </p>
      </div>
    </div>
  );
}

export default function PendingJobs() {
  const { t } = useTerminology();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [releasing, setReleasing] = useState(null);
  const [releaseError, setReleaseError] = useState({});
  const [query, setQuery] = useState('');

  const token = localStorage.getItem('token');

  const inFlight = useRef(false);
  const dataVersion = useRef(0);

  const fetchData = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    const version = dataVersion.current;
    try {
      const res = await axios.get(`${API_URL}/analytics/pending-tickets`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 30000,
      });
      // Ignore a response requested before a job was released
      if (version !== dataVersion.current) return;
      setTickets(Array.isArray(res.data) ? res.data : []);
      setError('');
      setLastUpdated(new Date());
    } catch (err) {
      console.error(err);
      setError('Could not refresh pending jobs. Retrying automatically.');
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') fetchData();
    }, REFRESH_MS); // Auto-refresh
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleRelease = async (ticketId) => {
    setReleasing(ticketId);
    setReleaseError((prev) => ({ ...prev, [ticketId]: '' }));
    try {
      await axios.post(
        `${API_URL}/tickets/${ticketId}/transition`,
        { status: 'assigned' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setConfirmingId(null);
      dataVersion.current += 1;
      setTickets((prev) => prev.filter((ticket) => ticket.id !== ticketId));
      fetchData();
    } catch (err) {
      setReleaseError((prev) => ({
        ...prev,
        [ticketId]: err.response?.data?.detail || 'Release failed. Please try again.',
      }));
    } finally {
      setReleasing(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter((ticket) =>
      [ticket.title, ticket.description, ticket.region, ticket.assigned_technician, ticket.severity]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [tickets, query]);

  const breachedCount = tickets.filter((ticket) => ticket.sla_breached).length;
  const ticketWord = t('tickets', 'ticket').toLowerCase();

  return (
    <div className="flex h-[calc(100vh-130px)] min-h-[28rem] flex-col">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        {/* Top bar: counts, live status, search */}
        <div className="flex shrink-0 flex-col gap-3 border-b border-gray-200 p-4 dark:border-gray-700">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-700/60 dark:text-gray-200">
                <Inbox size={13} />
                {tickets.length} pending {ticketWord}
                {tickets.length === 1 ? '' : 's'}
              </span>
              {breachedCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 dark:bg-red-500/10 dark:text-red-400">
                  <TriangleAlert size={13} />
                  {breachedCount} past SLA
                </span>
              )}
            </div>
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <span className="relative flex h-2 w-2">
            <span
              className={`absolute inline-flex h-full w-full rounded-full opacity-60 ${
                error ? 'bg-amber-400' : 'bg-emerald-400 animate-ping motion-reduce:animate-none'
              }`}
            />
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                error ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
          </span>
          {error ? (
            <span className="text-amber-600 dark:text-amber-400">{error}</span>
          ) : lastUpdated ? (
            <span>Live · updated {lastUpdated.toLocaleTimeString()}</span>
          ) : (
            <span>Connecting…</span>
          )}
        </div>
          </div>
        <div className="relative w-full">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${ticketWord}s, regions, technicians`}
            aria-label={`Search pending ${ticketWord}s`}
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
          />
        </div>

        </div>

        {/* List */}
        <div className="min-h-0 flex-1 overflow-auto">
          {loading ? (
            <LoadingSkeleton />
          ) : filtered.length === 0 ? (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-gray-700/60 dark:text-gray-500">
                <Inbox size={22} />
              </div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {tickets.length === 0 ? `No pending ${ticketWord}s` : 'No matches found'}
              </p>
              <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
                {tickets.length === 0
                  ? 'All jobs are in progress or completed.'
                  : 'Try a different search term, or clear the search to see everything.'}
              </p>
              {tickets.length > 0 && query && (
                <button
                  onClick={() => setQuery('')}
                  className="mt-4 rounded-lg px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400 dark:hover:bg-blue-500/10"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700/60">
              {filtered.map((ticket) => {
                const open = expandedId === ticket.id;
                const sev = getSeverity(ticket.severity);
                const confirming = confirmingId === ticket.id;
                const isReleasing = releasing === ticket.id;

                return (
                  <li key={ticket.id} className="relative">
                    {/* Severity accent bar */}
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-0 h-full w-1 ${sev.bar}`}
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setExpandedId(open ? null : ticket.id);
                        setConfirmingId(null);
                      }}
                      aria-expanded={open}
                      className="flex w-full items-center gap-4 py-4 pl-6 pr-5 text-left transition-colors hover:bg-gray-50 focus:outline-none focus-visible:bg-gray-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 dark:hover:bg-gray-700/40 dark:focus-visible:bg-gray-700/40"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {ticket.title}
                          </h3>
                          {ticket.sla_breached && (
                            <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-500/10 dark:text-red-400">
                              Past SLA
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-sm text-gray-500 dark:text-gray-400">
                          {ticket.description}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                          {ticket.region && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={12} />
                              {ticket.region}
                            </span>
                          )}
                          {ticket.assigned_technician && (
                            <span className="inline-flex items-center gap-1">
                              <User size={12} />
                              {ticket.assigned_technician}
                            </span>
                          )}
                          {slaText(ticket.sla_deadline) && (
                            <span
                              className={`inline-flex items-center gap-1 ${
                                ticket.sla_breached ? 'font-medium text-red-600 dark:text-red-400' : ''
                              }`}
                            >
                              <Timer size={12} />
                              {slaText(ticket.sla_deadline)}
                            </span>
                          )}
                        </div>
                      </div>

                      {ticket.severity && (
                      <span
                        className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${sev.badge}`}
                      >
                        {ticket.severity}
                      </span>
                      )}
                      <ChevronRight
                        size={18}
                        className={`shrink-0 text-gray-400 transition-transform duration-200 ${
                          open ? 'rotate-90' : ''
                        }`}
                      />
                    </button>

                    {/* Expandable details */}
                    <div
                      className={`grid transition-[grid-template-rows,visibility] duration-200 ease-out ${
                        open ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
                      }`}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <div className="space-y-4 border-t border-gray-100 bg-gray-50/60 py-4 pl-6 pr-5 dark:border-gray-700/60 dark:bg-gray-900/20 sm:pl-6">
                          {/* Reason */}
                          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-500/20 dark:bg-amber-500/10">
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-400">
                              <MessageSquareText size={14} />
                              Reason for hold
                            </p>
                            <p className="mt-1.5 text-sm text-gray-800 dark:text-gray-200">
                              {ticket.latest_reason || 'No reason provided.'}
                            </p>
                            {ticket.reason_at && (
                              <p className="mt-2 inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                                <Clock size={11} />
                                {formatTime(ticket.reason_at)}
                              </p>
                            )}
                          </div>

                          {/* Meta */}
                          <div className="grid grid-cols-1 gap-4 rounded-lg border border-gray-200 bg-white p-3.5 dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-2">
                            <DetailItem icon={CalendarPlus} label="Created">
                              {formatTime(ticket.created_at)}
                            </DetailItem>
                            <DetailItem
                              icon={Timer}
                              label="SLA deadline"
                              tone={
                                ticket.sla_breached ? 'text-red-600 dark:text-red-400' : ''
                              }
                            >
                              {formatTime(ticket.sla_deadline)}
                            </DetailItem>
                          </div>

                          {/* Actions */}
                          <div>
                            {releaseError[ticket.id] && (
                              <p
                                role="alert"
                                className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400"
                              >
                                {releaseError[ticket.id]}
                              </p>
                            )}

                            {!confirming ? (
                              <button
                                type="button"
                                onClick={() => setConfirmingId(ticket.id)}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-800 sm:w-auto"
                              >
                                <Undo2 size={16} />
                                Release job
                              </button>
                            ) : (
                              <div className="flex flex-col gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3.5 dark:border-blue-500/20 dark:bg-blue-500/10 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-sm text-gray-800 dark:text-gray-200">
                                  Release this {ticketWord} back to the dispatch queue?
                                </p>
                                <div className="flex shrink-0 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmingId(null)}
                                    disabled={isReleasing}
                                    className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRelease(ticket.id)}
                                    disabled={isReleasing}
                                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60 dark:focus-visible:ring-offset-gray-800"
                                  >
                                    {isReleasing && (
                                      <RefreshCw size={14} className="animate-spin" />
                                    )}
                                    {isReleasing ? 'Releasing…' : 'Confirm release'}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

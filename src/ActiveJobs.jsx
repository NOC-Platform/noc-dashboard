import { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import { Clock, Search, X, Inbox, WifiOff, AlertCircle, MapPin } from 'lucide-react';
import { useTerminology } from './TerminologyContext';
import TicketDetailModal from './components/TicketDetailModal';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_MS = 5000;
const REQUEST_TIMEOUT_MS = 8000;

// Fit-to-screen settings (same behaviour as the Dashboard)
const BOTTOM_GAP = 24;
const MIN_HEIGHT = 420;

const REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern', 'Greater Accra',
  'North East', 'Northern', 'Oti', 'Savannah', 'Upper East', 'Upper West',
  'Volta', 'Western', 'Western North',
];

const SEVERITIES = {
  disaster: {
    label: 'Disaster',
    dot: 'bg-red-500',
    badge: 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/15 dark:text-red-400 dark:ring-red-500/30',
  },
  high: {
    label: 'High',
    dot: 'bg-orange-500',
    badge: 'bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-400 dark:ring-orange-500/30',
  },
  average: {
    label: 'Average',
    dot: 'bg-yellow-500',
    badge: 'bg-yellow-50 text-yellow-700 ring-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-400 dark:ring-yellow-500/30',
  },
  warning: {
    label: 'Warning',
    dot: 'bg-blue-500',
    badge: 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/30',
  },
};

const severityKey = (s) => {
  const k = s?.toLowerCase();
  return SEVERITIES[k] ? k : 'warning';
};

const isResolved = (s) => s === 'resolved' || s === 'closed';

function getTimeElapsed(createdAt, now) {
  const ms = new Date(createdAt).getTime();
  if (Number.isNaN(ms)) return '';
  const mins = Math.max(0, Math.floor((now - ms) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const controlClass =
  'h-9 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white';

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

function SeverityBadge({ severity }) {
  const sev = SEVERITIES[severityKey(severity)];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${sev.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${sev.dot}`} />
      {severity ? sev.label : 'Unknown'}
    </span>
  );
}

function StatusChip({ status }) {
  return (
    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium capitalize text-gray-700 dark:bg-gray-700 dark:text-gray-200">
      {(status || 'unknown').replace(/_/g, ' ')}
    </span>
  );
}

function SummaryPill({ label, value, tone }) {
  const tones = {
    neutral: 'text-gray-900 dark:text-white',
    amber: 'text-amber-600 dark:text-amber-400',
    red: 'text-red-600 dark:text-red-400',
  };
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
      <span className={`text-sm font-bold tabular-nums ${tones[tone]}`}>{value}</span>
      {label}
    </span>
  );
}

function AssignControl({ ticket, technicians, teams, techLabel, assigneeName, busy, onAssign, onUnassign }) {
  const assigned = ticket.assigned_technician_id || ticket.assigned_team_id;

  if (assigned) {
    return (
      <div className="flex items-center gap-2">
        <span className="inline-flex min-w-0 items-center gap-2 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
          <span className="max-w-[9rem] truncate">
            {assigneeName || (ticket.assigned_team_id ? 'Team assigned' : 'Assigned')}
          </span>
        </span>
        <button
          onClick={() => onUnassign(ticket.id)}
          disabled={busy}
          className="rounded-lg border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:border-red-500/50 dark:hover:bg-red-500/10 dark:hover:text-red-400"
        >
          {busy ? 'Working…' : 'Unassign'}
        </button>
      </div>
    );
  }

  return (
    <select
      value=""
      disabled={busy}
      onChange={(e) => onAssign(ticket.id, e.target.value)}
      aria-label={`Assign ${ticket.title}`}
      className="h-8 w-44 cursor-pointer rounded-lg bg-blue-600 px-2.5 text-xs font-medium text-white outline-none transition hover:bg-blue-500 focus:ring-2 focus:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <option value="" disabled>{busy ? 'Assigning…' : 'Assign…'}</option>
      {teams.length > 0 && (
        <optgroup label="Teams">
          {teams.map((team) => <option key={team.id} value={`team:${team.id}`}>{team.name}</option>)}
        </optgroup>
      )}
      <optgroup label={techLabel}>
        {technicians.map((tech) => <option key={tech.id} value={`tech:${tech.id}`}>{tech.name}</option>)}
      </optgroup>
    </select>
  );
}

function EmptyState({ filtered, onClear }) {
  return (
    <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-500">
        <Inbox size={24} />
      </span>
      <div>
        <p className="text-sm font-semibold text-gray-900 dark:text-white">
          {filtered ? 'No jobs match these filters' : 'No active jobs right now'}
        </p>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {filtered ? 'Try a different search, severity or region.' : 'New alerts will appear here as they arrive.'}
        </p>
      </div>
      {filtered && (
        <button
          onClick={onClear}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

function LoadingRows() {
  return (
    <div aria-busy="true" className="space-y-px">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-6 px-6 py-4">
          <div className="h-5 w-24 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
          <div className="h-5 w-20 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
          <div className="h-5 flex-1 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
          <div className="hidden h-5 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-700 md:block" />
          <div className="h-8 w-36 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700" />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ActiveJobs() {
  const { tp } = useTerminology();

  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState('');
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [selectedTicketId, setSelectedTicketId] = useState(null);

  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');

  const [height, setHeight] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  const token = localStorage.getItem('token');
  const authConfig = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  const rootRef = useRef(null);
  const snapshot = useRef({ tickets: '', technicians: '', teams: '' });
  const failures = useRef(0);
  const controllerRef = useRef(null);

  /* ---------- keep "5m ago" labels fresh ---------- */
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  /* ---------- fit the page to the visible screen ---------- */
  useLayoutEffect(() => {
    const measure = () => {
      if (!rootRef.current) return;
      const top = Math.max(0, rootRef.current.getBoundingClientRect().top);
      const viewport = window.visualViewport?.height ?? window.innerHeight;
      setHeight(Math.max(MIN_HEIGHT, Math.floor(viewport - top - BOTTOM_GAP)));
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, []);

  /* ---------- silent refresh: only touches state when data changed ---------- */
  const fetchData = useCallback(async (signal) => {
    const config = { ...authConfig, timeout: REQUEST_TIMEOUT_MS, signal };
    try {
      const [ticketsRes, techRes, teamsRes] = await Promise.all([
        axios.get(`${API_URL}/tickets/`, config),
        axios.get(`${API_URL}/technicians/`, config),
        axios.get(`${API_URL}/teams/`, config).catch((err) => {
          if (axios.isCancel(err)) throw err;
          return { data: [] };
        }),
      ]);

      const nextTickets = (ticketsRes.data || []).filter((x) => !isResolved(x.status));
      const nextTechs = techRes.data || [];
      const nextTeams = teamsRes.data || [];

      const tJson = JSON.stringify(nextTickets);
      if (tJson !== snapshot.current.tickets) {
        snapshot.current.tickets = tJson;
        setTickets(nextTickets);
      }
      const techJson = JSON.stringify(nextTechs);
      if (techJson !== snapshot.current.technicians) {
        snapshot.current.technicians = techJson;
        setTechnicians(nextTechs);
      }
      const teamsJson = JSON.stringify(nextTeams);
      if (teamsJson !== snapshot.current.teams) {
        snapshot.current.teams = teamsJson;
        setTeams(nextTeams);
      }

      failures.current = 0;
      setOffline(false);
      setLoaded(true);
    } catch (err) {
      if (axios.isCancel(err)) return;
      failures.current += 1;
      console.error('Active jobs refresh failed:', err);
      if (failures.current >= 2) setOffline(true);
      setLoaded(true);
    }
  }, [authConfig]);

  useEffect(() => {
    let cancelled = false;
    let timer;
    const controller = new AbortController();
    controllerRef.current = controller;

    const tick = async () => {
      if (cancelled) return;
      if (!document.hidden) await fetchData(controller.signal);
      if (!cancelled) timer = setTimeout(tick, POLL_MS);
    };
    tick();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchData]);

  /* ---------- actions ---------- */
  const setBusy = (id, on) =>
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id); else next.delete(id);
      return next;
    });

  const handleAssign = async (ticketId, value) => {
    if (!value) return;
    const sep = value.indexOf(':');
    const type = value.slice(0, sep);
    const id = value.slice(sep + 1);
    const body = type === 'team' ? { team_id: id } : { technician_id: id };

    setError('');
    setBusy(ticketId, true);
    try {
      await axios.post(`${API_URL}/tickets/${ticketId}/assign`, body, authConfig);
      await fetchData(controllerRef.current?.signal);
    } catch (err) {
      setError(err.response?.data?.detail || 'Assignment failed. Please try again.');
    } finally {
      setBusy(ticketId, false);
    }
  };

  const handleUnassign = async (ticketId) => {
    setError('');
    setBusy(ticketId, true);
    try {
      await axios.post(`${API_URL}/tickets/${ticketId}/unassign`, {}, authConfig);
      await fetchData(controllerRef.current?.signal);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not unassign. Please try again.');
    } finally {
      setBusy(ticketId, false);
    }
  };

  /* ---------- derived data ---------- */
  const techById = useMemo(() => new Map(technicians.map((x) => [String(x.id), x.name])), [technicians]);
  const teamById = useMemo(() => new Map(teams.map((x) => [String(x.id), x.name])), [teams]);

  const assigneeName = (ticket) => {
    if (ticket.assigned_team_id) return teamById.get(String(ticket.assigned_team_id));
    if (ticket.assigned_technician_id) return techById.get(String(ticket.assigned_technician_id));
    return '';
  };

  const summary = useMemo(() => ({
    total: tickets.length,
    unassigned: tickets.filter((x) => !x.assigned_technician_id && !x.assigned_team_id).length,
    breached: tickets.filter((x) => x.sla_breached).length,
  }), [tickets]);

  const hasFilters = search.trim() !== '' || regionFilter !== 'all' || severityFilter !== 'all';

  const visibleTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets
      .filter((x) => regionFilter === 'all' || x.region === regionFilter)
      .filter((x) => severityFilter === 'all' || severityKey(x.severity) === severityFilter)
      .filter((x) => !q || [x.title, x.description, x.region].some((f) => f?.toLowerCase().includes(q)))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [tickets, search, regionFilter, severityFilter]);

  const clearFilters = () => {
    setSearch('');
    setRegionFilter('all');
    setSeverityFilter('all');
  };

  const techLabel = tp('engineers');
  const assignProps = { technicians, teams, techLabel, onAssign: handleAssign, onUnassign: handleUnassign };

  /* ---------------------------------------------------------------- */
  return (
    <div
      ref={rootRef}
      style={height ? { height } : undefined}
      className="flex min-h-0 flex-col gap-3 lg:gap-4"
    >
      {/* Toolbar: summary on the left, filters in the top right */}
      <div className="flex shrink-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SummaryPill label="active" value={summary.total} tone="neutral" />
          <SummaryPill label="unassigned" value={summary.unassigned} tone="amber" />
          <SummaryPill label="SLA breached" value={summary.breached} tone="red" />
          {offline && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400"
            >
              <WifiOff size={13} /> Connection lost, retrying
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <div className="relative min-w-[11rem] flex-1 lg:w-64 lg:flex-none">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search jobs"
              aria-label="Search jobs"
              className={`${controlClass} w-full pl-9 pr-8`}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 transition hover:text-gray-700 dark:hover:text-gray-200"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            aria-label="Filter by severity"
            className={`${controlClass} px-3`}
          >
            <option value="all">All severities</option>
            {Object.entries(SEVERITIES).map(([key, s]) => (
              <option key={key} value={key}>{s.label}</option>
            ))}
          </select>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            aria-label="Filter by region"
            className={`${controlClass} px-3`}
          >
            <option value="all">All regions</option>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>

      {/* Inline error (replaces the old browser alert) */}
      {error && (
        <div
          role="alert"
          className="flex shrink-0 items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p className="flex-1">{error}</p>
          <button onClick={() => setError('')} aria-label="Dismiss error" className="shrink-0 rounded p-0.5 hover:bg-red-100 dark:hover:bg-red-500/20">
            <X size={14} />
          </button>
        </div>
      )}

      {/* List */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        {!loaded ? (
          <LoadingRows />
        ) : visibleTickets.length === 0 ? (
          <EmptyState filtered={hasFilters} onClear={clearFilters} />
        ) : (
          <>
            {/* Desktop and tablet: table */}
            <div className="hidden min-h-0 flex-1 overflow-y-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-gray-50 text-xs font-semibold text-gray-500 shadow-[0_1px_0_0_rgba(0,0,0,0.06)] dark:bg-gray-900 dark:text-gray-400 dark:shadow-[0_1px_0_0_rgba(255,255,255,0.06)]">
                  <tr>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Severity</th>
                    <th className="px-5 py-3">Alert</th>
                    <th className="px-5 py-3">Region</th>
                    <th className="px-5 py-3">Assigned to</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                  {visibleTickets.map((ticket) => (
                    <tr key={ticket.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/40">
                      <td className="px-5 py-3.5 align-top">
                        <div className="flex flex-col items-start gap-1.5">
                          <StatusChip status={ticket.status} />
                          <span className="inline-flex items-center gap-1 text-xs tabular-nums text-gray-500 dark:text-gray-400">
                            <Clock size={12} /> {getTimeElapsed(ticket.created_at, now)}
                          </span>
                          {ticket.sla_breached && (
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600 dark:bg-red-500/15 dark:text-red-400">
                              SLA breached
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 align-top">
                        <SeverityBadge severity={ticket.severity} />
                      </td>
                      <td className="max-w-md px-5 py-3.5 align-top">
                        <button
                          onClick={() => setSelectedTicketId(ticket.id)}
                          className="block max-w-full text-left"
                        >
                          <span className="block truncate font-semibold text-gray-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400">
                            {ticket.title}
                          </span>
                          {ticket.description && (
                            <span className="mt-0.5 block truncate text-xs text-gray-500 dark:text-gray-400">
                              {ticket.description}
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 align-top text-gray-600 dark:text-gray-300">
                        {ticket.region || <span className="text-gray-400">Unassigned</span>}
                      </td>
                      <td className="px-5 py-3.5 align-top">
                        <AssignControl
                          ticket={ticket}
                          assigneeName={assigneeName(ticket)}
                          busy={busyIds.has(ticket.id)}
                          {...assignProps}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phone: stacked cards */}
            <ul className="min-h-0 flex-1 divide-y divide-gray-100 overflow-y-auto md:hidden dark:divide-gray-700/60">
              {visibleTickets.map((ticket) => (
                <li key={ticket.id} className="space-y-2.5 px-4 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <button onClick={() => setSelectedTicketId(ticket.id)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{ticket.title}</span>
                      {ticket.description && (
                        <span className="mt-0.5 line-clamp-2 block text-xs text-gray-500 dark:text-gray-400">{ticket.description}</span>
                      )}
                    </button>
                    <SeverityBadge severity={ticket.severity} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <StatusChip status={ticket.status} />
                    <span className="inline-flex items-center gap-1 text-xs tabular-nums text-gray-500 dark:text-gray-400">
                      <Clock size={12} /> {getTimeElapsed(ticket.created_at, now)}
                    </span>
                    {ticket.region && (
                      <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                        <MapPin size={12} /> {ticket.region}
                      </span>
                    )}
                    {ticket.sla_breached && (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600 dark:bg-red-500/15 dark:text-red-400">
                        SLA breached
                      </span>
                    )}
                  </div>
                  <AssignControl
                    ticket={ticket}
                    assigneeName={assigneeName(ticket)}
                    busy={busyIds.has(ticket.id)}
                    {...assignProps}
                  />
                </li>
              ))}
            </ul>

            <div className="shrink-0 border-t border-gray-100 px-5 py-2 text-xs text-gray-500 dark:border-gray-700/60 dark:text-gray-400">
              Showing <span className="font-semibold tabular-nums text-gray-700 dark:text-gray-200">{visibleTickets.length}</span> of {tickets.length}
            </div>
          </>
        )}
      </div>

      {/* Ticket detail modal */}
      {selectedTicketId && (
        <TicketDetailModal
          ticketId={selectedTicketId}
          onClose={() => setSelectedTicketId(null)}
        />
      )}
    </div>
  );
}

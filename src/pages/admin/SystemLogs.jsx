import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  Download,
  Search,
  Calendar,
  Activity,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useTerminology } from '../../TerminologyContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_INTERVAL_MS = 5000;
const PAGE_SIZE = 25;

const formatAction = (action = '') => action.replace(/_/g, ' ');

const normalizeRole = (role = '') => {
  const r = String(role).toLowerCase();
  if (['admin', 'super_admin', 'superadmin', 'tenant_admin'].includes(r)) return 'admin';
  if (['dispatcher', 'dispatch', 'noc_dispatcher'].includes(r)) return 'dispatcher';
  if (['engineer', 'technician', 'field_engineer', 'field engineer', 'tech'].includes(r)) return 'engineer';
  return r || 'unknown';
};

const toInputDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const startOfDay = (value) => new Date(`${value}T00:00:00`);
const endOfDay = (value) => new Date(`${value}T23:59:59.999`);

const timeAgo = (value) => {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '?';

/* ------------------------------------------------------------------ */
/* Action colors                                                       */
/* ------------------------------------------------------------------ */

// Fixed, distinct colors for known actions (Tailwind-safe bg-* classes).
const ACTION_COLORS = {
  // Auth
  login_success: 'bg-emerald-500',
  login_failed: 'bg-rose-500',
  login_blocked: 'bg-rose-600',
  logout: 'bg-red-500',

  // Passwords / profile
  password_changed: 'bg-amber-500',
  password_reset_requested: 'bg-amber-400',
  password_reset_completed: 'bg-emerald-500',
  profile_updated: 'bg-sky-500',
  avatar_updated: 'bg-sky-400',

  // Tickets
  assigned_ticket: 'bg-indigo-500',
  assigned_team: 'bg-violet-500',
  unassigned_ticket: 'bg-orange-500',
  escalated_ticket: 'bg-orange-600',
  cleared_sla_breach: 'bg-teal-500',
  ticket_en_route: 'bg-sky-500',
  ticket_on_job: 'bg-cyan-500',
  ticket_pended: 'bg-amber-600',
  ticket_released: 'bg-teal-600',
  ticket_resolved: 'bg-green-600',

  // Teams
  team_created: 'bg-blue-500',
  team_updated: 'bg-blue-400',
  team_suspended: 'bg-red-600',
  team_reactivated: 'bg-emerald-600',
  team_deleted: 'bg-rose-700',
  team_member_added: 'bg-lime-500',
  team_member_removed: 'bg-orange-400',

  // Engineers
  engineer_created: 'bg-fuchsia-500',
  engineer_updated: 'bg-fuchsia-400',
  engineer_suspended: 'bg-rose-600',
  engineer_reactivated: 'bg-emerald-600',
  engineer_status_updated: 'bg-pink-500',
  engineer_deleted: 'bg-rose-700',

  // Admin
  exported_audit_logs: 'bg-indigo-600',
};

// Fallback palette for any new/unknown action — deterministic hash so the
// same action always gets the same color.
const FALLBACK_COLORS = [
  'bg-pink-500',
  'bg-fuchsia-500',
  'bg-purple-500',
  'bg-violet-500',
  'bg-indigo-500',
  'bg-blue-500',
  'bg-sky-500',
  'bg-cyan-500',
  'bg-teal-500',
  'bg-emerald-500',
  'bg-lime-500',
  'bg-amber-500',
  'bg-orange-500',
  'bg-slate-500',
];

const hashString = (str = '') => {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
};

const actionTone = (action = '') => {
  const key = String(action).toLowerCase();

  // Explicit overrides — these must always be uniform regardless of ordering
  if (key === 'login_success') return 'bg-emerald-500';
  if (key === 'logout') return 'bg-red-500';

  if (ACTION_COLORS[key]) return ACTION_COLORS[key];

  return FALLBACK_COLORS[hashString(key) % FALLBACK_COLORS.length];
};

const ROLE_STYLES = {
  admin: 'bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-400/20',
  dispatcher: 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-400/20',
  engineer: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20',
  unknown: 'bg-slate-50 text-slate-600 ring-slate-500/20 dark:bg-slate-700/40 dark:text-slate-300 dark:ring-slate-400/20',
};

const inputBase =
  'w-full rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 ' +
  'transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ' +
  'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:[color-scheme:dark]';

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function SystemLogs() {
  const { t } = useTerminology();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/analytics/audit-logs`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const sorted = [...res.data]
          .map((l) => ({ ...l, user_role: normalizeRole(l.user_role) }))
          .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setLogs(sorted);
        setError('');
        setLastUpdated(new Date());
      } catch (err) {
        console.error(err);
        setError('Could not load the latest logs. Retrying automatically.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasUnknown = useMemo(() => logs.some((l) => normalizeRole(l.user_role) === 'unknown'), [logs]);

  const roleTabs = useMemo(() => {
    const tabs = [
      { value: 'all', label: 'All' },
      { value: 'admin', label: 'Admin' },
      { value: 'dispatcher', label: t('dispatcher', 'Dispatcher') },
      { value: 'engineer', label: t('engineers', 'Engineer') },
    ];
    if (hasUnknown) tabs.push({ value: 'unknown', label: 'Unknown' });
    return tabs;
  }, [hasUnknown, t]);

  const roleLabel = (role) => {
    const key = normalizeRole(role);
    if (key === 'engineer') return t('engineers', 'Engineer');
    return roleTabs.find((r) => r.value === key)?.label ?? key;
  };

  const uniqueActions = useMemo(
    () => [...new Set(logs.map((l) => l.action).filter(Boolean))].sort(),
    [logs]
  );

  const filteredLogs = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const from = startDate ? startOfDay(startDate) : null;
    const to = endDate ? endOfDay(endDate) : null;

    return logs.filter((log) => {
      const role = normalizeRole(log.user_role);
      const matchesSearch =
        !query ||
        log.user_name?.toLowerCase().includes(query) ||
        log.user_email?.toLowerCase().includes(query) ||
        role.toLowerCase().includes(query) ||
        formatAction(log.action).toLowerCase().includes(query) ||
        log.entity_type?.toLowerCase().includes(query) ||
        log.entity_id?.toLowerCase().includes(query);

      const matchesRole = roleFilter === 'all' || role === roleFilter;
      const matchesAction = actionFilter === 'all' || log.action === actionFilter;

      const logDate = new Date(log.timestamp);
      const matchesFrom = !from || logDate >= from;
      const matchesTo = !to || logDate <= to;

      return matchesSearch && matchesRole && matchesAction && matchesFrom && matchesTo;
    });
  }, [logs, searchTerm, roleFilter, actionFilter, startDate, endDate]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, roleFilter, actionFilter, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filteredLogs.slice(pageStart, pageStart + PAGE_SIZE);

  const stats = useMemo(() => {
    const users = new Set(filteredLogs.map((l) => l.user_email || l.user_name));
    const counts = {};
    filteredLogs.forEach((l) => {
      counts[l.action] = (counts[l.action] || 0) + 1;
    });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return {
      events: filteredLogs.length,
      users: users.size,
      topAction: top ? formatAction(top[0]) : '—',
      topCount: top ? top[1] : 0,
      latest: filteredLogs[0]?.timestamp,
    };
  }, [filteredLogs]);

  const hasActiveFilters =
    searchTerm || roleFilter !== 'all' || actionFilter !== 'all' || startDate || endDate;

  const clearFilters = () => {
    setSearchTerm('');
    setRoleFilter('all');
    setActionFilter('all');
    setStartDate('');
    setEndDate('');
  };

  const applyPreset = (days) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (days - 1));
    setStartDate(toInputDate(start));
    setEndDate(toInputDate(end));
  };

  const handleExport = async () => {
    const dataToExport = filteredLogs.map((log) => ({
      Timestamp: new Date(log.timestamp).toLocaleString(),
      'User Name': log.user_name,
      'User Email': log.user_email,
      Role: roleLabel(log.user_role).toUpperCase(),
      Action: formatAction(log.action).toUpperCase(),
      'Entity Type': log.entity_type,
      'Entity ID': log.entity_id || 'N/A',
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Audit Logs');
    XLSX.writeFile(workbook, `NOC_Audit_Logs_${new Date().toISOString().split('T')[0]}.xlsx`);

    try {
      await axios.post(
        `${API_URL}/analytics/audit-logs/export`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      console.error('Failed to record export audit:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-130px)] flex-col gap-4" aria-busy="true" aria-live="polite">
        <div className="h-16 w-72 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-20 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-14 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="flex-1 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <span className="sr-only">Loading system logs…</span>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-130px)] flex-col">
      <header className="mb-5 flex shrink-0 flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="flex items-center gap-3">
          <div
            className="hidden items-center gap-2 text-xs text-slate-500 dark:text-slate-400 sm:flex"
            title="This page refreshes every 5 seconds"
          >
            <span className="relative flex h-2 w-2">
              <span
                className={`absolute inline-flex h-full w-full rounded-full opacity-60 motion-safe:animate-ping ${
                  error ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${error ? 'bg-amber-500' : 'bg-emerald-500'}`}
              />
            </span>
            {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Connecting…'}
          </div>

          <button
            onClick={handleExport}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 dark:focus-visible:ring-offset-slate-900"
          >
            <Download size={16} />
            Export to Excel
          </button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="mb-4 flex shrink-0 items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
        >
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
          <RefreshCw size={14} className="ml-auto shrink-0 motion-safe:animate-spin" aria-hidden="true" />
        </div>
      )}

      <dl className="mb-4 grid shrink-0 grid-cols-2 divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-800 md:grid-cols-4 md:divide-x">
        <Stat label="Events" value={stats.events.toLocaleString()} hint={hasActiveFilters ? 'matching filters' : 'in total'} />
        <Stat label="Active users" value={stats.users.toLocaleString()} hint="who performed actions" />
        <Stat
          label="Most common action"
          value={stats.topAction}
          hint={stats.topCount ? `${stats.topCount.toLocaleString()} times` : 'no activity'}
          capitalize
        />
        <Stat
          label="Latest activity"
          value={stats.latest ? timeAgo(stats.latest) : '—'}
          hint={stats.latest ? new Date(stats.latest).toLocaleString() : 'no activity'}
        />
      </dl>

      <section
        aria-label="Filters"
        className="mb-4 shrink-0 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative xl:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search people, roles, actions or entities"
              aria-label="Search logs"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`${inputBase} py-2 pl-9 pr-3`}
            />
          </div>

          <div
            role="group"
            aria-label="Filter by role"
            className="inline-flex shrink-0 self-start rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900"
          >
            {roleTabs.map((tab) => {
              const active = roleFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => setRoleFilter(tab.value)}
                  aria-pressed={active}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative xl:w-52">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              aria-label="Filter by action"
              className={`${inputBase} appearance-none py-2 pl-3 pr-9 capitalize`}
            >
              <option value="all">All actions</option>
              {uniqueActions.map((action) => (
                <option key={action} value={action}>
                  {formatAction(action)}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          </div>

          <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="From date"
                className={`${inputBase} w-44 py-2 pl-9 pr-3`}
              />
            </div>
            <span className="text-sm text-slate-400">to</span>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="To date"
                className={`${inputBase} w-44 py-2 pl-9 pr-3`}
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-700/60">
          <span className="text-xs text-slate-500 dark:text-slate-400">Quick range</span>
          {[
            { label: 'Today', days: 1 },
            { label: 'Last 7 days', days: 7 },
            { label: 'Last 30 days', days: 30 },
          ].map((preset) => (
            <button
              key={preset.label}
              onClick={() => applyPreset(preset.days)}
              className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700/50"
            >
              {preset.label}
            </button>
          ))}

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
            >
              <X size={14} />
              Clear filters
            </button>
          )}
        </div>
      </section>

      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">When</th>
                <th scope="col" className="px-5 py-3 font-medium">User</th>
                <th scope="col" className="px-5 py-3 font-medium">Role</th>
                <th scope="col" className="px-5 py-3 font-medium">Action</th>
                <th scope="col" className="px-5 py-3 font-medium">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-20 text-center">
                    <div className="mx-auto flex max-w-xs flex-col items-center">
                      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-700/50">
                        <Activity size={20} />
                      </div>
                      <p className="font-medium text-slate-900 dark:text-white">
                        {logs.length === 0 ? 'No activity recorded yet' : 'No logs match these filters'}
                      </p>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {logs.length === 0
                          ? 'New events will appear here as people use the system.'
                          : 'Try a wider date range or clear the filters.'}
                      </p>
                      {hasActiveFilters && (
                        <button
                          onClick={clearFilters}
                          className="mt-4 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700/50"
                        >
                          Clear filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                pageRows.map((log) => {
                  const role = normalizeRole(log.user_role);
                  return (
                    <tr key={log.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{timeAgo(log.timestamp)}</div>
                        <div className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {new Date(log.timestamp).toLocaleString()}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200"
                            aria-hidden="true"
                          >
                            {initialsOf(log.user_name)}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-medium text-slate-900 dark:text-white">{log.user_name}</div>
                            <div className="truncate text-xs text-slate-500 dark:text-slate-400">{log.user_email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                            ROLE_STYLES[role] || ROLE_STYLES.unknown
                          }`}
                        >
                          {roleLabel(log.user_role)}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-2 font-medium capitalize text-slate-700 dark:text-slate-200">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${actionTone(log.action)}`} aria-hidden="true" />
                          {formatAction(log.action)}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="capitalize text-slate-700 dark:text-slate-200">{log.entity_type || '—'}</span>
                        {log.entity_id && (
                          <code
                            title={log.entity_id}
                            className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                          >
                            {log.entity_id.slice(0, 8)}
                          </code>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="flex shrink-0 items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-sm dark:border-slate-700 dark:bg-slate-900/50">
          <p className="text-slate-500 dark:text-slate-400">
            {filteredLogs.length === 0 ? (
              'No events'
            ) : (
              <>
                Showing <span className="font-medium text-slate-900 dark:text-white">{pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filteredLogs.length)}</span> of{' '}
                <span className="font-medium text-slate-900 dark:text-white">{filteredLogs.length.toLocaleString()}</span>
              </>
            )}
          </p>

          <div className="flex items-center gap-2">
            <span className="hidden text-slate-500 dark:text-slate-400 sm:inline">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage <= 1}
              aria-label="Previous page"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage >= totalPages}
              aria-label="Next page"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}

function Stat({ label, value, hint, capitalize = false }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</dt>
      <dd
        className={`mt-1 truncate text-xl font-semibold tabular-nums text-slate-900 dark:text-white ${
          capitalize ? 'capitalize' : ''
        }`}
      >
        {value}
      </dd>
      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{hint}</p>
    </div>
  );
}
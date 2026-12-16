import { useState, useEffect, useMemo, Fragment } from 'react';
import axios from 'axios';
import {
  Activity, AlertCircle, ChevronDown, ChevronLeft, ChevronRight, Clock, Download,
  LogIn, LogOut, Search, ShieldAlert, Ticket, User, Users, X, Zap,
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_INTERVAL_MS = 5000;
const PAGE_SIZE = 20;
const RANGES = [
  { label: 'All time', days: 0 },
  { label: 'Today', days: 1 },
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
];

/* ---------- helpers ---------- */

const formatAction = (action = '') => {
  const text = action.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const toInputDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toInputDate(d);
};

const formatTime = (value) =>
  new Date(value).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

const dayLabel = (value) => {
  const key = toInputDate(new Date(value));
  if (key === daysAgo(0)) return 'Today';
  if (key === daysAgo(1)) return 'Yesterday';
  return new Date(value).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

const timeAgo = (value) => {
  const s = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

const TONES = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300',
  danger: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300',
  info: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-300',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-700/60 dark:text-slate-200',
};

// Color by meaning, icon by category
const actionStyle = (action = '') => {
  const a = action.toLowerCase();
  const tone = /failed|blocked|deleted|suspended|breach(?!.*cleared)/.test(a) && !a.startsWith('cleared') ? 'danger'
    : /success|resolved|completed|reactivated|created|cleared/.test(a) ? 'success'
    : /escalated|pended|unassigned|removed|password/.test(a) ? 'warning'
    : a === 'logout' ? 'neutral' : 'info';
  const Icon = a === 'logout' ? LogOut
    : a.startsWith('login') ? (tone === 'danger' ? ShieldAlert : LogIn)
    : a.includes('ticket') ? Ticket
    : a.includes('team') ? Users
    : /profile|avatar|password|engineer/.test(a) ? User
    : a.includes('export') ? Download
    : Activity;
  return { Icon, tone: TONES[tone] };
};

const card = 'rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800';
const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';
const field =
  `rounded-lg border border-slate-200 bg-white py-2 text-sm text-slate-900 placeholder:text-slate-400 ${focusRing} ` +
  'dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:[color-scheme:dark]';
const muted = 'text-slate-500 dark:text-slate-400';

/* ---------- data ---------- */

function useActivityLogs() {
  const [state, setState] = useState({ logs: [], loading: true, error: '', lastUpdated: null, source: 'audit' });
  const token = localStorage.getItem('token');

  useEffect(() => {
    let active = true;
    let busy = false;
    const config = { headers: { Authorization: `Bearer ${token}` } };

    const publish = (rows, source) => {
      rows.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      if (active) setState({ logs: rows, source, loading: false, error: '', lastUpdated: new Date() });
    };

    const load = async () => {
      if (busy) return; // don't stack requests when the API is slow
      busy = true;
      try {
        const res = await axios.get(`${API_URL}/analytics/audit-logs`, config);
        publish((res.data || []).map((l) => ({
          id: l.id,
          user_name: l.user_name || 'User',
          user_email: l.user_email || '',
          action: l.action || 'unknown',
          entity_type: l.entity_type || '',
          entity_id: l.entity_id || null,
          timestamp: l.timestamp,
        })), 'audit');
      } catch (err) {
        console.warn('Audit logs unavailable, falling back to tickets:', err?.response?.status);
        try {
          const res = await axios.get(`${API_URL}/tickets/`, config);
          publish((res.data || []).slice(0, 100).map((t) => ({
            id: t.id,
            user_name: 'System',
            user_email: '',
            action: t.status ? `ticket_${String(t.status).toLowerCase()}` : 'ticket',
            entity_type: 'ticket',
            entity_id: t.id,
            ticket_title: t.title,
            timestamp: t.created_at || t.updated_at || new Date().toISOString(),
          })), 'tickets');
        } catch (fallbackErr) {
          console.error(fallbackErr);
          if (active) {
            setState((s) => ({ ...s, loading: false, error: 'Could not load activity. Retrying automatically.' }));
          }
        }
      } finally {
        busy = false;
      }
    };

    load();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [token]);

  return state;
}

/* ---------- component ---------- */

export default function SystemLogs() {
  const { logs, loading, error, lastUpdated, source } = useActivityLogs();
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const actions = useMemo(() => [...new Set(logs.map((l) => l.action))].sort(), [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const from = startDate ? new Date(`${startDate}T00:00:00`) : null;
    const to = endDate ? new Date(`${endDate}T23:59:59.999`) : null;
    return logs.filter((l) => {
      const when = new Date(l.timestamp);
      const text = [l.user_name, l.user_email, formatAction(l.action), l.entity_type, l.entity_id, l.ticket_title]
        .join(' ')
        .toLowerCase();
      return (!q || text.includes(q)) && (action === 'all' || l.action === action) &&
        (!from || when >= from) && (!to || when <= to);
    });
  }, [logs, search, action, startDate, endDate]);

  useEffect(() => setPage(1), [search, action, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  const top = useMemo(() => {
    const counts = {};
    filtered.forEach((l) => { counts[l.action] = (counts[l.action] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  }, [filtered]);

  const hasFilters = Boolean(search || action !== 'all' || startDate || endDate);
  const clearFilters = () => { setSearch(''); setAction('all'); setStartDate(''); setEndDate(''); };
  const applyRange = (days) => {
    setStartDate(days ? daysAgo(days - 1) : '');
    setEndDate(days ? daysAgo(0) : '');
  };
  const isRange = (days) =>
    days ? startDate === daysAgo(days - 1) && endDate === daysAgo(0) : !startDate && !endDate;

  if (loading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        {['h-24', 'h-16', 'h-96'].map((h) => (
          <div key={h} className={`${h} animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800`} />
        ))}
        <span className="sr-only">Loading activity…</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className={`flex items-center gap-2 text-xs ${muted}`}>
        <span className={`h-2 w-2 rounded-full ${error ? 'bg-amber-500' : 'bg-emerald-500 motion-safe:animate-pulse'}`} />
        {error ? 'Reconnecting' : 'Live'}
        {lastUpdated && <span>(updated {lastUpdated.toLocaleTimeString()})</span>}
        {source === 'tickets' && (
          <span className={`rounded-md px-2 py-0.5 font-medium ring-1 ring-inset ${TONES.warning}`}>
            Showing ticket feed
          </span>
        )}
      </div>

      {error && (
        <div role="alert" className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm ring-1 ring-inset ${TONES.warning}`}>
          <AlertCircle size={16} className="shrink-0" />
          {error}
        </div>
      )}

      <dl className={`${card} grid divide-y divide-slate-200 dark:divide-slate-700 md:grid-cols-3 md:divide-x md:divide-y-0`}>
        <Stat icon={Activity} label="My events" value={filtered.length.toLocaleString()}
          hint={hasFilters ? 'Matching your filters' : 'All recorded activity'} />
        <Stat icon={Zap} label="Most common action" value={top ? formatAction(top[0]) : 'None'}
          hint={top ? `${top[1].toLocaleString()} ${top[1] === 1 ? 'time' : 'times'}` : 'No activity'} />
        <Stat icon={Clock} label="Latest activity" value={filtered[0] ? timeAgo(filtered[0].timestamp) : 'None'}
          hint={filtered[0] ? new Date(filtered[0].timestamp).toLocaleString() : 'No activity'} />
      </dl>

      <section className={`${card} overflow-hidden`}>
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-700">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search activity"
                placeholder="Search actions, entities or IDs" className={`${field} w-full pl-9 pr-3`} />
            </div>
            <div className="relative">
              <select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Filter by action"
                className={`${field} w-56 appearance-none pl-3 pr-9`}>
                <option value="all">All actions</option>
                {actions.map((a) => <option key={a} value={a}>{formatAction(a)}</option>)}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {RANGES.map((r) => (
                <button key={r.label} onClick={() => applyRange(r.days)} aria-pressed={isRange(r.days)}
                  className={`rounded-md px-3 py-1 text-xs font-medium ${focusRing} ${
                    isRange(r.days) ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : muted
                  }`}>
                  {r.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input type="date" value={startDate} max={endDate || undefined} aria-label="From date"
                onChange={(e) => setStartDate(e.target.value)} className={`${field} px-3`} />
              <span className={`text-sm ${muted}`}>to</span>
              <input type="date" value={endDate} min={startDate || undefined} aria-label="To date"
                onChange={(e) => setEndDate(e.target.value)} className={`${field} px-3`} />
            </div>
            {hasFilters && (
              <button onClick={clearFilters}
                className={`ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 ${focusRing}`}>
                <X size={14} /> Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className={`bg-slate-50 text-xs dark:bg-slate-900/60 ${muted}`}>
              <tr>
                <th scope="col" className="w-40 px-5 py-3 font-medium">Time</th>
                <th scope="col" className="px-5 py-3 font-medium">Action</th>
                <th scope="col" className="px-5 py-3 font-medium">Entity</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Age</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((log, i) => {
                const { Icon, tone } = actionStyle(log.action);
                const day = dayLabel(log.timestamp);
                const newDay = i === 0 || day !== dayLabel(rows[i - 1].timestamp);
                return (
                  <Fragment key={log.id}>
                    {newDay && (
                      <tr className="border-t border-slate-200 dark:border-slate-700">
                        <th colSpan="4" scope="colgroup" className="px-5 pb-2 pt-4 text-sm font-semibold text-slate-900 dark:text-white">
                          {day}
                        </th>
                      </tr>
                    )}
                    <tr className="border-t border-slate-100 hover:bg-slate-50 dark:border-slate-700/50 dark:hover:bg-slate-700/30">
                      <td className="whitespace-nowrap px-5 py-3 tabular-nums text-slate-600 dark:text-slate-300">
                        {formatTime(log.timestamp)}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${tone}`}>
                          <Icon size={14} aria-hidden="true" />
                          {formatAction(log.action)}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="capitalize text-slate-700 dark:text-slate-200">{log.entity_type || '—'}</span>
                        {log.entity_id && (
                          <code title={String(log.entity_id)} className={`ml-2 font-mono text-xs ${muted}`}>
                            {String(log.entity_id).slice(0, 8)}
                          </code>
                        )}
                        {log.ticket_title && <div className={`max-w-sm truncate text-xs ${muted}`}>{log.ticket_title}</div>}
                      </td>
                      <td className={`whitespace-nowrap px-5 py-3 text-right text-xs ${muted}`}>{timeAgo(log.timestamp)}</td>
                    </tr>
                  </Fragment>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-6 py-16 text-center">
                    <Activity size={24} className="mx-auto mb-3 text-slate-400" />
                    <p className="font-medium text-slate-900 dark:text-white">
                      {logs.length === 0 ? 'No activity recorded yet' : 'No logs match these filters'}
                    </p>
                    <p className={`mt-1 ${muted}`}>
                      {logs.length === 0 ? 'Your dispatcher actions will appear here as you work.' : 'Try a wider date range or clear the filters.'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className={`flex items-center justify-between border-t border-slate-200 px-5 py-3 text-sm dark:border-slate-700 ${muted}`}>
          <p>
            {filtered.length === 0 ? 'No events' : `Showing ${start + 1}–${start + rows.length} of ${filtered.length.toLocaleString()}`}
          </p>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline">Page {current} of {totalPages}</span>
            {[
              { label: 'Previous page', Icon: ChevronLeft, to: current - 1, off: current <= 1 },
              { label: 'Next page', Icon: ChevronRight, to: current + 1, off: current >= totalPages },
            ].map(({ label, Icon, to, off }) => (
              <button key={label} onClick={() => setPage(to)} disabled={off} aria-label={label}
                className={`rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-700 ${focusRing}`}>
                <Icon size={16} />
              </button>
            ))}
          </div>
        </footer>
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, value, hint }) {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
        <Icon size={18} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <dt className={`text-xs font-medium ${muted}`}>{label}</dt>
        <dd className="truncate text-xl font-semibold tabular-nums text-slate-900 dark:text-white">{value}</dd>
        <dd className={`truncate text-xs ${muted}`}>{hint}</dd>
      </div>
    </div>
  );
}

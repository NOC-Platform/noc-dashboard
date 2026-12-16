import { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import {
  Activity, Users, Zap, Clock, Search, Download, ChevronLeft, ChevronRight, X, Copy, Check, Mail, ArrowUpRight,
} from 'lucide-react';
import { useTerminology } from '../../TerminologyContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_MS = 5000;
const PAGE_SIZE = 25;
const CHART_DAYS = 14;

const CARD = 'rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-700/70 dark:bg-gray-800';
const FIELD = 'rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:[color-scheme:dark]';
const NAV_BTN = 'rounded-xl border border-gray-200 bg-white p-2 text-gray-600 shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700';

const TONES = {
  red: { pill: 'bg-red-500/10 text-red-600 dark:text-red-400', border: 'border-red-500', bar: 'from-red-500 to-rose-500' },
  green: { pill: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500', bar: 'from-emerald-400 to-emerald-600' },
  amber: { pill: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', border: 'border-amber-500', bar: 'from-amber-400 to-orange-500' },
  blue: { pill: 'bg-blue-500/10 text-blue-600 dark:text-blue-300', border: 'border-blue-500', bar: 'from-blue-500 to-indigo-500' },
  gray: { pill: 'bg-gray-500/10 text-gray-600 dark:text-gray-400', border: 'border-gray-300 dark:border-gray-600', bar: 'from-gray-300 to-gray-400' },
};
const ROLE_PILL = {
  admin: 'bg-purple-500/10 text-purple-600 dark:text-purple-300',
  dispatcher: 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  technician: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
};
const AVATAR_BG = ['from-indigo-500 to-violet-600', 'from-blue-500 to-cyan-500', 'from-emerald-500 to-teal-600', 'from-amber-500 to-orange-600', 'from-rose-500 to-pink-600'];

// The colour of an action tells you what kind of change it was at a glance
const toneOf = (action = '') => {
  const a = action.toLowerCase();
  if (/(delete|remove|cancel|reject|deactivate|fail)/.test(a)) return 'red';
  if (/(create|add|assign|approve|register|complete|resolve)/.test(a)) return 'green';
  if (/(update|edit|change|reassign|reset|modify)/.test(a)) return 'amber';
  if (/(login|logout|auth|session)/.test(a)) return 'blue';
  return 'gray';
};

const prettyAction = (action = '') => action.replace(/_/g, ' ');
const prettyKey = (key = '') => key.replace(/_/g, ' ');
const formatDate = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const initialsOf = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';
const avatarBg = (seed = '') => AVATAR_BG[[...seed].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_BG.length];

const dayKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};
// Parse yyyy-mm-dd as local time so day boundaries match what was picked
const startOfDay = (v) => new Date(`${v}T00:00:00`);
const endOfDay = (v) => new Date(`${v}T23:59:59.999`);

const timeAgo = (iso) => {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 10) return 'Just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d}d ago` : new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

const SHOWN_KEYS = ['id', 'timestamp', 'user_name', 'user_email', 'user_role', 'action', 'entity_type', 'entity_id'];

export default function SystemLogs() {
  const { t } = useTerminology();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);

  const [role, setRole] = useState('all');
  const [action, setAction] = useState('all');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/analytics/audit-logs`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
        setLogs([...(res.data || [])].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
        setUpdatedAt(new Date());
        setFailed(false);
      } catch (err) {
        console.error('Failed to fetch audit logs', err);
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, POLL_MS);
    return () => clearInterval(interval);
  }, []);

  const closeDrawer = useCallback(() => setSelected(null), []);
  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (e) => e.key === 'Escape' && closeDrawer();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, closeDrawer]);

  const roleTabs = [
    ['all', 'All'],
    ['admin', 'Admin'],
    ['dispatcher', t('dispatcher', 'Dispatcher')],
    ['technician', t('engineers', 'Technician')],
  ];
  const roleLabel = (r) => roleTabs.find(([id]) => id === r)?.[1] ?? r ?? '—';

  const actions = useMemo(() => [...new Set(logs.map((l) => l.action).filter(Boolean))].sort(), [logs]);

  // Everything except the date range, so the chart can show the full picture for the other filters
  const baseRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter(
      (l) =>
        (role === 'all' || l.user_role === role) &&
        (action === 'all' || l.action === action) &&
        (!q || `${l.user_name || ''} ${l.user_email || ''} ${prettyAction(l.action)} ${l.entity_type || ''} ${l.entity_id || ''}`.toLowerCase().includes(q))
    );
  }, [logs, role, action, search]);

  const rows = useMemo(() => {
    const start = from ? startOfDay(from) : null;
    const end = to ? endOfDay(to) : null;
    return baseRows.filter((l) => {
      const when = new Date(l.timestamp);
      return (!start || when >= start) && (!end || when <= end);
    });
  }, [baseRows, from, to]);

  const chart = useMemo(() => {
    const counts = {};
    baseRows.forEach((l) => {
      const k = dayKey(new Date(l.timestamp));
      counts[k] = (counts[k] || 0) + 1;
    });
    const days = Array.from({ length: CHART_DAYS }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (CHART_DAYS - 1 - i));
      const key = dayKey(d);
      return { key, date: d, count: counts[key] || 0 };
    });
    const peak = days.reduce((best, d) => (d.count > best.count ? d : best), days[0]);
    return { days, max: Math.max(1, peak.count), total: days.reduce((s, d) => s + d.count, 0), peak };
  }, [baseRows]);

  useEffect(() => setPage(1), [role, action, search, from, to]);

  if (loading) {
    return (
      <div className="space-y-4" aria-label="Loading">
        <div className="grid animate-pulse gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-gray-200 dark:bg-gray-800" />)}
        </div>
        <div className="h-52 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-96 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800" />
      </div>
    );
  }

  const topAction = Object.entries(rows.reduce((acc, l) => ({ ...acc, [l.action]: (acc[l.action] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])[0];
  const activeUsers = new Set(rows.map((l) => l.user_email || l.user_name)).size;
  const filtered = role !== 'all' || action !== 'all' || search || from || to;

  const cards = [
    [filtered ? 'Matching events' : 'Total events', rows.length.toLocaleString(), Activity, 'bg-indigo-500/10 text-indigo-500'],
    ['Active users', activeUsers.toLocaleString(), Users, 'bg-emerald-500/10 text-emerald-500'],
    ['Most common action', topAction ? prettyAction(topAction[0]) : '—', Zap, 'bg-amber-500/10 text-amber-500', topAction ? `${topAction[1].toLocaleString()} times` : null],
    ['Latest activity', rows[0] ? timeAgo(rows[0].timestamp) : '—', Clock, 'bg-blue-500/10 text-blue-500', rows[0] ? formatDate(rows[0].timestamp) : null],
  ];
  const tabs = roleTabs.map(([id, label]) => [id, label, id === 'all' ? logs.length : logs.filter((l) => l.user_role === id).length]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const first = (current - 1) * PAGE_SIZE;
  const pageRows = rows.slice(first, first + PAGE_SIZE);
  const selectedDay = from && from === to ? from : null;

  const pickDay = (key) => {
    if (selectedDay === key) {
      setFrom('');
      setTo('');
    } else {
      setFrom(key);
      setTo(key);
    }
  };

  const clearFilters = () => {
    setRole('all');
    setAction('all');
    setSearch('');
    setFrom('');
    setTo('');
  };

  const handleExport = () => {
    const data = rows.map((l) => ({
      Timestamp: new Date(l.timestamp).toLocaleString(),
      'User Name': l.user_name,
      'User Email': l.user_email,
      Role: (l.user_role || '').toUpperCase(),
      Action: prettyAction(l.action).toUpperCase(),
      'Entity Type': l.entity_type,
      'Entity ID': l.entity_id || 'N/A',
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data), 'Audit Logs');
    XLSX.writeFile(workbook, `NOC_Audit_Logs_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Status + export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
          <span className={`h-2 w-2 rounded-full ${failed ? 'bg-red-500' : 'bg-emerald-500'}`} />
          {failed ? `Couldn’t refresh. Retrying every ${POLL_MS / 1000} seconds.` : `Updated ${updatedAt?.toLocaleTimeString('en-GB')}`}
        </p>
        <button onClick={handleExport} disabled={rows.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-gray-900">
          <Download size={16} /> Export to Excel
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(([label, value, Icon, tint, sub]) => (
          <div key={label} className={`${CARD} p-5`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
              <span className={`rounded-xl p-2 ${tint}`}><Icon size={18} /></span>
            </div>
            <p className={`mt-2 truncate font-bold tabular-nums text-gray-900 dark:text-white ${sub !== undefined ? 'text-2xl capitalize' : 'text-3xl'}`}>{value}</p>
            {sub !== undefined && <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">{sub || 'No activity'}</p>}
          </div>
        ))}
      </div>

      {/* Activity chart */}
      <section className={`${CARD} p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Activity</h2>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
              {chart.total.toLocaleString()} events in the last {CHART_DAYS} days
              {chart.peak.count > 0 && <> · busiest day {chart.peak.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} ({chart.peak.count})</>}
            </p>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {selectedDay ? (
              <button onClick={() => pickDay(selectedDay)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-indigo-600 hover:bg-indigo-500/10 dark:text-indigo-300">
                <X size={13} /> Clear day filter
              </button>
            ) : 'Click a day to filter the trail'}
          </p>
        </div>

        <div className="mt-5 flex h-32 items-stretch gap-1.5 sm:gap-2" role="group" aria-label="Events per day">
          {chart.days.map((d, i) => {
            const active = selectedDay === d.key;
            const isToday = i === chart.days.length - 1;
            return (
              <button
                key={d.key}
                onClick={() => pickDay(d.key)}
                aria-pressed={active}
                aria-label={`${d.count} events on ${d.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`}
                title={`${d.count} event${d.count === 1 ? '' : 's'} · ${d.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}`}
                className="group flex flex-1 flex-col justify-end gap-1.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <div className="flex flex-1 items-end">
                  <div
                    style={{ height: `${d.count === 0 ? 4 : Math.max(8, (d.count / chart.max) * 100)}%` }}
                    className={`w-full rounded-md transition-colors ${
                      d.count === 0
                        ? 'bg-gray-100 dark:bg-gray-700/60'
                        : active
                        ? 'bg-gradient-to-t from-indigo-600 to-violet-500'
                        : 'bg-indigo-200 group-hover:bg-indigo-400 dark:bg-indigo-500/30 dark:group-hover:bg-indigo-500/60'
                    }`}
                  />
                </div>
                <span className={`text-center text-[10px] leading-none ${active || isToday ? 'font-semibold text-indigo-600 dark:text-indigo-300' : 'text-gray-400'}`}>
                  {isToday ? 'Today' : d.date.getDate()}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Audit trail */}
      <section className={`${CARD} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Audit trail</h2>
          <div className="flex flex-wrap gap-2">
            <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-gray-900">
              {tabs.map(([id, label, count]) => (
                <button key={id} onClick={() => setRole(id)} aria-pressed={role === id} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${role === id ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300' : 'text-gray-500'}`}>
                  {label} ({count})
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input aria-label="Search logs" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search user, action or entity" className={`${FIELD} w-64 pl-9`} />
            </div>
            <select aria-label="Action" value={action} onChange={(e) => setAction(e.target.value)} className={`${FIELD} capitalize`}>
              <option value="all">All actions</option>
              {actions.map((a) => <option key={a} value={a}>{prettyAction(a)}</option>)}
            </select>
            <input type="date" aria-label="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={FIELD} />
            <input type="date" aria-label="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={FIELD} />
            {filtered && (
              <button onClick={clearFilters} className="inline-flex items-center gap-1 rounded-xl px-3 text-sm font-medium text-indigo-600 hover:bg-indigo-500/10 dark:text-indigo-300">
                <X size={14} /> Clear
              </button>
            )}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 border-t border-gray-100 py-14 text-center text-gray-500 dark:border-gray-700">
            <Activity size={36} className="text-gray-300 dark:text-gray-600" />
            <p>{logs.length === 0 ? 'No activity recorded yet.' : 'No logs match these filters.'}</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-y border-gray-100 bg-gray-50/80 text-xs uppercase text-gray-500 dark:border-gray-700 dark:bg-gray-900/40">
                  <tr>
                    {['Time', 'User', 'Role', 'Action', 'Entity'].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}
                    <th className="w-10 px-5 py-3"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-600 dark:divide-gray-700 dark:text-gray-300">
                  {pageRows.map((l) => {
                    const tone = TONES[toneOf(l.action)];
                    return (
                      <tr
                        key={l.id}
                        tabIndex={0}
                        onClick={() => setSelected(l)}
                        onKeyDown={(e) => e.key === 'Enter' && setSelected(l)}
                        className="group cursor-pointer hover:bg-gray-50 focus:outline-none focus-visible:bg-indigo-500/5 dark:hover:bg-gray-700/40"
                      >
                        <td className={`whitespace-nowrap border-l-4 px-5 py-3.5 ${tone.border}`}>
                          <p className="font-semibold text-gray-900 dark:text-white">{timeAgo(l.timestamp)}</p>
                          <p className="text-xs tabular-nums text-gray-500 dark:text-gray-400">{formatDate(l.timestamp)}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white ${avatarBg(l.user_email || l.user_name)}`} aria-hidden="true">
                              {initialsOf(l.user_name)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-gray-900 dark:text-white">{l.user_name || '—'}</p>
                              <p className="truncate text-xs text-gray-500 dark:text-gray-400">{l.user_email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${ROLE_PILL[l.user_role] || TONES.gray.pill}`}>{roleLabel(l.user_role)}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${tone.pill}`}>{prettyAction(l.action)}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="font-medium capitalize text-gray-700 dark:text-gray-200">{l.entity_type || '—'}</span>
                          {l.entity_id && <code title={l.entity_id} className="ml-2 rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-300">{l.entity_id.slice(0, 8)}</code>}
                        </td>
                        <td className="px-5 py-3.5 text-gray-300 group-hover:text-indigo-500 dark:text-gray-600">
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <p>
                Showing <span className="font-semibold text-gray-900 dark:text-white">{first + 1}–{Math.min(first + PAGE_SIZE, rows.length)}</span> of <span className="font-semibold text-gray-900 dark:text-white">{rows.length.toLocaleString()}</span>
              </p>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline">Page {current} of {totalPages}</span>
                <button onClick={() => setPage(current - 1)} disabled={current <= 1} aria-label="Previous page" className={NAV_BTN}><ChevronLeft size={16} /></button>
                <button onClick={() => setPage(current + 1)} disabled={current >= totalPages} aria-label="Next page" className={NAV_BTN}><ChevronRight size={16} /></button>
              </div>
            </div>
          </>
        )}
      </section>

      {selected && <EventDrawer log={selected} roleLabel={roleLabel} onClose={closeDrawer} />}
    </div>
  );
}

/* ---------- event detail panel ---------- */

function EventDrawer({ log, roleLabel, onClose }) {
  const [copied, setCopied] = useState(false);
  const tone = TONES[toneOf(log.action)];
  const extras = Object.entries(log).filter(([k, v]) => !SHOWN_KEYS.includes(k) && v !== null && v !== undefined && v !== '');

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(log.entity_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failed', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" aria-labelledby="event-title" className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl dark:bg-gray-800">
        <div className={`h-1.5 shrink-0 bg-gradient-to-r ${tone.bar}`} />

        <div className="flex items-start justify-between gap-3 border-b border-gray-100 p-5 dark:border-gray-700">
          <div className="min-w-0">
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${tone.pill}`}>{prettyAction(log.action)}</span>
            <h2 id="event-title" className="mt-3 text-xl font-bold capitalize text-gray-900 dark:text-white">
              {log.entity_type || 'Event'}{log.entity_id ? ` #${log.entity_id.slice(0, 8)}` : ''}
            </h2>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{timeAgo(log.timestamp)} · {formatDate(log.timestamp)}</p>
          </div>
          <button onClick={onClose} aria-label="Close" autoFocus className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"><X size={18} /></button>
        </div>

        <div className="space-y-6 p-5">
          <div>
            <h3 className="mb-3 text-sm font-semibold text-gray-500 dark:text-gray-400">Performed by</h3>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-700">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-white ${avatarBg(log.user_email || log.user_name)}`} aria-hidden="true">
                {initialsOf(log.user_name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-gray-900 dark:text-white">{log.user_name || '—'}</p>
                <p className="flex items-center gap-1.5 truncate text-sm text-gray-500 dark:text-gray-400"><Mail size={13} /> {log.user_email || '—'}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${ROLE_PILL[log.user_role] || TONES.gray.pill}`}>{roleLabel(log.user_role)}</span>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-gray-500 dark:text-gray-400">Event</h3>
            <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200 text-sm dark:divide-gray-700 dark:border-gray-700">
              <Row label="Action" value={<span className="capitalize">{prettyAction(log.action)}</span>} />
              <Row label="Entity type" value={<span className="capitalize">{log.entity_type || '—'}</span>} />
              <Row
                label="Entity ID"
                value={
                  log.entity_id ? (
                    <span className="flex items-center justify-end gap-2">
                      <code className="break-all font-mono text-xs">{log.entity_id}</code>
                      <button onClick={copyId} aria-label="Copy entity ID" className="shrink-0 rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-indigo-500 dark:hover:bg-gray-700">
                        {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      </button>
                    </span>
                  ) : '—'
                }
              />
              <Row label="Recorded" value={<span className="tabular-nums">{new Date(log.timestamp).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'medium' })}</span>} />
              {log.id && <Row label="Log ID" value={<code className="break-all font-mono text-xs">{log.id}</code>} />}
            </dl>
          </div>

          {extras.length > 0 && (
            <div>
              <h3 className="mb-3 text-sm font-semibold text-gray-500 dark:text-gray-400">Additional details</h3>
              <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200 text-sm dark:divide-gray-700 dark:border-gray-700">
                {extras.map(([k, v]) => (
                  <Row
                    key={k}
                    label={<span className="capitalize">{prettyKey(k)}</span>}
                    value={typeof v === 'object' ? <code className="whitespace-pre-wrap break-all font-mono text-xs">{JSON.stringify(v, null, 2)}</code> : <span className="break-all">{String(v)}</span>}
                  />
                ))}
              </dl>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3">
      <dt className="shrink-0 text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-gray-900 dark:text-white">{value}</dd>
    </div>
  );
}

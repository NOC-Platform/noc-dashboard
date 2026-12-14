import { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  AlertTriangle, Info, Filter, RefreshCw, CheckCircle2, LogOut, Search, X, ChevronDown, ChevronUp, Terminal,
} from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const REFRESH_MS = 2000; // silent refresh interval
const PAGE_SIZE = 100;   // rows rendered at a time

/* ───────────────────────── Log classification (same rules as before) ───────────────────────── */

function getLogKind(log) {
  const text = `${log.level || ''} ${log.action || log.message || ''}`.toLowerCase();
  if (text.includes('error') || text.includes('fail') || text.includes('blocked')) return 'error';
  if (text.includes('success') || (text.includes('login') && !text.includes('logout'))) return 'success';
  if (text.includes('logout')) return 'logout';
  if (text.includes('warning') || text.includes('update') || text.includes('delete')) return 'warning';
  return 'info';
}

const KIND_META = {
  error:   { label: 'Errors',   Icon: AlertTriangle, color: 'red' },
  success: { label: 'Success',  Icon: CheckCircle2,  color: 'emerald' },
  logout:  { label: 'Logouts',  Icon: LogOut,        color: 'purple' },
  warning: { label: 'Warnings', Icon: AlertTriangle, color: 'amber' },
  info:    { label: 'Info',     Icon: Info,          color: 'blue' },
};

function getLogStyle(kind, isDark) {
  const { Icon } = KIND_META[kind];
  switch (kind) {
    case 'error':
      return { Icon, iconCls: 'text-red-500', chip: 'bg-red-500/10', badge: isDark ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-700', text: isDark ? 'text-red-400' : 'text-red-700' };
    case 'success':
      return { Icon, iconCls: 'text-emerald-500', chip: 'bg-emerald-500/10', badge: isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-700', text: isDark ? 'text-emerald-400' : 'text-emerald-700' };
    case 'logout':
      return { Icon, iconCls: 'text-purple-500', chip: 'bg-purple-500/10', badge: isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700', text: isDark ? 'text-purple-400' : 'text-purple-700' };
    case 'warning':
      return { Icon, iconCls: 'text-amber-500', chip: 'bg-amber-500/10', badge: isDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-100 text-amber-700', text: isDark ? 'text-amber-400' : 'text-amber-700' };
    default:
      return { Icon, iconCls: 'text-blue-500', chip: 'bg-blue-500/10', badge: isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600', text: isDark ? 'text-slate-300' : 'text-slate-700' };
  }
}

const formatDate = (isoString) =>
  new Date(isoString).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });

/* ───────────────────────── Module-level components (stable identity = no flicker) ───────────────────────── */

const surface = (isDark) => (isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200 shadow-sm');
const selectCls = (isDark) =>
  `px-3 py-1.5 rounded-lg border text-sm outline-none transition-colors focus:border-indigo-500 ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`;

function LiveBadge({ isDark, hasError }) {
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
      <span className="relative flex h-2 w-2">
        {!hasError && <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${hasError ? 'bg-red-500' : 'bg-emerald-500'}`} />
      </span>
      <span className={hasError ? 'text-red-500' : 'text-emerald-500'}>{hasError ? 'Connection issue' : 'Live'}</span>
      {!hasError && <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>· updates every {REFRESH_MS / 1000}s</span>}
    </div>
  );
}

function SummaryCard({ isDark, label, value, tone, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`text-left rounded-xl border px-4 py-3 transition-all ${surface(isDark)} ${active ? 'ring-2 ring-indigo-500/60 border-indigo-500' : 'hover:border-indigo-500/50'}`}
    >
      <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</p>
      <p className={`text-2xl font-bold tabular-nums mt-0.5 ${tone || (isDark ? 'text-white' : 'text-slate-900')}`}>{value}</p>
    </button>
  );
}

function LogRow({ log, kind, isDark, isTenantView }) {
  const [open, setOpen] = useState(false); // stays put across refreshes because the key (log.id) is stable
  const s = getLogStyle(kind, isDark);
  const hasDetails = log.details && Object.keys(log.details).length > 0;

  return (
    <div className={`p-4 flex items-start gap-4 transition-colors ${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
      <div className={`mt-0.5 p-2 rounded-lg shrink-0 ${s.chip}`}><s.Icon size={16} className={s.iconCls} /></div>

      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start gap-3 mb-1">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <p className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {!isTenantView ? log.service : log.tenant_name}
            </p>
            {isTenantView && (
              <>
                <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${s.badge}`}>{log.tier}</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>{log.user_email}</span>
              </>
            )}
          </div>
          <span className={`text-xs shrink-0 font-semibold tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{formatDate(log.timestamp)}</span>
        </div>

        <p className={`text-sm font-medium break-words ${isTenantView ? s.text : isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          {!isTenantView ? log.message : String(log.action || '').replace(/_/g, ' ').toUpperCase()}
        </p>

        {hasDetails && (
          <>
            <button
              onClick={() => setOpen((o) => !o)}
              className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
            >
              <Terminal size={12} /> {open ? 'Hide details' : 'Show details'} {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            {open && (
              <div className={`mt-2 p-3 rounded-lg text-xs font-mono overflow-x-auto ${isDark ? 'bg-slate-900 text-slate-400 border border-slate-800' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>
                <pre className="whitespace-pre-wrap">{JSON.stringify(log.details, null, 2)}</pre>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function GlobalLogs() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const [searchParams] = useSearchParams();
  const isTenantView = searchParams.get('tab') === 'tenant';

  const [globalLogs, setGlobalLogs] = useState([]);
  const [tenantLogs, setTenantLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  // Server-side filters (sent to the API)
  const [tierFilter, setTierFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [globalCategoryFilter, setGlobalCategoryFilter] = useState('all');

  // Client-side filters (applied to what's already loaded)
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const reqIdRef = useRef(0);       // lets us ignore responses that belong to an old filter set
  const inFlightRef = useRef(false); // never stack silent requests if the API is slower than the interval

  const fetchLogs = async (isSilent = false) => {
    if (isSilent && inFlightRef.current) return;
    inFlightRef.current = true;
    const reqId = ++reqIdRef.current;
    if (!isSilent) setLoading(true);

    const token = localStorage.getItem('super_admin_token');
    const headers = { Authorization: `Bearer ${token}` };

    try {
      const url = isTenantView
        ? `${API_URL}/super-admin/logs/tenants?tier=${tierFilter}&category=${categoryFilter}`
        : `${API_URL}/super-admin/logs/global?category=${globalCategoryFilter}`;
      const res = await axios.get(url, { headers });
      if (reqId !== reqIdRef.current) return; // stale response

      const next = Array.isArray(res.data) ? res.data : [];
      const setter = isTenantView ? setTenantLogs : setGlobalLogs;
      // Silent refresh: only touch state if something actually changed, so nothing re-renders or jumps.
      setter((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      setHasError(false);
    } catch (err) {
      if (reqId !== reqIdRef.current) return;
      console.error('Failed to fetch logs', err);
      setHasError(true);
    } finally {
      if (reqId === reqIdRef.current) {
        inFlightRef.current = false;
        if (!isSilent) setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchLogs(false);
    const interval = setInterval(() => {
      if (!document.hidden) fetchLogs(true);
    }, REFRESH_MS);
    const onVisible = () => { if (!document.hidden) fetchLogs(true); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTenantView, tierFilter, categoryFilter, globalCategoryFilter]);

  // Reset paging when the user changes what they're looking at
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [isTenantView, tierFilter, categoryFilter, globalCategoryFilter, search, severity]);

  const activeLogs = !isTenantView ? globalLogs : tenantLogs;

  const classified = useMemo(() => activeLogs.map((log) => ({ log, kind: getLogKind(log) })), [activeLogs]);

  const counts = useMemo(() => {
    const c = { error: 0, success: 0, logout: 0, warning: 0, info: 0 };
    classified.forEach((x) => { c[x.kind] += 1; });
    return c;
  }, [classified]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classified.filter(({ log, kind }) => {
      if (severity !== 'all' && kind !== severity) return false;
      if (!q) return true;
      return [log.service, log.tenant_name, log.user_email, log.message, log.action, log.tier]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [classified, search, severity]);

  const visible = filtered.slice(0, visibleCount);
  const hasClientFilters = search.trim() !== '' || severity !== 'all';
  const clearClientFilters = () => { setSearch(''); setSeverity('all'); };

  return (
    <div className="flex flex-col gap-3 h-full min-h-0 lg:overflow-hidden">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{isTenantView ? 'Tenant Activity Logs' : 'System Logs'}</h2>
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {isTenantView ? 'Authentication, security and error events across all tenants' : 'Platform services, authentication and system events'}
          </p>
        </div>
        <LiveBadge isDark={isDark} hasError={hasError} />
      </div>

      {/* SEVERITY SUMMARY (click to filter) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 shrink-0">
        <SummaryCard isDark={isDark} label="All events" value={classified.length} active={severity === 'all'} onClick={() => setSeverity('all')} />
        <SummaryCard isDark={isDark} label="Errors" value={counts.error} tone={counts.error ? 'text-red-500' : undefined} active={severity === 'error'} onClick={() => setSeverity(severity === 'error' ? 'all' : 'error')} />
        <SummaryCard isDark={isDark} label="Warnings" value={counts.warning} tone={counts.warning ? 'text-amber-500' : undefined} active={severity === 'warning'} onClick={() => setSeverity(severity === 'warning' ? 'all' : 'warning')} />
        <SummaryCard isDark={isDark} label="Success" value={counts.success} tone="text-emerald-500" active={severity === 'success'} onClick={() => setSeverity(severity === 'success' ? 'all' : 'success')} />
        <SummaryCard isDark={isDark} label="Logouts" value={counts.logout} tone="text-purple-500" active={severity === 'logout'} onClick={() => setSeverity(severity === 'logout' ? 'all' : 'logout')} />
      </div>

      {/* FILTERS */}
      <div className={`p-3 rounded-xl border flex flex-wrap gap-3 items-center justify-between shrink-0 ${surface(isDark)}`}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter size={16} className={isDark ? 'text-slate-400' : 'text-slate-500'} />
            <span className="text-sm font-medium">Filters:</span>
          </div>

          {isTenantView ? (
            <>
              <select value={tierFilter} onChange={(e) => setTierFilter(e.target.value)} className={selectCls(isDark)}>
                <option value="all">All Plans (Tiers)</option>
                <option value="starter">Starter</option>
                <option value="growth">Growth</option>
                <option value="enterprise">Enterprise</option>
              </select>

              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className={selectCls(isDark)}>
                <option value="all">All Error Categories</option>
                <option value="auth">Login & Auth Issues</option>
                <option value="api">API Failures</option>
                <option value="webhook">Webhook Failures</option>
                <option value="database">Database Errors</option>
                <option value="security">Security & MFA Alerts</option>
                <option value="performance">Performance & Timeouts</option>
              </select>
            </>
          ) : (
            <select value={globalCategoryFilter} onChange={(e) => setGlobalCategoryFilter(e.target.value)} className={selectCls(isDark)}>
              <option value="all">All Event Types</option>
              <option value="auth">Authentication (Logins)</option>
              <option value="system">System Events</option>
            </select>
          )}

          <div className="relative">
            <Search size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isTenantView ? 'Search tenant, email, action…' : 'Search service or message…'}
              className={`${selectCls(isDark)} pl-9 w-64`}
            />
          </div>

          {hasClientFilters && (
            <button onClick={clearClientFilters} className={`flex items-center gap-1 text-sm font-medium ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
              <X size={14} /> Clear
            </button>
          )}
        </div>

        <button
          onClick={() => fetchLogs(false)}
          title="Refresh now"
          className={`p-2 rounded-lg border transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* LOG LIST */}
      <div className={`rounded-xl border flex flex-col overflow-hidden flex-1 min-h-[420px] lg:min-h-0 ${surface(isDark)}`}>
        <div className={`px-6 py-3 border-b flex justify-between text-xs font-semibold uppercase shrink-0 ${isDark ? 'bg-slate-900/50 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
          <span>Log Event</span>
          <span>Timestamp</span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
          <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
            {loading && activeLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-500 animate-pulse">Loading logs...</div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center">
                <p className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>No logs found</p>
                <p className="text-sm text-slate-500 mt-1">No logs match your criteria.</p>
              </div>
            ) : (
              visible.map(({ log, kind }) => (
                <LogRow key={log.id} log={log} kind={kind} isDark={isDark} isTenantView={isTenantView} />
              ))
            )}
          </div>

          {filtered.length > visibleCount && (
            <div className="p-4 text-center">
              <button
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}
              >
                Show {Math.min(PAGE_SIZE, filtered.length - visibleCount)} more
              </button>
            </div>
          )}
        </div>

        <div className={`px-6 py-2 border-t text-xs font-medium shrink-0 ${isDark ? 'bg-slate-900/50 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
          Showing {Math.min(visibleCount, filtered.length)} of {filtered.length}{hasClientFilters ? ` (filtered from ${classified.length})` : ''} events
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: ${isDark ? '#0f172a' : '#f1f5f9'}; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: ${isDark ? '#334155' : '#cbd5e1'}; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: ${isDark ? '#475569' : '#94a3b8'}; }
      `}</style>
    </div>
  );
}

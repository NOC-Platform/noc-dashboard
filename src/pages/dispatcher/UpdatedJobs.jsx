import { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { Clock, RefreshCw, MapPin, Search, Activity, ChevronRight, User } from 'lucide-react';
import DispatcherTicketModal from '../../components/DispatcherTicketModal';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_MS = 5000;

const authConfig = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  timeout: 15000,
});

const STATUS_STYLES = {
  assigned: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  acknowledged: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
  en_route: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  on_site: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
};

const prettyStatus = (s) => (s || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const elapsed = (iso, now) => {
  if (!iso) return '—';
  const ms = Math.max(0, now - new Date(iso).getTime());
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s ago`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m ago`;
};

const fmtAbsolute = (iso) => (iso ? new Date(iso).toLocaleString() : '—');

export default function DispatcherUpdatedJobs() {
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [now, setNow] = useState(Date.now());

  // tick the relative timers every second
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const fetchAll = useCallback(async () => {
    try {
      const [updRes, techRes, teamRes] = await Promise.all([
        axios.get(`${API_URL}/tickets/updates`, authConfig()),
        axios.get(`${API_URL}/technicians/`, authConfig()),
        axios.get(`${API_URL}/teams/`, authConfig()).catch(() => ({ data: [] })),
      ]);
      setTickets(updRes.data || []);
      setTechnicians(techRes.data || []);
      setTeams(teamRes.data || []);
      setError('');
    } catch (err) {
      console.error('Failed to load updated jobs:', err);
      setError(err.response?.data?.detail || 'Could not refresh updated jobs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const id = setInterval(() => { if (!document.hidden) fetchAll(); }, POLL_MS);
    return () => clearInterval(id);
  }, [fetchAll]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter((t) =>
      [t.title, t.description, t.region, t.assigned_engineer_name]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [tickets, query]);

  return (
    <div className="flex h-[calc(100dvh-130px)] min-h-[24rem] flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
            <Activity size={14} /> {filtered.length} active update{filtered.length === 1 ? '' : 's'}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Jobs disappear here automatically once resolved, pended, cancelled, or closed.
          </span>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search updated jobs"
              className="w-56 rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <button
            onClick={fetchAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-800">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading updated jobs…</div>
        ) : filtered.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-12 text-center">
            <Activity size={36} className="text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No active engineer updates yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              As soon as an engineer acknowledges, starts en route, or arrives on site, the job will show here with live timestamps.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
            {filtered.map((t) => (
              <li
                key={t.id}
                onClick={() => setSelected(t)}
                className="cursor-pointer px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-700/40"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[t.status] || 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}`}>
                        {prettyStatus(t.status)}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        {t.severity}
                      </span>
                      {t.region && (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <MapPin size={11} /> {t.region}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold text-slate-900 dark:text-white">{t.title}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{t.description}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {t.assigned_engineer_name && (
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                          <User size={12} /> {t.assigned_engineer_name}
                        </span>
                      )}
                      {t.acknowledged_at && (
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} /> Ack: {elapsed(t.acknowledged_at, now)}
                        </span>
                      )}
                      {t.en_route_at && (
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} /> En route: {elapsed(t.en_route_at, now)}
                        </span>
                      )}
                      {t.on_job_at && (
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} /> On site: {elapsed(t.on_job_at, now)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} /> Updated: {elapsed(t.updated_at, now)}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                    <span className="text-[10px] uppercase tracking-wide text-slate-400">Last update</span>
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{fmtAbsolute(t.updated_at)}</span>
                    <ChevronRight size={16} className="mt-2 text-slate-400" />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selected && (
        <DispatcherTicketModal
          ticket={selected}
          technicians={technicians}
          teams={teams}
          busy={false}
          onClose={() => setSelected(null)}
          onAssign={async () => {}}
          onUnassign={async () => {}}
          onEscalate={async () => {}}
        />
      )}
    </div>
  );
}
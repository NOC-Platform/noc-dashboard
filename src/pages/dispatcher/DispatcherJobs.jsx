import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { Search, Clock, AlertTriangle, ArrowUpRight, UserMinus, Users, X } from 'lucide-react';
import DispatcherTicketModal from '../../components/DispatcherTicketModal';
import { assignTicket } from '../../lib/ticketActions';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const REFRESH_MS = 5000;

const ALL_REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern',
  'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah',
  'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'
];

const SEVERITY_COLORS = { disaster: '#EF4444', high: '#F97316', average: '#F59E0B', warning: '#2563EB' };

const VIEWS = [
  { key: 'all', label: 'All', match: () => true },
  { key: 'unassigned', label: 'Unassigned', match: (t) => !t.assigned_technician_id && !t.assigned_team_id },
  { key: 'assigned', label: 'Assigned', match: (t) => !!(t.assigned_technician_id || t.assigned_team_id) },
  { key: 'breached', label: 'SLA breached', match: (t) => !!t.sla_breached },
];

const PRODUCT_LINES = [
  { key: 'all', label: 'All products' },
  { key: 'ftth', label: 'FTTH' },
  { key: 'fttb', label: 'FTTB' },
  { key: 'copper', label: 'Copper' },
  { key: 'radio', label: 'Radio' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'core', label: 'Core' },
  { key: 'ipran', label: 'IPRAN' },
  { key: 'tx', label: 'TX' },
  { key: 'power', label: 'Power' },
  { key: 'other', label: 'Other' },
];

const authConfig = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  timeout: 30000,
});

const timeElapsed = (createdAt) => {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
  if (Number.isNaN(mins)) return 'Unknown';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  return `${Math.floor(mins / 1440)}d ago`;
};

const extractError = (err, fallback) => {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  return fallback;
};

const CONTROL = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const ACTION = 'flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600';

export default function DispatcherJobs() {
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [teams, setTeams] = useState([]);
  const [view, setView] = useState('all');
  const [region, setRegion] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const latestRequest = useRef(0);

  const fetchData = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const [ticketsRes, techRes, teamsRes] = await Promise.all([
        axios.get(`${API_URL}/tickets/`, authConfig()),
        axios.get(`${API_URL}/technicians/`, authConfig()),
        axios.get(`${API_URL}/teams/`, authConfig()).catch(() => ({ data: [] })),
      ]);
      if (request !== latestRequest.current) return;
      setTickets((ticketsRes.data || []).filter((t) => t.status !== 'resolved' && t.status !== 'closed'));
      setTechnicians(techRes.data || []);
      setTeams(teamsRes.data || []);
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

  const runAction = useCallback(
    async (ticketId, action, body = {}) => {
      setBusyId(ticketId);
      setError('');
      try {
        await axios.post(`${API_URL}/tickets/${ticketId}/${action}`, body, authConfig());
        await fetchData();
      } catch (err) {
        console.error(err);
        setError(extractError(err, `Couldn’t ${action} the ticket. Try again.`));
      } finally {
        setBusyId(null);
      }
    },
    [fetchData]
  );

  const handleAssign = useCallback(
    async (ticketId, value) => {
      setBusyId(ticketId);
      setError('');
      try {
        await assignTicket(ticketId, value);
        await fetchData();
      } catch (err) {
        console.error(err);
        setError(extractError(err, 'Couldn’t assign the ticket. Try again.'));
      } finally {
        setBusyId(null);
      }
    },
    [fetchData]
  );

  const selectedTicket = selectedTicketId
    ? tickets.find((t) => String(t.id) === String(selectedTicketId)) || null
    : null;

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-500">Loading jobs…</p>;
  }

  const search = query.trim().toLowerCase();
  const scoped = tickets.filter(
    (t) =>
      (region === 'all' || t.region === region) &&
      (!search || `${t.title} ${t.description}`.toLowerCase().includes(search))
  );
  const rows = scoped.filter(VIEWS.find((v) => v.key === view).match);
  const sortedTechs = [...technicians].sort(
    (a, b) =>
      Number(b.status === 'available') - Number(a.status === 'available') ||
      String(a.name).localeCompare(String(b.name))
  );

  const teamById = new Map(teams.map((tm) => [String(tm.id), tm.name]));

  return (
    <div className="flex h-[calc(100dvh-130px)] min-h-[24rem] flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              aria-pressed={view === v.key}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${view === v.key
                  ? 'bg-white text-blue-600 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
            >
              {v.label} <span className="tabular-nums opacity-70">{scoped.filter(v.match).length}</span>
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {offline && <span role="status" className="text-xs font-medium text-amber-600">Connection lost, retrying</span>}
          <label className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search alerts"
              aria-label="Search alerts"
              className={`${CONTROL} w-52 pl-9`}
            />
          </label>
          <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region" className={CONTROL}>
            <option value="all">All regions</option>
            {ALL_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex shrink-0 items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
          <button onClick={() => setError('')} aria-label="Dismiss error"><X size={16} /></button>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-800">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-xs text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              {['Alert', 'Region', 'Status', 'Assigned to'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
            {rows.length === 0 && (
              <tr><td colSpan={5} className="py-16 text-center text-slate-500">No tickets match these filters.</td></tr>
            )}
            {rows.map((t) => {
              const color = SEVERITY_COLORS[t.severity?.toLowerCase()] || '#94A3B8';
              const tech = t.assigned_technician_id
                ? technicians.find((x) => String(x.id) === String(t.assigned_technician_id))
                : null;
              const teamName = t.assigned_team_id ? teamById.get(String(t.assigned_team_id)) : null;
              const busy = busyId === t.id;
              const isAssigned = !!(t.assigned_technician_id || t.assigned_team_id);
              return (
                <tr
                  key={t.id}
                  onClick={() => setSelectedTicketId(t.id)}
                  className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/40"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="h-10 w-1 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                      <div className="min-w-0 text-left">
                        <span className="block max-w-sm truncate font-medium text-slate-900 dark:text-white">{t.title}</span>
                        <span className="block max-w-sm truncate text-xs text-slate-500">
                          <span className="font-medium text-slate-700 dark:text-slate-300">{t.severity || 'Unknown'}</span> {t.description}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">{t.region || 'No region'}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className="block capitalize text-slate-700 dark:text-slate-200">{t.status?.replace(/_/g, ' ')}</span>
                    <span className="flex items-center gap-1 text-xs text-slate-500"><Clock size={11} /> {timeElapsed(t.created_at)}</span>
                    {t.sla_breached && (
                      <span className="flex items-center gap-1 text-xs font-medium text-red-500"><AlertTriangle size={11} /> SLA breached</span>
                    )}
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    {isAssigned ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
                        {teamName ? (
                          <>
                            <Users size={13} className="text-slate-500" /> {teamName}
                          </>
                        ) : (
                          tech?.name || 'Assigned'
                        )}
                      </span>
                    ) : (
                      <select
                        value=""
                        disabled={busy}
                        onChange={(e) => e.target.value && handleAssign(t.id, e.target.value)}
                        aria-label={`Assign engineer to ${t.title}`}
                        className="w-40 rounded-md bg-blue-600 px-2 py-1.5 text-xs font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-50"
                      >
                        <option value="" disabled>{busy ? 'Working…' : 'Assign…'}</option>
                        {teams.filter((tm) => tm.is_active !== false).length > 0 && (
                          <optgroup label="Teams">
                            {teams
                              .filter((tm) => tm.is_active !== false)
                              .map((tm) => (
                                <option key={tm.id} value={`team:${tm.id}`} className="bg-white text-slate-900">
                                  {tm.name}
                                </option>
                              ))}
                          </optgroup>
                        )}
                        <optgroup label="Engineers">
                          {sortedTechs.map((x) => (
                            <option key={x.id} value={`tech:${x.id}`} className="bg-white text-slate-900">
                              {x.name}{x.status === 'available' ? ' (available)' : ''}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end gap-2">
                      {isAssigned && (
                        <button
                          disabled={busy}
                          onClick={() => runAction(t.id, 'unassign')}
                          className={`${ACTION} text-slate-600 hover:border-red-400 hover:text-red-500 dark:text-slate-300`}
                        >
                          <UserMinus size={13} /> Unassign
                        </button>
                      )}
                      <button
                        disabled={busy}
                        onClick={() => runAction(t.id, 'escalate')}
                        className={`${ACTION} text-amber-600 hover:border-amber-400 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-500/10`}
                      >
                        <ArrowUpRight size={13} /> Escalate
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedTicket && (
        <DispatcherTicketModal
          ticket={selectedTicket}
          technicians={technicians}
          teams={teams}
          busy={busyId === selectedTicket.id}
          onClose={() => setSelectedTicketId(null)}
          onAssign={(id, value) => handleAssign(id, value)}
          onUnassign={(id) => runAction(id, 'unassign')}
          onEscalate={(id) => runAction(id, 'escalate')}
        />
      )}
    </div>
  );
}
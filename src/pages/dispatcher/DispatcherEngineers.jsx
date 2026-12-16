import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Search, Users, UserCheck, Layers, Phone, Mail,
  Crown, ChevronDown, RefreshCw, Wrench, AlertCircle, X, Ban
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const REFRESH_MS = 10000;

const ALL_REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern',
  'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah',
  'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'
];

const ALL_SPECIALTIES = [
  'fiber', 'routing', 'wireless', 'general', 'security',
  'datacenter', 'power', 'transmission', 'customer_premises', 'noc'
];

const STATUS = {
  available: {
    label: 'Available',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30',
  },
  on_job: {
    label: 'On Job',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30',
  },
  offline: {
    label: 'Offline',
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-400 dark:ring-slate-500/30',
  },
};

const STATUS_ORDER = { available: 0, on_job: 1, offline: 2 };

const statusKey = (status) => {
  const s = String(status || '').toLowerCase();
  if (s === 'available') return 'available';
  if (s === 'on_job' || s === 'busy') return 'on_job';
  return 'offline';
};

const lower = (v) => String(v || '').toLowerCase();

const pretty = (s = '') =>
  String(s).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const initialsOf = (name = '') =>
  String(name)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase() || '?';

const specialtyLabel = (s) => (s === 'noc' ? 'NOC' : pretty(s));

const FIELD =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200';

function StatusBadge({ status }) {
  const s = STATUS[statusKey(status)];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${s.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function SuspendedBadge() {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/20 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-500/30">
      <Ban size={11} /> Suspended
    </span>
  );
}

function Avatar({ name, status, size = 'h-9 w-9 text-xs' }) {
  return (
    <span className={`relative flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200 ${size}`}>
      {initialsOf(name)}
      <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${STATUS[statusKey(status)].dot}`} />
    </span>
  );
}

function TeamRows({ team, open, onToggle }) {
  const suspended = team.suspended;
  const leadStatus = suspended ? null : team.active_count > 0 ? 'available' : 'offline';
  return (
    <>
      <tr
        onClick={onToggle}
        className={`cursor-pointer transition ${
          suspended
            ? 'bg-red-50/40 hover:bg-red-50/70 dark:bg-red-500/5 dark:hover:bg-red-500/10'
            : 'bg-violet-50/40 hover:bg-violet-50 dark:bg-violet-500/5 dark:hover:bg-violet-500/10'
        }`}
      >
        <td className="px-4 py-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
              suspended
                ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                : 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
            }`}>
              {initialsOf(team.name)}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap font-semibold text-slate-900 dark:text-white">{team.name}</span>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                  suspended
                    ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                    : 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                }`}>
                  Team
                </span>
              </div>
              <div className="whitespace-nowrap text-xs text-slate-500">
                {team.member_count} member{team.member_count === 1 ? '' : 's'}
                {!suspended && team.active_count > 0 ? ` · ${team.active_count} available` : ''}
                {suspended ? ' · not assignable' : ''}
              </div>
            </div>
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-1.5 whitespace-nowrap text-slate-700 dark:text-slate-200">
            <Crown size={13} className="shrink-0 text-amber-500" />
            {team.lead?.name || 'No lead'}
          </div>
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums">
          {team.lead?.primary_phone ? (
            <a href={`tel:${team.lead.primary_phone}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5 font-medium text-slate-700 hover:text-blue-600 dark:text-slate-200">
              <Phone size={12} className="text-slate-400" /> {team.lead.primary_phone}
            </a>
          ) : (
            <span className="text-slate-400">—</span>
          )}
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">{team.region || '—'}</td>
        <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
          {team.specialty ? specialtyLabel(team.specialty) : '—'}
        </td>
        <td className="px-4 py-3">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggle(); }}
            aria-expanded={open}
            className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            {open ? 'Hide' : 'View'}
            <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </td>
        <td className="px-4 py-3 text-right">
          {suspended ? (
            <SuspendedBadge />
          ) : team.active_count > 0 ? (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {team.active_count} Available
            </span>
          ) : (
            <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-400">
              Standby
            </span>
          )}
        </td>
      </tr>
      {open && (
        <tr className="bg-slate-50/70 dark:bg-slate-800/30">
          <td colSpan={7} className="px-4 py-3 pl-16">
            {team.roster.length === 0 ? (
              <p className="text-xs text-slate-500">No members assigned to this team yet.</p>
            ) : (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {team.roster.map((m, i) => (
                  <li key={m.id ?? `${m.name}-${i}`} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar name={m.name} status={m.status} size="h-7 w-7 text-[10px]" />
                      <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">{m.name}</span>
                    </div>
                    <StatusBadge status={m.status} />
                  </li>
                ))}
              </ul>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

export default function DispatcherEngineers() {
  const [engineers, setEngineers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const inFlight = useRef(false);

  const [tab, setTab] = useState('all'); // 'all' | 'teams' | 'engineers'
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [includeSuspended, setIncludeSuspended] = useState(true);
  const [expandedTeams, setExpandedTeams] = useState({});

  const token = localStorage.getItem('token');

  const fetchDirectory = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRefreshing(true);

    const config = {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 30000,
    };

    try {
      const [techRes, teamsRes] = await Promise.all([
        axios.get(`${API_URL}/technicians/`, config),
        axios.get(`${API_URL}/teams/`, config).catch(() => null),
      ]);

      setEngineers(Array.isArray(techRes.data) ? techRes.data : []);
      if (teamsRes) setTeams(Array.isArray(teamsRes.data) ? teamsRes.data : []);
      setError(teamsRes ? '' : 'Could not refresh teams. Retrying automatically.');
      setLoaded(true);
    } catch (err) {
      console.error('Failed to load directory:', err);
      setError('Could not refresh directory. Retrying automatically.');
    } finally {
      inFlight.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDirectory();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') fetchDirectory();
    }, REFRESH_MS);
    return () => clearInterval(interval);
  }, [fetchDirectory]);

  const techById = useMemo(
    () => new Map(engineers.map((t) => [String(t.id), t])),
    [engineers]
  );

  const normalizedTeams = useMemo(() => {
    const enrich = (person) => {
      if (!person) return person;
      const id = person.id ?? person.technician_id;
      const source = id != null ? techById.get(String(id)) : null;
      return {
        ...person,
        ...(source || {}),
        id: id ?? person.id,
        name: person.name || source?.name || 'Member',
      };
    };

    return teams.map((tm) => {
      const rawMembers = tm.members || tm.team_members || [];
      const memberObjects = rawMembers
        .map((m) => {
          if (typeof m === 'string' || typeof m === 'number') {
            return techById.get(String(m)) || { id: m, name: `Engineer ${m}` };
          }
          if (m?.technician) return enrich(m.technician);
          return enrich(m);
        })
        .filter(Boolean);

      let lead = tm.lead || tm.lead_technician || null;
      if (!lead && tm.lead_technician_id) {
        lead = techById.get(String(tm.lead_technician_id)) || {
          id: tm.lead_technician_id,
          name: tm.lead_name || 'Team Lead',
        };
      } else if (!lead && tm.lead_name) {
        lead = { name: tm.lead_name };
      } else if (lead) {
        lead = enrich(lead);
      }

      const leadIsMember =
        lead?.id && memberObjects.some((m) => String(m.id) === String(lead.id));
      const roster = lead && !leadIsMember ? [enrich(lead), ...memberObjects] : memberObjects;
      const suspended = tm.is_active === false;

      return {
        ...tm,
        suspended,
        lead,
        roster,
        member_objects: memberObjects,
        member_count: Math.max(tm.member_count ?? tm.members_count ?? 0, roster.length),
        active_count: suspended ? 0 : roster.filter((m) => statusKey(m.status) === 'available').length,
      };
    });
  }, [teams, techById]);

  const teamByEngineerId = useMemo(() => {
    const map = new Map();
    normalizedTeams.forEach((tm) => {
      tm.roster.forEach((m) => {
        if (m.id) map.set(String(m.id), tm);
      });
    });
    return map;
  }, [normalizedTeams]);

  const filteredEngineers = useMemo(() => {
    const q = lower(searchTerm.trim());

    return engineers
      .filter((eng) => {
        const teamName = teamByEngineerId.get(String(eng.id))?.name;
        const searchable = [eng.name, eng.email, eng.region, eng.primary_phone, teamName];

        if (q && !searchable.some((v) => lower(v).includes(q))) return false;
        if (regionFilter !== 'all' && eng.region !== regionFilter) return false;
        if (statusFilter !== 'all' && statusKey(eng.status) !== statusFilter) return false;
        if (specialtyFilter !== 'all' && lower(eng.specialty || 'general') !== specialtyFilter) return false;
        return true;
      })
      .sort(
        (a, b) =>
          STATUS_ORDER[statusKey(a.status)] - STATUS_ORDER[statusKey(b.status)] ||
          String(a.name || '').localeCompare(String(b.name || ''))
      );
  }, [engineers, teamByEngineerId, searchTerm, regionFilter, statusFilter, specialtyFilter]);

  const filteredTeams = useMemo(() => {
    const q = lower(searchTerm.trim());

    return normalizedTeams.filter((tm) => {
      if (!includeSuspended && tm.suspended) return false;

      const searchable = [tm.name, tm.region, ...tm.roster.map((m) => m.name)];

      if (q && !searchable.some((v) => lower(v).includes(q))) return false;
      if (regionFilter !== 'all' && tm.region !== regionFilter) return false;
      if (
        specialtyFilter !== 'all' &&
        lower(tm.specialty) !== specialtyFilter &&
        !tm.roster.some((m) => lower(m.specialty) === specialtyFilter)
      ) {
        return false;
      }
      if (statusFilter !== 'all') {
        if (tm.suspended) return false; // suspended teams have no live status
        if (!tm.roster.some((m) => statusKey(m.status) === statusFilter)) return false;
      }
      return true;
    });
  }, [normalizedTeams, searchTerm, regionFilter, specialtyFilter, statusFilter, includeSuspended]);

  const availableCount = useMemo(
    () => engineers.filter((e) => statusKey(e.status) === 'available').length,
    [engineers]
  );

  const activeTeamsCount = useMemo(
    () => normalizedTeams.filter((t) => !t.suspended).length,
    [normalizedTeams]
  );

  const suspendedTeamsCount = useMemo(
    () => normalizedTeams.filter((t) => t.suspended).length,
    [normalizedTeams]
  );

  const hasFilters =
    searchTerm || regionFilter !== 'all' || statusFilter !== 'all' || specialtyFilter !== 'all';

  const clearFilters = () => {
    setSearchTerm('');
    setRegionFilter('all');
    setStatusFilter('all');
    setSpecialtyFilter('all');
  };

  const toggleTeam = (teamId) => {
    setExpandedTeams((prev) => ({ ...prev, [teamId]: !prev[teamId] }));
  };

  const showTeams = tab !== 'engineers' && filteredTeams.length > 0;
  const showEngineers = tab !== 'teams' && filteredEngineers.length > 0;

  const tabs = [
    { key: 'all', label: 'All', count: filteredTeams.length + filteredEngineers.length },
    { key: 'teams', label: 'Teams', count: filteredTeams.length },
    { key: 'engineers', label: 'Engineers', count: filteredEngineers.length },
  ];

  return (
    <div className="flex h-[calc(100vh-130px)] min-h-[28rem] flex-col">
      {error && (
        <div
          role="alert"
          className="mb-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
        >
          <AlertCircle size={14} className="shrink-0" />
          {error}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex shrink-0 flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex self-start rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  aria-pressed={tab === t.key}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    tab === t.key
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                  <span className="text-xs tabular-nums text-slate-400">{t.count}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {refreshing && <RefreshCw size={14} className="animate-spin text-slate-400" />}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Users size={13} /> {engineers.length} Engineers
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                <UserCheck size={13} /> {availableCount} Available
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                <Layers size={13} /> {activeTeamsCount} Teams
              </span>
              {suspendedTeamsCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 dark:bg-red-500/10 dark:text-red-400">
                  <Ban size={13} /> {suspendedTeamsCount} Suspended
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-1 flex-wrap gap-2">
            <div className="relative min-w-[14rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="search"
                aria-label="Search directory"
                placeholder="Search name, email, phone, team or region"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`${FIELD} w-full pl-9`}
              />
            </div>
            <select aria-label="Region" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className={FIELD}>
              <option value="all">All Regions</option>
              {ALL_REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select aria-label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={FIELD}>
              <option value="all">All Statuses</option>
              {Object.entries(STATUS).map(([key, s]) => (
                <option key={key} value={key}>{s.label}</option>
              ))}
            </select>
            <select aria-label="Specialty" value={specialtyFilter} onChange={(e) => setSpecialtyFilter(e.target.value)} className={FIELD}>
              <option value="all">All Specialties</option>
              {ALL_SPECIALTIES.map((s) => (
                <option key={s} value={s}>{specialtyLabel(s)}</option>
              ))}
            </select>

            {suspendedTeamsCount > 0 && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={includeSuspended}
                  onChange={(e) => setIncludeSuspended(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 dark:border-slate-600"
                />
                Show suspended
              </label>
            )}

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 px-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X size={14} /> Clear
              </button>
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          {loading ? (
            <div className="animate-pulse space-y-3 p-4" aria-label="Loading directory">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : (
            <table className="w-full min-w-[60rem] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <tr>
                  {['Name', 'Type / Lead', 'Contact', 'Region', 'Specialty', 'Members / Team'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>
                  ))}
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {!showTeams && !showEngineers && (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-slate-500">
                      {hasFilters
                        ? 'No results match the current filters.'
                        : loaded
                          ? 'No engineers or teams found.'
                          : 'The directory has not loaded yet.'}
                    </td>
                  </tr>
                )}

                {showTeams && filteredTeams.map((tm) => (
                  <TeamRows
                    key={`team-${tm.id}`}
                    team={tm}
                    open={!!expandedTeams[tm.id]}
                    onToggle={() => toggleTeam(tm.id)}
                  />
                ))}

                {showEngineers && filteredEngineers.map((eng) => {
                  const teamOf = teamByEngineerId.get(String(eng.id));
                  const isLead = teamOf?.lead?.id && String(teamOf.lead.id) === String(eng.id);
                  return (
                    <tr key={eng.id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={eng.name} status={eng.status} />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-white">{eng.name}</div>
                            {eng.email ? (
                              <a href={`mailto:${eng.email}`} className="flex items-center gap-1 text-xs text-slate-500 hover:text-blue-600">
                                <Mail size={11} /> {eng.email}
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">No email</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <Wrench size={10} /> Engineer
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums">
                        {eng.primary_phone ? (
                          <a href={`tel:${eng.primary_phone}`} className="flex items-center gap-1.5 font-medium text-slate-700 hover:text-blue-600 dark:text-slate-200">
                            <Phone size={12} className="text-slate-400" /> {eng.primary_phone}
                          </a>
                        ) : (
                          <span className="text-slate-400">N/A</span>
                        )}
                        {eng.secondary_phone && (
                          <a href={`tel:${eng.secondary_phone}`} className="mt-0.5 block pl-[18px] text-slate-500 hover:text-blue-600">
                            {eng.secondary_phone}
                          </a>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                        {eng.region || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                        {specialtyLabel(eng.specialty || 'general')}
                      </td>
                      <td className="px-4 py-3">
                        {teamOf ? (
                          <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                            {isLead && <Crown size={12} className="text-amber-500" aria-label="Team lead" />}
                            {teamOf.name}
                            {teamOf.suspended && (
                              <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-700 dark:bg-red-500/20 dark:text-red-300">
                                Suspended
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <StatusBadge status={eng.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
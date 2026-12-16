import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Search, Users, UserCheck, UserX, Layers, MapPin, Phone, Mail,
  Crown, ChevronDown, RefreshCw, Wrench, AlertCircle, X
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

function Avatar({ name, status, size = 'h-9 w-9 text-xs' }) {
  return (
    <span className={`relative flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200 ${size}`}>
      {initialsOf(name)}
      <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${STATUS[statusKey(status)].dot}`} />
    </span>
  );
}

function StatCard({ icon: Icon, label, value, tone, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-center gap-3 rounded-xl border bg-white p-3 text-left shadow-sm transition hover:border-blue-300 hover:shadow dark:bg-slate-900 dark:hover:border-blue-500/50 ${
        active
          ? 'border-blue-500 ring-2 ring-blue-500/20'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone}`}>
        <Icon size={18} />
      </span>
      <span>
        <span className="block text-2xl font-semibold leading-tight tabular-nums text-slate-900 dark:text-white">
          {value}
        </span>
        <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      </span>
    </button>
  );
}

function SectionTitle({ children, count }) {
  return (
    <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
      {children}
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        {count}
      </span>
    </h2>
  );
}

function TeamCard({ team, open, onToggle }) {
  const total = Math.max(team.roster.length, 1);
  const percent = Math.round((team.active_count / total) * 100);
  const membersId = `team-members-${team.id}`;

  return (
    <article className="rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-slate-900 dark:text-white">{team.name}</h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
              <MapPin size={12} /> {team.region || 'No region'}
            </p>
          </div>
          {team.specialty && (
            <span className="shrink-0 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
              {pretty(team.specialty)}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <Crown size={13} className="shrink-0 text-amber-500" />
          <span className="truncate">{team.lead?.name || 'No lead assigned'}</span>
          {team.lead?.primary_phone && (
            <a
              href={`tel:${team.lead.primary_phone}`}
              className="ml-auto inline-flex shrink-0 items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              <Phone size={12} /> Call lead
            </a>
          )}
        </div>

        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs text-slate-500">
            <span>
              {team.member_count} member{team.member_count === 1 ? '' : 's'}
            </span>
            <span className="tabular-nums">{team.active_count} available</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={membersId}
        className="flex w-full items-center justify-center gap-1 border-t border-slate-100 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:hover:bg-slate-800/50 dark:hover:text-white"
      >
        {open ? 'Hide members' : 'View members'}
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <ul id={membersId} className="divide-y divide-slate-100 border-t border-slate-100 px-4 dark:divide-slate-800 dark:border-slate-800">
          {team.member_objects.length === 0 && (
            <li className="py-3 text-xs text-slate-500">No members assigned to this team yet.</li>
          )}
          {team.member_objects.map((m, i) => (
            <li key={m.id ?? `${m.name}-${i}`} className="flex items-center justify-between gap-2 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <Avatar name={m.name} status={m.status} size="h-7 w-7 text-[10px]" />
                <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">{m.name}</span>
              </div>
              <StatusBadge status={m.status} />
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export default function DispatcherEngineers() {
  const [engineers, setEngineers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const inFlight = useRef(false);

  const [tab, setTab] = useState('all'); // 'all' | 'teams' | 'engineers'
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [expandedTeams, setExpandedTeams] = useState({});

  const token = localStorage.getItem('token');

  const fetchDirectory = useCallback(async () => {
    // Skip if the previous request is still running (slow or cold-starting server)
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
      // If only the teams request fails, keep the teams already on screen
      if (teamsRes) setTeams(Array.isArray(teamsRes.data) ? teamsRes.data : []);
      setError(teamsRes ? '' : 'Could not refresh teams. Retrying automatically.');
      setLastUpdated(new Date());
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
    return teams.map((tm) => {
      const rawMembers = tm.members || tm.team_members || [];
      const memberObjects = rawMembers
        .map((m) => {
          if (typeof m === 'string' || typeof m === 'number') {
            return techById.get(String(m)) || { id: m, name: `Engineer ${m}` };
          }
          if (m?.technician) {
            return { ...m.technician, ...techById.get(String(m.technician.id)) };
          }
          if (m?.technician_id) {
            const tech = techById.get(String(m.technician_id));
            return {
              ...tech,
              id: m.technician_id,
              name: m.name || m.technician_name || tech?.name || 'Member',
            };
          }
          return m;
        })
        .filter(Boolean);

      let lead = tm.lead || tm.lead_technician || null;
      if (lead?.id) {
        lead = { ...lead, ...techById.get(String(lead.id)) };
      } else if (!lead && tm.lead_technician_id) {
        lead = techById.get(String(tm.lead_technician_id)) || {
          id: tm.lead_technician_id,
          name: tm.lead_name || 'Team Lead',
        };
      } else if (!lead && tm.lead_name) {
        lead = { name: tm.lead_name };
      }

      // Lead plus members, counting the lead once if also listed as a member
      const leadIsMember =
        lead?.id && memberObjects.some((m) => String(m.id) === String(lead.id));
      const roster = lead && !leadIsMember ? [lead, ...memberObjects] : memberObjects;

      return {
        ...tm,
        lead,
        roster,
        member_objects: memberObjects,
        member_count: tm.member_count ?? tm.members_count ?? memberObjects.length,
        active_count: roster.filter((m) => statusKey(m.status) === 'available').length,
      };
    });
  }, [teams, techById]);

  // Find which team an engineer belongs to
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
      if (statusFilter !== 'all' && !tm.roster.some((m) => statusKey(m.status) === statusFilter)) {
        return false;
      }
      return true;
    });
  }, [normalizedTeams, searchTerm, regionFilter, specialtyFilter, statusFilter]);

  const counts = useMemo(() => {
    const result = { available: 0, on_job: 0, offline: 0 };
    engineers.forEach((e) => {
      result[statusKey(e.status)] += 1;
    });
    return result;
  }, [engineers]);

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

  const toggleStatus = (key) => setStatusFilter((prev) => (prev === key ? 'all' : key));

  const showTeams = tab !== 'engineers' && filteredTeams.length > 0;
  const showEngineers = tab !== 'teams' && filteredEngineers.length > 0;

  const tabs = [
    { key: 'all', label: 'All', count: filteredTeams.length + filteredEngineers.length },
    { key: 'teams', label: 'Teams', count: filteredTeams.length },
    { key: 'engineers', label: 'Engineers', count: filteredEngineers.length },
  ];

  return (
    <div className="flex h-[calc(100vh-130px)] min-h-[28rem] flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Field Directory
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Engineers and teams across all regions
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs tabular-nums text-slate-500">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            type="button"
            onClick={fetchDirectory}
            disabled={refreshing}
            className={`${FIELD} inline-flex items-center gap-2 font-medium disabled:opacity-60`}
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
        >
          <AlertCircle size={16} className="shrink-0" />
          {error}
        </div>
      )}

      {/* Summary cards (click a status to filter) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={Users} label="Total engineers" value={engineers.length}
          tone="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
          active={false} onClick={() => setStatusFilter('all')}
        />
        <StatCard
          icon={UserCheck} label="Available" value={counts.available}
          tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
          active={statusFilter === 'available'} onClick={() => toggleStatus('available')}
        />
        <StatCard
          icon={Wrench} label="On job" value={counts.on_job}
          tone="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
          active={statusFilter === 'on_job'} onClick={() => toggleStatus('on_job')}
        />
        <StatCard
          icon={UserX} label="Offline" value={counts.offline}
          tone="bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
          active={statusFilter === 'offline'} onClick={() => toggleStatus('offline')}
        />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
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
              <option key={s} value={s}>{s === 'noc' ? 'NOC' : pretty(s)}</option>
            ))}
          </select>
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

      {/* Results */}
      <div className="min-h-0 flex-1 space-y-5 overflow-auto pb-1">
        {loading ? (
          <div className="animate-pulse space-y-3" aria-label="Loading directory">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : (
          <>
            {!showTeams && !showEngineers && (
              <div className="rounded-xl border border-dashed border-slate-300 py-16 text-center dark:border-slate-700">
                <Users size={28} className="mx-auto mb-2 text-slate-400" />
                <p className="text-sm text-slate-500">
                  {hasFilters
                    ? 'No results match the current filters.'
                    : !lastUpdated
                      ? 'The directory has not loaded yet.'
                      : 'Nothing to show here yet.'}
                </p>
                {hasFilters && (
                  <button type="button" onClick={clearFilters} className="mt-2 text-sm font-medium text-blue-600 hover:underline">
                    Clear filters
                  </button>
                )}
              </div>
            )}

            {showTeams && (
              <section className="space-y-3">
                <SectionTitle count={filteredTeams.length}>
                  <Layers size={15} className="text-slate-400" /> Teams
                </SectionTitle>
                <div className="grid items-start gap-3 md:grid-cols-2 2xl:grid-cols-3">
                  {filteredTeams.map((tm) => (
                    <TeamCard
                      key={tm.id}
                      team={tm}
                      open={!!expandedTeams[tm.id]}
                      onToggle={() => toggleTeam(tm.id)}
                    />
                  ))}
                </div>
              </section>
            )}

            {showEngineers && (
              <section className="space-y-3">
                <SectionTitle count={filteredEngineers.length}>
                  <Wrench size={15} className="text-slate-400" /> Engineers
                </SectionTitle>
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <table className="w-full min-w-[48rem] text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                      <tr>
                        {['Engineer', 'Phone', 'Region', 'Specialty', 'Team', 'Status'].map((h) => (
                          <th key={h} scope="col" className="px-4 py-2.5 font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredEngineers.map((eng) => {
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
                              {eng.specialty === 'noc' ? 'NOC' : pretty(eng.specialty || 'general')}
                            </td>
                            <td className="px-4 py-3">
                              {teamOf ? (
                                <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                                  {isLead && <Crown size={12} className="text-amber-500" aria-label="Team lead" />}
                                  {teamOf.name}
                                </span>
                              ) : (
                                <span className="text-slate-400">Unassigned</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={eng.status} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

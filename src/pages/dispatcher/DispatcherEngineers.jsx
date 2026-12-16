import { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import {
  Search,
  Users,
  UserCheck,
  Briefcase,
  Layers,
  MapPin,
  Phone,
  Mail,
  Crown,
  ChevronDown,
  RefreshCw,
  Wrench,
  AlertCircle,
  X,
  SearchX,
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const REFRESH_MS = 10000;

const ALL_REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern',
  'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah',
  'Upper East', 'Upper West', 'Volta', 'Western', 'Western North',
];

const ALL_SPECIALTIES = [
  'fiber', 'routing', 'wireless', 'general', 'security',
  'datacenter', 'power', 'transmission', 'customer_premises', 'noc',
];

const pretty = (s = '') =>
  String(s).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/* ---------- Status ---------- */

const STATUS_META = {
  available: {
    label: 'Available',
    dot: 'bg-emerald-500',
    badge:
      'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-400/20',
  },
  on_job: {
    label: 'On job',
    dot: 'bg-amber-500',
    badge:
      'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-400/20',
  },
  offline: {
    label: 'Offline',
    dot: 'bg-gray-400',
    badge:
      'bg-gray-100 text-gray-600 ring-gray-500/20 dark:bg-gray-500/10 dark:text-gray-400 dark:ring-gray-400/20',
  },
};
STATUS_META.busy = STATUS_META.on_job;

const getStatus = (status) => {
  const key = String(status || 'offline').toLowerCase();
  return STATUS_META[key] || { ...STATUS_META.offline, label: pretty(key) };
};

function StatusBadge({ status }) {
  const meta = getStatus(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

/* ---------- Avatar ---------- */

const AVATAR_TONES = [
  'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
  'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
];

const toneFor = (name = '') => {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) % AVATAR_TONES.length;
  return AVATAR_TONES[h];
};

const initialsOf = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

function Avatar({ name, size = 'md', ring = false }) {
  const sizes = {
    sm: 'h-6 w-6 text-[10px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-11 w-11 text-sm',
  };
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${sizes[size]} ${toneFor(
        name
      )} ${ring ? 'ring-2 ring-white dark:ring-gray-800' : ''}`}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}

/* ---------- Small building blocks ---------- */

function FilterSelect({ value, onChange, label, children }) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={onChange}
        className="h-10 w-full appearance-none rounded-lg border border-gray-200 bg-white pl-3 pr-9 text-sm text-gray-900 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 dark:border-gray-700 dark:bg-gray-900 dark:text-white md:w-40"
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
      />
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>
        <Icon size={17} />
      </span>
      <div>
        <p className="text-xl font-semibold leading-none tabular-nums text-gray-900 dark:text-white">
          {value}
        </p>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{label}</p>
      </div>
    </div>
  );
}

function SectionHeading({ icon: Icon, title, count }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <Icon size={16} className="text-gray-400" />
      <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium tabular-nums text-gray-600 dark:bg-gray-700/60 dark:text-gray-300">
        {count}
      </span>
    </div>
  );
}

function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-gray-200 px-6 py-10 text-center dark:border-gray-700">
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-gray-700/60 dark:text-gray-500">
        <Icon size={20} />
      </span>
      <p className="text-sm font-medium text-gray-900 dark:text-white">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">{hint}</p>}
      {action}
    </div>
  );
}

/* ---------- Page ---------- */

export default function DispatcherEngineers() {
  const [engineers, setEngineers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [tab, setTab] = useState('all'); // 'all' | 'engineers' | 'teams'
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [expandedTeams, setExpandedTeams] = useState({});

  const token = localStorage.getItem('token');

  const authConfig = useMemo(
    () => ({
      headers: { Authorization: `Bearer ${token}` },
      timeout: 30000,
    }),
    [token]
  );

  const fetchDirectory = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      try {
        const [techRes, teamsRes] = await Promise.all([
          axios.get(`${API_URL}/technicians/`, authConfig),
          axios.get(`${API_URL}/teams/`, authConfig).catch(() => ({ data: [] })),
        ]);

        setEngineers(Array.isArray(techRes.data) ? techRes.data : []);
        setTeams(Array.isArray(teamsRes.data) ? teamsRes.data : []);
        setError('');
      } catch (err) {
        console.error('Failed to load directory:', err);
        const status = err.response?.status;
        setError(
          status === 401 || status === 403
            ? 'Your session has expired. Please sign in again.'
            : status
            ? `Server returned an error (${status}). Retrying automatically.`
            : 'Cannot reach the server. Retrying automatically.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authConfig]
  );

  useEffect(() => {
    fetchDirectory(false);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') fetchDirectory(true);
    }, REFRESH_MS);
    return () => clearInterval(interval);
  }, [fetchDirectory]);

  // Fast lookup map
  const techById = useMemo(
    () => new Map(engineers.map((t) => [String(t.id), t])),
    [engineers]
  );

  // Normalize teams so lead + member details resolve even if the API returns IDs only
  const normalizedTeams = useMemo(() => {
    return teams.map((tm) => {
      const rawMembers = tm.members || tm.team_members || [];
      const memberObjects = rawMembers
        .map((m) => {
          if (typeof m === 'string' || typeof m === 'number') {
            return techById.get(String(m)) || { id: m, name: `Engineer ${m}` };
          }
          if (m?.technician) return m.technician;
          if (m?.technician_id) {
            return {
              ...(techById.get(String(m.technician_id)) || {}),
              id: m.technician_id,
              name:
                m.name ||
                m.technician_name ||
                techById.get(String(m.technician_id))?.name ||
                'Member',
            };
          }
          return m;
        })
        .filter(Boolean);

      let lead = tm.lead || tm.lead_technician || null;
      if (!lead && tm.lead_technician_id) {
        lead =
          techById.get(String(tm.lead_technician_id)) || {
            id: tm.lead_technician_id,
            name: tm.lead_name || 'Team Lead',
          };
      } else if (!lead && tm.lead_name) {
        lead = { name: tm.lead_name };
      }

      // Full roster: the lead is part of the team, so include them once
      const leadInMembers =
        lead &&
        memberObjects.some(
          (m) => (lead.id != null && String(m.id) === String(lead.id)) || m.name === lead.name
        );
      const roster = lead && !leadInMembers ? [lead, ...memberObjects] : memberObjects;

      const apiCount = tm.member_count ?? tm.members_count ?? 0;
      const memberCount = Math.max(apiCount, roster.length);

      return {
        ...tm,
        member_count: memberCount,
        member_objects: memberObjects,
        roster,
        lead,
      };
    });
  }, [teams, techById]);

  // Engineer id -> team (by lead or membership), built once instead of per row
  const teamByEngineerId = useMemo(() => {
    const map = new Map();
    normalizedTeams.forEach((tm) => {
      if (tm.lead?.id != null) map.set(String(tm.lead.id), tm);
      tm.member_objects.forEach((m) => {
        if (m?.id != null && !map.has(String(m.id))) map.set(String(m.id), tm);
      });
    });
    return map;
  }, [normalizedTeams]);

  // Engineer-level filtering
  const filteredEngineers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    return engineers.filter((eng) => {
      const name = String(eng.name || '').toLowerCase();
      const email = String(eng.email || '').toLowerCase();
      const region = String(eng.region || '').toLowerCase();

      if (q && !name.includes(q) && !email.includes(q) && !region.includes(q)) return false;
      if (regionFilter !== 'all' && eng.region !== regionFilter) return false;
      if (statusFilter !== 'all' && String(eng.status || '').toLowerCase() !== statusFilter) {
        return false;
      }
      if (
        specialtyFilter !== 'all' &&
        String(eng.specialty || '').toLowerCase() !== specialtyFilter
      ) {
        return false;
      }
      return true;
    });
  }, [engineers, searchTerm, regionFilter, statusFilter, specialtyFilter]);

  // Team-level filtering
  const filteredTeams = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    return normalizedTeams.filter((tm) => {
      const teamName = String(tm.name || '').toLowerCase();
      const teamRegion = String(tm.region || '').toLowerCase();
      const teamSpec = String(tm.specialty || '').toLowerCase();
      const leadName = String(tm.lead?.name || '').toLowerCase();
      const memberMatches = tm.member_objects.some((m) =>
        String(m.name || '').toLowerCase().includes(q)
      );

      if (
        q &&
        !teamName.includes(q) &&
        !teamRegion.includes(q) &&
        !leadName.includes(q) &&
        !memberMatches
      ) {
        return false;
      }

      if (regionFilter !== 'all' && tm.region !== regionFilter) return false;

      if (specialtyFilter !== 'all') {
        const teamMatchesSpec = teamSpec === specialtyFilter;
        const memberMatchesSpec = tm.member_objects.some(
          (m) => String(m.specialty || '').toLowerCase() === specialtyFilter
        );
        if (!teamMatchesSpec && !memberMatchesSpec) return false;
      }

      if (statusFilter !== 'all') {
        const leadStatus = String(tm.lead?.status || '').toLowerCase();
        const memberStatus = tm.member_objects.some(
          (m) => String(m.status || '').toLowerCase() === statusFilter
        );
        if (leadStatus !== statusFilter && !memberStatus) return false;
      }

      return true;
    });
  }, [normalizedTeams, searchTerm, regionFilter, specialtyFilter, statusFilter]);

  const statusCount = useCallback(
    (key) =>
      engineers.filter((e) => {
        const s = String(e.status || '').toLowerCase();
        return key === 'on_job' ? s === 'on_job' || s === 'busy' : s === key;
      }).length,
    [engineers]
  );

  const availableCount = statusCount('available');
  const onJobCount = statusCount('on_job');

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    regionFilter !== 'all' ||
    statusFilter !== 'all' ||
    specialtyFilter !== 'all';

  const clearFilters = () => {
    setSearchTerm('');
    setRegionFilter('all');
    setStatusFilter('all');
    setSpecialtyFilter('all');
  };

  const toggleTeam = (teamId) => {
    setExpandedTeams((prev) => ({ ...prev, [teamId]: !prev[teamId] }));
  };

  const showEngineers = tab === 'all' || tab === 'engineers';
  const showTeams = tab === 'all' || tab === 'teams';

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'engineers', label: 'Engineers', count: engineers.length },
    { key: 'teams', label: 'Teams', count: normalizedTeams.length },
  ];

  return (
    <div className="flex h-[calc(100vh-130px)] min-h-[28rem] flex-col">
      {/* Header */}
      <div className="mb-5 flex shrink-0 flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white md:text-3xl">
            Engineers &amp; teams
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Find field engineers, check who is available, and see how teams are staffed.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {refreshing && (
            <RefreshCw size={14} className="animate-spin text-gray-400" aria-label="Refreshing" />
          )}
          <div className="grid grid-cols-2 divide-x divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-4">
            <Stat
              icon={Users}
              label="Engineers"
              value={engineers.length}
              tone="bg-gray-100 text-gray-600 dark:bg-gray-700/60 dark:text-gray-300"
            />
            <Stat
              icon={UserCheck}
              label="Available"
              value={availableCount}
              tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
            />
            <Stat
              icon={Briefcase}
              label="On job"
              value={onJobCount}
              tone="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
            />
            <Stat
              icon={Layers}
              label={normalizedTeams.length === 1 ? 'Team' : 'Teams'}
              value={normalizedTeams.length}
              tone="bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300"
            />
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex shrink-0 items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
        >
          <AlertCircle size={16} className="shrink-0" />
          {error}
        </div>
      )}

      {/* Main card */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        {/* Tabs + filters */}
        <div className="flex shrink-0 flex-col gap-3 border-b border-gray-200 p-4 dark:border-gray-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Directory view"
              className="inline-flex rounded-lg bg-gray-100 p-1 dark:bg-gray-900"
            >
              {tabs.map((item) => (
                <button
                  key={item.key}
                  role="tab"
                  aria-selected={tab === item.key}
                  onClick={() => setTab(item.key)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                    tab === item.key
                      ? 'bg-white text-violet-700 shadow-sm dark:bg-gray-700 dark:text-white'
                      : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.count !== undefined && (
                    <span className="rounded-full bg-black/5 px-1.5 py-0.5 text-[11px] tabular-nums dark:bg-white/10">
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium text-violet-600 hover:bg-violet-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-violet-300 dark:hover:bg-violet-500/10"
              >
                <X size={14} />
                Clear filters
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2 md:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={16}
              />
              <input
                type="search"
                aria-label="Search directory"
                placeholder={
                  tab === 'teams'
                    ? 'Search teams, leads, or members'
                    : 'Search by name, email, or region'
                }
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-500"
              />
            </div>
            <FilterSelect
              label="Filter by region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
            >
              <option value="all">All regions</option>
              {ALL_REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect
              label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="available">Available</option>
              <option value="on_job">On job</option>
              <option value="offline">Offline</option>
            </FilterSelect>
            <FilterSelect
              label="Filter by specialty"
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
            >
              <option value="all">All specialties</option>
              {ALL_SPECIALTIES.map((s) => (
                <option key={s} value={s}>
                  {pretty(s)}
                </option>
              ))}
            </FilterSelect>
          </div>
        </div>

        {/* Content */}
        <div className="min-h-0 flex-1 space-y-8 overflow-auto p-4">
          {loading ? (
            <div className="animate-pulse space-y-3" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-lg bg-gray-100 dark:bg-gray-700/50" />
              ))}
            </div>
          ) : (
            <>
              {/* TEAMS */}
              {showTeams && (
                <section>
                  <SectionHeading icon={Layers} title="Teams" count={filteredTeams.length} />

                  {filteredTeams.length === 0 ? (
                    <EmptyState
                      icon={normalizedTeams.length === 0 ? Layers : SearchX}
                      title={
                        normalizedTeams.length === 0
                          ? 'No teams yet'
                          : 'No teams match your filters'
                      }
                      hint={
                        normalizedTeams.length === 0
                          ? 'Teams will appear here once they are created.'
                          : 'Try a different search, or clear the filters.'
                      }
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                      {filteredTeams.map((tm) => {
                        const isOpen = !!expandedTeams[tm.id];
                        const canExpand = tm.roster.length > 0;

                        return (
                          <article
                            key={tm.id}
                            className="rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800/80"
                          >
                            <div className="p-4">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-sm font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                                    {initialsOf(tm.name)}
                                  </span>
                                  <div className="min-w-0">
                                    <h3 className="truncate text-base font-semibold text-gray-900 dark:text-white">
                                      {tm.name}
                                    </h3>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                      {tm.region && (
                                        <span className="inline-flex items-center gap-1">
                                          <MapPin size={12} />
                                          {tm.region}
                                        </span>
                                      )}
                                      <span>
                                        {tm.member_count} member{tm.member_count === 1 ? '' : 's'}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {tm.specialty && (
                                  <span className="shrink-0 rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                                    {pretty(tm.specialty)}
                                  </span>
                                )}
                              </div>

                              {/* Lead */}
                              <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2.5 dark:bg-gray-900/50">
                                <div className="flex min-w-0 items-center gap-2.5">
                                  {tm.lead?.name ? (
                                    <Avatar name={tm.lead.name} size="sm" />
                                  ) : (
                                    <Crown size={14} className="text-amber-500" />
                                  )}
                                  <div className="min-w-0">
                                    <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                                      <Crown size={11} className="text-amber-500" />
                                      Team lead
                                    </p>
                                    <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                                      {tm.lead?.name || 'Unassigned'}
                                    </p>
                                  </div>
                                </div>
                                {tm.lead?.status && <StatusBadge status={tm.lead.status} />}
                              </div>

                              {/* Members summary + toggle */}
                              <div className="mt-4 flex items-center justify-between">
                                <div className="flex items-center">
                                  {tm.roster.length > 0 ? (
                                    <div className="flex -space-x-2">
                                      {tm.roster.slice(0, 4).map((m, i) => (
                                        <Avatar
                                          key={m.id ?? `${m.name}-${i}`}
                                          name={m.name}
                                          size="sm"
                                          ring
                                        />
                                      ))}
                                      {tm.roster.length > 4 && (
                                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-[10px] font-semibold text-gray-600 ring-2 ring-white dark:bg-gray-700 dark:text-gray-300 dark:ring-gray-800">
                                          +{tm.roster.length - 4}
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                      No members yet
                                    </span>
                                  )}
                                </div>

                                {canExpand && (
                                  <button
                                    onClick={() => toggleTeam(tm.id)}
                                    aria-expanded={isOpen}
                                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-violet-600 hover:bg-violet-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-violet-300 dark:hover:bg-violet-500/10"
                                  >
                                    {isOpen ? 'Hide members' : 'View members'}
                                    <ChevronDown
                                      size={15}
                                      className={`transition-transform duration-200 ${
                                        isOpen ? 'rotate-180' : ''
                                      }`}
                                    />
                                  </button>
                                )}
                              </div>

                              {/* Members list */}
                              <div
                                className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                                  isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                                }`}
                              >
                                <div className="min-h-0 overflow-hidden">
                                  <ul className="mt-3 divide-y divide-gray-100 rounded-lg border border-gray-100 dark:divide-gray-700/60 dark:border-gray-700/60">
                                    {tm.roster.map((m, i) => {
                                      const isLead =
                                        tm.lead &&
                                        ((tm.lead.id != null && String(tm.lead.id) === String(m.id)) ||
                                          (!tm.lead.id && tm.lead.name === m.name));
                                      return (
                                        <li
                                          key={m.id ?? `${m.name}-${i}`}
                                          className="flex items-center justify-between gap-3 px-3 py-2.5"
                                        >
                                          <div className="flex min-w-0 items-center gap-2.5">
                                            <Avatar name={m.name} size="sm" />
                                            <span className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                                              {m.name}
                                            </span>
                                            {isLead && (
                                              <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
                                                Lead
                                              </span>
                                            )}
                                          </div>
                                          {m.status && <StatusBadge status={m.status} />}
                                        </li>
                                      );
                                    })}
                                  </ul>
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* ENGINEERS */}
              {showEngineers && (
                <section>
                  <SectionHeading
                    icon={Wrench}
                    title="Engineers"
                    count={filteredEngineers.length}
                  />

                  {filteredEngineers.length === 0 ? (
                    <EmptyState
                      icon={engineers.length === 0 ? Users : SearchX}
                      title={
                        engineers.length === 0
                          ? 'No engineers found'
                          : 'No engineers match your filters'
                      }
                      hint={
                        engineers.length === 0
                          ? 'Engineers will appear here once they are added.'
                          : 'Try a different search, or clear the filters.'
                      }
                      action={
                        engineers.length > 0 && hasActiveFilters ? (
                          <button
                            onClick={clearFilters}
                            className="mt-4 rounded-lg px-3 py-1.5 text-sm font-medium text-violet-600 hover:bg-violet-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-violet-300 dark:hover:bg-violet-500/10"
                          >
                            Clear filters
                          </button>
                        ) : null
                      }
                    />
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[820px] text-left text-sm">
                          <thead className="bg-gray-50 text-xs font-medium text-gray-500 dark:bg-gray-900/60 dark:text-gray-400">
                            <tr>
                              <th scope="col" className="px-4 py-3 font-medium">Engineer</th>
                              <th scope="col" className="px-4 py-3 font-medium">Contact</th>
                              <th scope="col" className="px-4 py-3 font-medium">Region</th>
                              <th scope="col" className="px-4 py-3 font-medium">Specialty</th>
                              <th scope="col" className="px-4 py-3 font-medium">Team</th>
                              <th scope="col" className="px-4 py-3 font-medium">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                            {filteredEngineers.map((eng) => {
                              const teamOf = teamByEngineerId.get(String(eng.id)) || null;

                              return (
                                <tr
                                  key={eng.id}
                                  className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/30"
                                >
                                  <td className="px-4 py-3.5">
                                    <div className="flex items-center gap-3">
                                      <Avatar name={eng.name} />
                                      <div className="min-w-0">
                                        <p className="truncate font-medium text-gray-900 dark:text-white">
                                          {eng.name}
                                        </p>
                                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-500 dark:text-gray-400">
                                          <Mail size={11} className="shrink-0" />
                                          {eng.email ? (
                                            <a
                                              href={`mailto:${eng.email}`}
                                              className="truncate hover:text-violet-600 hover:underline dark:hover:text-violet-300"
                                            >
                                              {eng.email}
                                            </a>
                                          ) : (
                                            'No email'
                                          )}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3.5 text-sm text-gray-700 dark:text-gray-300">
                                    <div className="flex items-center gap-1.5">
                                      <Phone size={12} className="shrink-0 text-gray-400" />
                                      {eng.primary_phone ? (
                                        <a
                                          href={`tel:${eng.primary_phone}`}
                                          className="tabular-nums hover:text-violet-600 hover:underline dark:hover:text-violet-300"
                                        >
                                          {eng.primary_phone}
                                        </a>
                                      ) : (
                                        <span className="text-gray-400">N/A</span>
                                      )}
                                    </div>
                                    {eng.secondary_phone && (
                                      <div className="mt-0.5 pl-[18px] text-xs tabular-nums text-gray-400">
                                        {eng.secondary_phone}
                                      </div>
                                    )}
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-3.5 text-gray-600 dark:text-gray-400">
                                    {eng.region ? (
                                      <span className="inline-flex items-center gap-1.5">
                                        <MapPin size={12} className="text-gray-400" />
                                        {eng.region}
                                      </span>
                                    ) : (
                                      '—'
                                    )}
                                  </td>
                                  <td className="px-4 py-3.5">
                                    <span className="inline-flex rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                                      {pretty(eng.specialty || 'general')}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3.5">
                                    {teamOf ? (
                                      <span className="inline-flex items-center gap-1.5 rounded-md bg-violet-50 px-2 py-1 text-xs font-medium text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                                        <Layers size={12} />
                                        {teamOf.name}
                                      </span>
                                    ) : (
                                      <span className="text-xs text-gray-400">Unassigned</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3.5">
                                    <StatusBadge status={eng.status || 'offline'} />
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

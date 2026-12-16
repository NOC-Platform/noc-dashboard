import { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import {
  Search, Users, UserCheck, Layers, MapPin, Phone, Mail,
  Crown, ChevronDown, ChevronRight, RefreshCw, Wrench, AlertCircle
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

const pretty = (s = '') => String(s).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const statusBadgeClass = (status) => {
  const s = String(status || '').toLowerCase();
  if (s === 'available') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400';
  if (s === 'on_job' || s === 'busy') return 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400';
  return 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400';
};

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

  const fetchDirectory = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError('');

    try {
      const [techRes, teamsRes] = await Promise.all([
        axios.get(`${API_URL}/technicians/`, authConfig),
        axios.get(`${API_URL}/teams/`, authConfig).catch(() => ({ data: [] })),
      ]);

      const techList = Array.isArray(techRes.data) ? techRes.data : [];
      const teamList = Array.isArray(teamsRes.data) ? teamsRes.data : [];

      setEngineers(techList);
      setTeams(teamList);
    } catch (err) {
      console.error('Failed to load directory:', err);
      setError('Could not refresh directory. Retrying automatically.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authConfig]);

  useEffect(() => {
    fetchDirectory(false);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') fetchDirectory(true);
    }, REFRESH_MS);
    return () => clearInterval(interval);
  }, [fetchDirectory]);

  // Fast lookup maps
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
              name: m.name || m.technician_name || techById.get(String(m.technician_id))?.name || 'Member',
            };
          }
          return m;
        })
        .filter(Boolean);

      // If API gives member_count but no member array, fill placeholders
      const memberCount =
        tm.member_count ??
        tm.members_count ??
        (memberObjects.length > 0 ? memberObjects.length : 0);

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

      return {
        ...tm,
        member_count: memberCount,
        member_objects: memberObjects,
        lead,
      };
    });
  }, [teams, techById]);

  // Engineer-level filtering
  const filteredEngineers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    return engineers.filter((eng) => {
      const name = String(eng.name || '').toLowerCase();
      const email = String(eng.email || '').toLowerCase();
      const region = String(eng.region || '').toLowerCase();

      if (q && !name.includes(q) && !email.includes(q) && !region.includes(q)) {
        return false;
      }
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

  const availableCount = useMemo(
    () => engineers.filter((e) => String(e.status || '').toLowerCase() === 'available').length,
    [engineers]
  );

  const toggleTeam = (teamId) => {
    setExpandedTeams((prev) => ({ ...prev, [teamId]: !prev[teamId] }));
  };

  const showEngineers = tab === 'all' || tab === 'engineers';
  const showTeams = tab === 'all' || tab === 'teams';

  return (
    <div className="flex flex-col h-[calc(100vh-130px)] min-h-[28rem]">
      {/* Header */}
      <div className="mb-4 shrink-0 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
            Engineer &amp; Team Directory
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
            View all field engineers and teams in your organization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 dark:bg-gray-700/60 dark:text-gray-200">
            <Users size={14} /> {engineers.length} Engineers
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
            <UserCheck size={14} /> {availableCount} Available
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1.5 text-xs font-medium text-purple-700 dark:bg-purple-500/10 dark:text-purple-300">
            <Layers size={14} /> {normalizedTeams.length} Teams
          </span>
          {refreshing && <RefreshCw size={14} className="animate-spin text-gray-400" />}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
        >
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* Main Card */}
      <div className="rounded-xl border overflow-hidden bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 flex flex-col flex-1 min-h-0">
        {/* Tabs + Filters Bar */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col gap-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-gray-100 p-1 dark:bg-gray-900">
              {[
                { key: 'all', label: 'All', count: engineers.length + normalizedTeams.length },
                { key: 'engineers', label: 'Engineers', count: engineers.length },
                { key: 'teams', label: 'Teams', count: normalizedTeams.length },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  aria-pressed={tab === t.key}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    tab === t.key
                      ? 'bg-white text-blue-600 shadow-sm dark:bg-gray-700 dark:text-white'
                      : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                  <span className="rounded-full bg-black/5 px-1.5 py-0.5 text-[10px] tabular-nums dark:bg-white/10">
                    {t.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input
                type="text"
                placeholder={
                  tab === 'teams'
                    ? 'Search teams, leads, or members...'
                    : 'Search engineers by name, email, or region...'
                }
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border rounded-lg pl-9 pr-4 py-2 text-sm outline-none bg-gray-50 border-gray-300 text-gray-900 focus:ring-2 focus:ring-blue-500/30 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
              />
            </div>
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
            >
              <option value="all">All Regions</option>
              {ALL_REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
            >
              <option value="all">All Statuses</option>
              <option value="available">Available</option>
              <option value="on_job">On Job</option>
              <option value="offline">Offline</option>
            </select>
            <select
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
            >
              <option value="all">All Specialties</option>
              {ALL_SPECIALTIES.map((s) => (
                <option key={s} value={s}>
                  {pretty(s)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-auto flex-1 min-h-0 p-4 space-y-6">
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-gray-100 dark:bg-gray-700/50" />
              ))}
            </div>
          ) : (
            <>
              {/* TEAMS SECTION */}
              {showTeams && (
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-2">
                      <Layers size={15} /> Teams ({filteredTeams.length})
                    </h2>
                  </div>

                  {filteredTeams.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
                      {normalizedTeams.length === 0
                        ? 'No teams have been created yet.'
                        : 'No teams match the current filters.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      {filteredTeams.map((tm) => {
                        const isOpen = !!expandedTeams[tm.id];
                        return (
                          <div
                            key={tm.id}
                            className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/80 overflow-hidden"
                          >
                            <div className="p-4">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-sm font-bold text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
                                    {String(tm.name || 'T').charAt(0).toUpperCase()}
                                  </span>
                                  <div className="min-w-0">
                                    <h3 className="truncate text-base font-bold text-gray-900 dark:text-white">
                                      {tm.name}
                                    </h3>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                      {tm.region && (
                                        <span className="inline-flex items-center gap-1">
                                          <MapPin size={11} /> {tm.region}
                                        </span>
                                      )}
                                      <span>
                                        {tm.member_count} member{tm.member_count === 1 ? '' : 's'}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {tm.specialty && (
                                  <span className="shrink-0 rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                                    {tm.specialty}
                                  </span>
                                )}
                              </div>

                              {/* Lead */}
                              <div className="mt-3 flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-xs dark:bg-gray-900/50">
                                <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                                  <Crown size={13} className="text-amber-500" />
                                  <span className="font-medium">Lead:</span>{' '}
                                  {tm.lead?.name || 'Unassigned'}
                                </span>
                                {tm.lead?.status && (
                                  <span
                                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(
                                      tm.lead.status
                                    )}`}
                                  >
                                    {pretty(tm.lead.status)}
                                  </span>
                                )}
                              </div>

                              {/* Members toggle */}
                              <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-700/60">
                                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                                  Members ({tm.member_count})
                                </span>
                                {tm.member_objects.length > 0 && (
                                  <button
                                    onClick={() => toggleTeam(tm.id)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                                  >
                                    {isOpen ? (
                                      <>
                                        Hide <ChevronDown size={14} />
                                      </>
                                    ) : (
                                      <>
                                        View members <ChevronRight size={14} />
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>

                              {isOpen && tm.member_objects.length > 0 && (
                                <ul className="mt-2 divide-y divide-gray-100 rounded-lg border border-gray-100 bg-gray-50/60 dark:divide-gray-700/60 dark:border-gray-700/60 dark:bg-gray-900/40">
                                  {tm.member_objects.map((m) => (
                                    <li
                                      key={m.id || m.name}
                                      className="flex items-center justify-between px-3 py-2 text-xs"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-gray-600 shadow-sm dark:bg-gray-800 dark:text-gray-200">
                                          {String(m.name || 'E').charAt(0).toUpperCase()}
                                        </span>
                                        <span className="truncate font-medium text-gray-800 dark:text-gray-200">
                                          {m.name}
                                        </span>
                                      </div>
                                      {m.status && (
                                        <span
                                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${statusBadgeClass(
                                            m.status
                                          )}`}
                                        >
                                          {pretty(m.status)}
                                        </span>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* ENGINEERS SECTION */}
              {showEngineers && (
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-2">
                      <Wrench size={15} /> Engineers ({filteredEngineers.length})
                    </h2>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                        <tr>
                          <th className="px-4 py-3">Engineer</th>
                          <th className="px-4 py-3">Contact</th>
                          <th className="px-4 py-3">Region</th>
                          <th className="px-4 py-3">Specialty</th>
                          <th className="px-4 py-3">Team</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                        {filteredEngineers.map((eng) => {
                          // Find which team this engineer belongs to (by lead or membership)
                          const teamOf =
                            normalizedTeams.find(
                              (tm) =>
                                String(tm.lead?.id || '') === String(eng.id) ||
                                tm.member_objects.some((m) => String(m.id) === String(eng.id))
                            ) || null;

                          return (
                            <tr
                              key={eng.id}
                              className="hover:bg-gray-50 dark:hover:bg-gray-700/40"
                            >
                              <td className="px-4 py-3.5">
                                <div className="font-semibold text-gray-900 dark:text-white">
                                  {eng.name}
                                </div>
                                <div className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                  <Mail size={11} /> {eng.email || 'No email'}
                                </div>
                              </td>
                              <td className="px-4 py-3.5 text-gray-700 dark:text-gray-300 text-xs">
                                <div className="flex items-center gap-1.5">
                                  <Phone size={12} className="text-gray-400" />
                                  <span>{eng.primary_phone || 'N/A'}</span>
                                </div>
                                {eng.secondary_phone && (
                                  <div className="text-gray-400 mt-0.5">
                                    / {eng.secondary_phone}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                                {eng.region || '—'}
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                                  {eng.specialty || 'general'}
                                </span>
                              </td>
                              <td className="px-4 py-3.5">
                                {teamOf ? (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
                                    <Layers size={11} /> {teamOf.name}
                                  </span>
                                ) : (
                                  <span className="text-xs text-gray-400">Unassigned</span>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <span
                                  className={`px-2 py-1 rounded text-xs font-bold uppercase ${statusBadgeClass(
                                    eng.status
                                  )}`}
                                >
                                  {pretty(eng.status || 'offline')}
                                </span>
                              </td>
                            </tr>
                          );
                        })}

                        {filteredEngineers.length === 0 && (
                          <tr>
                            <td
                              colSpan="6"
                              className="text-center py-12 text-gray-500"
                            >
                              {engineers.length === 0
                                ? 'No engineers found.'
                                : 'No engineers match the filters.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
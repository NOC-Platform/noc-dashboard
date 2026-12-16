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

const initialsOf = (name = '') =>
  String(name)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase() || '?';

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

      const activeMembers = memberObjects.filter((m) => m.status === 'available').length;
      const leadAvailable = lead?.status === 'available';

      return {
        ...tm,
        member_count: memberCount,
        member_objects: memberObjects,
        lead,
        active_count: activeMembers + (leadAvailable ? 1 : 0),
      };
    });
  }, [teams, techById]);

  // Find which team an engineer belongs to
  const teamByEngineerId = useMemo(() => {
    const map = new Map();
    normalizedTeams.forEach((tm) => {
      if (tm.lead?.id) map.set(String(tm.lead.id), tm);
      tm.member_objects.forEach((m) => {
        if (m.id) map.set(String(m.id), tm);
      });
    });
    return map;
  }, [normalizedTeams]);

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

  // Build unified rows for "All" tab: teams first, then standalone or all engineers
  const unifiedRows = useMemo(() => {
    if (tab === 'teams') {
      return filteredTeams.map((tm) => ({ type: 'team', item: tm }));
    }
    if (tab === 'engineers') {
      return filteredEngineers.map((eng) => ({ type: 'engineer', item: eng }));
    }

    // tab === 'all': show teams first, then engineers
    return [
      ...filteredTeams.map((tm) => ({ type: 'team', item: tm })),
      ...filteredEngineers.map((eng) => ({ type: 'engineer', item: eng })),
    ];
  }, [tab, filteredTeams, filteredEngineers]);

  return (
    <div className="flex flex-col h-[calc(100vh-130px)] min-h-[28rem]">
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
        {/* Top Bar: Tabs + Summary Pills + Filters */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col gap-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-gray-100 p-1 dark:bg-gray-900">
              {[
                { key: 'all', label: 'All', count: filteredTeams.length + filteredEngineers.length },
                { key: 'teams', label: 'Teams', count: filteredTeams.length },
                { key: 'engineers', label: 'Engineers', count: filteredEngineers.length },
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

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-700/60 dark:text-gray-200">
                <Users size={13} /> {engineers.length} Engineers
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                <UserCheck size={13} /> {availableCount} Available
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700 dark:bg-purple-500/10 dark:text-purple-300">
                <Layers size={13} /> {normalizedTeams.length} Teams
              </span>
              {refreshing && <RefreshCw size={14} className="animate-spin text-gray-400" />}
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search by name, email, team, or region..."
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
                <option key={r} value={r}>{r}</option>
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
                <option key={s} value={s}>{pretty(s)}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Unified Table */}
        <div className="overflow-auto flex-1 min-h-0">
          {loading ? (
            <div className="p-4 space-y-3 animate-pulse">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-gray-100 dark:bg-gray-700/50" />
              ))}
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Type / Lead</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Region</th>
                  <th className="px-4 py-3">Specialty</th>
                  <th className="px-4 py-3">Members / Team</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                {unifiedRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-16 text-gray-500">
                      {engineers.length === 0 && normalizedTeams.length === 0
                        ? 'No engineers or teams found.'
                        : 'No results match the current filters.'}
                    </td>
                  </tr>
                )}

                {unifiedRows.map((row) => {
                  if (row.type === 'team') {
                    const tm = row.item;
                    const isOpen = !!expandedTeams[tm.id];
                    return (
                      <>
                        <tr
                          key={`team-${tm.id}`}
                          onClick={() => toggleTeam(tm.id)}
                          className="cursor-pointer bg-purple-50/30 hover:bg-purple-50/70 dark:bg-purple-500/5 dark:hover:bg-purple-500/10 transition-colors"
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-sm font-bold text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
                                {initialsOf(tm.name)}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-gray-900 dark:text-white truncate">
                                    {tm.name}
                                  </span>
                                  <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
                                    Team
                                  </span>
                                </div>
                                <div className="text-xs text-gray-500 truncate">
                                  {tm.member_count} member{tm.member_count === 1 ? '' : 's'}
                                  {tm.active_count > 0 ? ` · ${tm.active_count} available` : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5 text-xs text-gray-700 dark:text-gray-300">
                              <Crown size={13} className="text-amber-500 shrink-0" />
                              <span className="font-medium">{tm.lead?.name || 'No lead'}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-gray-500">—</td>
                          <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {tm.region || '—'}
                          </td>
                          <td className="px-4 py-3.5">
                            {tm.specialty ? (
                              <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                                {tm.specialty}
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); toggleTeam(tm.id); }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                            >
                              {isOpen ? 'Hide' : 'View'}
                              {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {tm.active_count > 0 ? (
                              <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                                {tm.active_count} Available
                              </span>
                            ) : (
                              <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                                Standby
                              </span>
                            )}
                          </td>
                        </tr>
                        {isOpen && (
                          <tr key={`team-members-${tm.id}`} className="bg-gray-50/70 dark:bg-gray-900/40">
                            <td colSpan={7} className="px-4 py-3 pl-16">
                              {tm.member_objects.length === 0 ? (
                                <p className="text-xs text-gray-500 italic">No members assigned to this team yet.</p>
                              ) : (
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                  {tm.member_objects.map((m) => (
                                    <div
                                      key={m.id || m.name}
                                      className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-800"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[10px] font-bold text-gray-600 dark:bg-gray-700 dark:text-gray-200">
                                          {initialsOf(m.name)}
                                        </span>
                                        <span className="truncate font-medium text-gray-800 dark:text-gray-200">
                                          {m.name}
                                        </span>
                                      </div>
                                      <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(m.status)}`}>
                                        {pretty(m.status || 'offline')}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  }

                  // Engineer row
                  const eng = row.item;
                  const teamOf = teamByEngineerId.get(String(eng.id)) || null;
                  return (
                    <tr key={`eng-${eng.id}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                            {initialsOf(eng.name)}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-gray-900 dark:text-white truncate">
                              {eng.name}
                            </div>
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                              <Mail size={11} /> {eng.email || 'No email'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          <Wrench size={10} /> Engineer
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-700 dark:text-gray-300">
                        <div className="flex items-center gap-1.5">
                          <Phone size={12} className="text-gray-400" />
                          <span>{eng.primary_phone || 'N/A'}</span>
                        </div>
                        {eng.secondary_phone && (
                          <div className="text-gray-400 mt-0.5">/ {eng.secondary_phone}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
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
                      <td className="px-4 py-3.5 text-right">
                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${statusBadgeClass(eng.status)}`}>
                          {pretty(eng.status || 'offline')}
                        </span>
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
import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  Users, Plus, Trash2, Edit, X, UserPlus, Crown, AlertCircle, CheckCircle, Search, UserCheck, ShieldAlert, AlertTriangle, Power, PowerOff,
} from 'lucide-react';
import { teamsApi, ticketsApi } from '../../lib/api';
import { useTerminology } from '../../TerminologyContext';

// Fit-to-screen settings (same behaviour as the other pages)
const BOTTOM_GAP = 24;
const MIN_HEIGHT = 420;

const GRADIENTS = [
  'from-blue-500 to-indigo-600', 'from-emerald-500 to-teal-600', 'from-amber-500 to-orange-600',
  'from-pink-500 to-rose-600', 'from-violet-500 to-purple-600', 'from-sky-500 to-cyan-600',
];
const gradientFor = (text = '') => GRADIENTS[[...String(text)].reduce((h, c) => h + c.charCodeAt(0), 0) % GRADIENTS.length];
const initialsOf = (name = '?') => String(name).trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-colors';

const toolbarControl =
  'h-9 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white';

/*
  Presentational components live at module level so they keep their identity between renders
  (otherwise inputs lose focus on every keystroke and polling would remount the cards).
*/

function Avatar({ name, size = 'w-8 h-8', text = 'text-xs', ring = '' }) {
  return (
    <div className={`${size} ${text} ${ring} rounded-full bg-gradient-to-br ${gradientFor(name)} text-white font-bold flex items-center justify-center shrink-0`} title={name}>
      {initialsOf(name)}
    </div>
  );
}

function Modal({ title, subtitle, onClose, maxW = 'max-w-md', children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full ${maxW} border border-gray-200 dark:border-gray-700 flex flex-col max-h-[90vh]`}
      >
        <div className="flex justify-between items-start gap-3 p-5 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white truncate">{title}</h2>
            {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ConfirmDialog({ title, body, confirmLabel, busyLabel, busy, onCancel, onConfirm, tone = 'red' }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const confirmBtn =
    tone === 'emerald'
      ? 'bg-emerald-600 hover:bg-emerald-500'
      : tone === 'amber'
      ? 'bg-amber-500 hover:bg-amber-400'
      : 'bg-red-600 hover:bg-red-500';

  const iconWrap =
    tone === 'emerald'
      ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
      : tone === 'amber'
      ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
      : 'bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onMouseDown={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-md overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-800"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex gap-4 p-6">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${iconWrap}`}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{body}</p>
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-700 dark:bg-gray-900">
          <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className={`rounded-lg px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 ${confirmBtn}`}>
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function Toast({ message }) {
  if (!message.text) return null;
  const ok = message.type === 'success';
  return (
    <div
      role={ok ? 'status' : 'alert'}
      className={`fixed top-5 right-5 z-[70] max-w-sm p-3 pr-4 rounded-lg shadow-lg flex items-center gap-2 text-sm font-medium border ${
        ok
          ? 'bg-emerald-50 dark:bg-emerald-900/40 border-emerald-500 text-emerald-700 dark:text-emerald-300'
          : 'bg-red-50 dark:bg-red-900/40 border-red-500 text-red-700 dark:text-red-300'
      }`}
    >
      {ok ? <CheckCircle size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />} {message.text}
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, tint, hint }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tint}`}><Icon size={20} /></span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-gray-500 dark:text-gray-400 sm:text-sm">{label}</p>
        <p className="text-2xl font-bold leading-tight tabular-nums tracking-tight text-gray-900 dark:text-white">{value}</p>
        {hint && <p className="hidden truncate text-xs text-gray-400 sm:block">{hint}</p>}
      </div>
    </div>
  );
}

function TeamCard({ team, lead, onEdit, onDelete, onManage, onToggleActive }) {
  const members = team.members || [];
  const preview = members.slice(0, 3);
  const more = members.length - preview.length;
  const suspended = team.is_active === false;

  return (
    <div className={`flex min-w-0 flex-col overflow-hidden rounded-xl border shadow-sm transition-all hover:shadow-md ${
      suspended
        ? 'border-red-300/60 bg-red-50/40 dark:border-red-500/40 dark:bg-red-500/5'
        : 'border-gray-200 bg-white hover:border-blue-500/50 dark:border-gray-700 dark:bg-gray-800'
    }`}>
      <div className={`h-1 bg-gradient-to-r ${suspended ? 'from-red-500 to-rose-600' : gradientFor(team.name)}`} />

      <div className="flex-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${suspended ? 'from-red-500 to-rose-600' : gradientFor(team.name)} text-xs font-bold text-white shadow-sm`}>
              {initialsOf(team.name)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-sm font-bold text-gray-900 dark:text-white" title={team.name}>{team.name}</h3>
                {suspended && (
                  <span className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-700 dark:bg-red-500/20 dark:text-red-300">
                    Suspended
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{members.length} member{members.length === 1 ? '' : 's'}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center">
            <button
              onClick={() => onToggleActive(team)}
              className={`rounded-md p-1 transition-colors ${
                suspended
                  ? 'text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400'
                  : 'text-amber-600 hover:bg-amber-500/10 dark:text-amber-400'
              }`}
              title={suspended ? 'Reactivate team' : 'Suspend team'}
              aria-label={suspended ? `Reactivate ${team.name}` : `Suspend ${team.name}`}
            >
              {suspended ? <Power size={14} /> : <PowerOff size={14} />}
            </button>
            <button onClick={() => onEdit(team)} className="rounded-md p-1 text-gray-500 transition-colors hover:bg-blue-500/10 hover:text-blue-500" title="Edit team" aria-label={`Edit ${team.name}`}><Edit size={14} /></button>
            <button onClick={() => onDelete(team)} className="rounded-md p-1 text-gray-500 transition-colors hover:bg-red-500/10 hover:text-red-500" title="Delete team" aria-label={`Delete ${team.name}`}><Trash2 size={14} /></button>
          </div>
        </div>

        <p
          className={`mt-2 truncate text-xs ${team.description ? 'text-gray-600 dark:text-gray-300' : 'italic text-gray-400'}`}
          title={team.description || undefined}
        >
          {team.description || 'No description'}
        </p>

        <div className="mt-2">
          {lead ? (
            <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-yellow-500/10 px-1.5 py-0.5 text-xs font-medium text-yellow-600 dark:text-yellow-400">
              <Crown size={11} className="shrink-0" /> <span className="truncate">{lead.name}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-500 dark:bg-gray-700 dark:text-gray-400">
              <ShieldAlert size={11} /> No lead
            </span>
          )}
        </div>

        <div className="mt-3 border-t border-gray-100 pt-2.5 dark:border-gray-700">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Members ({members.length})</p>
            <button onClick={() => onManage(team)} className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400">
              <UserPlus size={12} /> Manage
            </button>
          </div>

          {members.length === 0 ? (
            <button
              onClick={() => onManage(team)}
              className="w-full rounded-md border border-dashed border-gray-300 py-2 text-xs text-gray-400 transition-colors hover:border-blue-500/50 hover:text-blue-500 dark:border-gray-600"
            >
              Add the first member
            </button>
          ) : (
            <div className="space-y-1.5">
              {preview.map((m) => (
                <div key={m.id} className="flex items-center gap-2 text-xs">
                  <Avatar name={m.name} size="w-6 h-6" text="text-[10px]" />
                  <span className="flex-1 truncate text-gray-700 dark:text-gray-300">{m.name}</span>
                  {lead && lead.id === m.id && <Crown size={11} className="shrink-0 text-yellow-500" />}
                </div>
              ))}
              {more > 0 && <p className="pl-8 text-xs text-gray-400">+{more} more</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 lg:gap-4" aria-busy="true">
      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-[68px] animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800 sm:h-[72px]" />)}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-2 content-start gap-3 overflow-hidden md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-44 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />)}
      </div>
    </div>
  );
}

export default function TeamManagement() {
  const { tp } = useTerminology();
  const [teams, setTeams] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [form, setForm] = useState({ name: '', description: '', lead_technician_id: '' });
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [activeTeamId, setActiveTeamId] = useState(null);
  const [busyTechId, setBusyTechId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [height, setHeight] = useState(null);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | no-lead | empty | suspended
  const [memberSearch, setMemberSearch] = useState('');

  const rootRef = useRef(null);
  const messageTimer = useRef(null);

  useEffect(() => () => {
    if (messageTimer.current) clearTimeout(messageTimer.current);
  }, []);

  /* ---------- fit the page to the visible screen ---------- */
  useLayoutEffect(() => {
    const measure = () => {
      if (!rootRef.current) return;
      const top = Math.max(0, rootRef.current.getBoundingClientRect().top);
      const viewport = window.visualViewport?.height ?? window.innerHeight;
      setHeight(Math.max(MIN_HEIGHT, Math.floor(viewport - top - BOTTOM_GAP)));
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, []);

  const showMessage = (type, text) => {
    if (messageTimer.current) clearTimeout(messageTimer.current);
    setMessage({ type, text });
    messageTimer.current = setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  // Only touches state when the data actually changed, so the 15s poll never re-renders or flickers the page.
  const sameOrNew = (prev, next) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next);

  const fetchAll = async (silent = false) => {
    try {
      const [teamsData, techsData] = await Promise.all([
        teamsApi.list(),
        ticketsApi.listTechnicians().catch(() => []),
      ]);
      setTeams((prev) => sameOrNew(prev, teamsData));
      setTechnicians((prev) => sameOrNew(prev, techsData));
    } catch (err) {
      if (!silent) showMessage('error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const interval = setInterval(() => { if (!document.hidden) fetchAll(true); }, 15000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditingTeam(null);
    setForm({ name: '', description: '', lead_technician_id: '' });
    setModalOpen(true);
  };

  const openEdit = (team) => {
    setEditingTeam(team);
    setForm({
      name: team.name || '',
      description: team.description || '',
      lead_technician_id: team.lead_technician_id || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description || null,
        lead_technician_id: form.lead_technician_id || null,
      };
      if (editingTeam) {
        await teamsApi.update(editingTeam.id, payload);
        showMessage('success', 'Team updated');
      } else {
        await teamsApi.create(payload);
        showMessage('success', 'Team created');
      }
      setModalOpen(false);
      fetchAll();
    } catch (err) {
      showMessage('error', err.response?.data?.detail || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teamsApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      showMessage('success', 'Team deleted');
      fetchAll();
    } catch (err) {
      setDeleteTarget(null);
      showMessage('error', err.response?.data?.detail || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleActive = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    const willActivate = toggleTarget.is_active === false;
    try {
      await teamsApi.update(toggleTarget.id, { is_active: willActivate });
      setToggleTarget(null);
      showMessage('success', willActivate ? 'Team reactivated' : 'Team suspended');
      fetchAll();
    } catch (err) {
      setToggleTarget(null);
      showMessage('error', err.response?.data?.detail || 'Could not update team status');
    } finally {
      setToggling(false);
    }
  };

  const openMembers = (team) => {
    setActiveTeamId(team.id);
    setMemberSearch('');
    setMembersModalOpen(true);
  };

  const closeMembers = () => setMembersModalOpen(false);
  const closeModal = () => setModalOpen(false);
  const cancelDelete = () => setDeleteTarget(null);
  const cancelToggle = () => setToggleTarget(null);

  const handleAddMember = async (techId) => {
    setBusyTechId(techId);
    try {
      await teamsApi.addMember(activeTeamId, techId);
      setTeams(await teamsApi.list());
    } catch (err) {
      showMessage('error', err.response?.data?.detail || 'Add failed');
    } finally {
      setBusyTechId(null);
    }
  };

  const handleRemoveMember = async (techId) => {
    setBusyTechId(techId);
    try {
      await teamsApi.removeMember(activeTeamId, techId);
      setTeams(await teamsApi.list());
    } catch (err) {
      showMessage('error', err.response?.data?.detail || 'Remove failed');
    } finally {
      setBusyTechId(null);
    }
  };

  // The open modal always reflects the latest data (including background refreshes).
  const activeTeam = useMemo(() => teams.find((tm) => tm.id === activeTeamId) || null, [teams, activeTeamId]);

  const stats = useMemo(() => {
    const assigned = new Set();
    let totalMembers = 0;
    teams.forEach((tm) => (tm.members || []).forEach((m) => { assigned.add(m.id); totalMembers += 1; }));
    return {
      teams: teams.length,
      members: totalMembers,
      withoutLead: teams.filter((tm) => !tm.lead_technician_id).length,
      empty: teams.filter((tm) => (tm.members || []).length === 0).length,
      suspended: teams.filter((tm) => tm.is_active === false).length,
      unassigned: technicians.filter((tech) => !assigned.has(tech.id)).length,
    };
  }, [teams, technicians]);

  const filteredTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter((tm) => {
      if (filter === 'no-lead' && tm.lead_technician_id) return false;
      if (filter === 'empty' && (tm.members || []).length > 0) return false;
      if (filter === 'suspended' && tm.is_active !== false) return false;
      if (!q) return true;
      const lead = technicians.find((tech) => tech.id === tm.lead_technician_id);
      return (
        (tm.name || '').toLowerCase().includes(q) ||
        (tm.description || '').toLowerCase().includes(q) ||
        (lead?.name || '').toLowerCase().includes(q) ||
        (tm.members || []).some((m) => (m.name || '').toLowerCase().includes(q))
      );
    });
  }, [teams, technicians, search, filter]);

  const techsNotInActiveTeam = activeTeam
    ? technicians.filter((tech) => !(activeTeam.members || []).some((m) => m.id === tech.id))
    : [];
  const mq = memberSearch.trim().toLowerCase();
  const addableTechs = techsNotInActiveTeam.filter((tech) => !mq || (tech.name || '').toLowerCase().includes(mq));

  const FILTER_TABS = [
    { id: 'all', label: 'All', count: stats.teams },
    { id: 'no-lead', label: 'No lead', count: stats.withoutLead },
    { id: 'empty', label: 'Empty', count: stats.empty },
    { id: 'suspended', label: 'Suspended', count: stats.suspended },
  ];

  const clearFilters = () => { setSearch(''); setFilter('all'); };

  return (
    <div
      ref={rootRef}
      style={height ? { height } : undefined}
      className="flex min-h-0 flex-col gap-3 lg:gap-4"
    >
      <Toast message={message} />

      {/* Toolbar: filter tabs on the left, search and Create Team in the top right */}
      <div className="flex shrink-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              disabled={loading}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                filter === tab.id
                  ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              {tab.label} <span className="ml-1 text-xs opacity-60">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <div className="relative min-w-[11rem] flex-1 lg:w-72 lg:flex-none">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teams, leads or members"
              aria-label="Search teams, leads or members"
              className={`${toolbarControl} w-full pl-9 pr-8`}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 transition hover:text-gray-700 dark:hover:text-gray-200"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <button
            onClick={openCreate}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          >
            <Plus size={16} /> Create Team
          </button>
        </div>
      </div>

      {loading ? (
        <SkeletonGrid />
      ) : (
        <>
          {/* Summary */}
          <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <SummaryCard icon={Users} label="Teams" value={stats.teams} tint="bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400" />
            <SummaryCard icon={UserCheck} label="Assigned members" value={stats.members} tint="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400" />
            <SummaryCard icon={Crown} label="Teams without lead" value={stats.withoutLead} tint="bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400" />
            <SummaryCard
              icon={UserPlus}
              label="Unassigned"
              value={stats.unassigned}
              tint="bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400"
              hint={`${tp('engineers', 'Field Technicians')} in no team`}
            />
          </div>

          {/* Teams: only this area scrolls */}
          <div className="min-h-0 flex-1 overflow-y-auto">
            {teams.length === 0 ? (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center dark:border-gray-600 dark:bg-gray-800">
                <div className="mb-4 inline-flex rounded-2xl bg-blue-500/10 p-4 text-blue-500"><Users size={32} /></div>
                <p className="font-bold text-gray-900 dark:text-white">No teams yet</p>
                <p className="mb-5 mt-1 text-gray-500">Create your first team to start assigning group jobs.</p>
                <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500">
                  <Plus size={16} /> Create Team
                </button>
              </div>
            ) : filteredTeams.length === 0 ? (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
                <Search size={32} className="mb-3 text-gray-400" />
                <p className="font-bold text-gray-900 dark:text-white">No teams match</p>
                <p className="mt-1 text-sm text-gray-500">Try a different search or filter.</p>
                <button onClick={clearFilters} className="mt-4 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700">
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 content-start gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filteredTeams.map((team) => (
                  <TeamCard
                    key={team.id}
                    team={team}
                    lead={technicians.find((tech) => tech.id === team.lead_technician_id)}
                    onEdit={openEdit}
                    onDelete={setDeleteTarget}
                    onManage={openMembers}
                    onToggleActive={setToggleTarget}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Create/Edit Team Modal */}
      {modalOpen && (
        <Modal
          title={editingTeam ? 'Edit Team' : 'Create Team'}
          subtitle={editingTeam ? 'Update the team details and lead.' : 'Set up a new team, then add members.'}
          onClose={closeModal}
        >
          <form onSubmit={handleSave} className="space-y-4 overflow-y-auto p-6">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Team name</label>
              <input type="text" required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Installation Crew A" className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
              <textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What does this team handle?" className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Team lead (optional)</label>
              <select value={form.lead_technician_id} onChange={(e) => setForm({ ...form, lead_technician_id: e.target.value })} className={inputCls}>
                <option value="">No lead</option>
                {technicians.map((tech) => <option key={tech.id} value={tech.id}>{tech.name}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-gray-700">
              <button type="button" onClick={closeModal} className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60">
                {saving ? 'Saving...' : editingTeam ? 'Save changes' : 'Create team'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Manage Members Modal */}
      {membersModalOpen && activeTeam && (
        <Modal
          title={`Members of ${activeTeam.name}`}
          subtitle={`${(activeTeam.members || []).length} member${(activeTeam.members || []).length === 1 ? '' : 's'} · ${techsNotInActiveTeam.length} available to add`}
          onClose={closeMembers}
          maxW="max-w-lg"
        >
          <div className="space-y-6 overflow-y-auto p-5">
            <div>
              <p className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">Current members</p>
              {(activeTeam.members || []).length === 0 ? (
                <p className="rounded-lg bg-gray-50 p-3 text-sm italic text-gray-400 dark:bg-gray-900">No members</p>
              ) : (
                <div className="space-y-2">
                  {activeTeam.members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between rounded-lg bg-gray-50 p-2.5 dark:bg-gray-900">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={m.name} />
                        <span className="truncate text-sm font-medium text-gray-700 dark:text-gray-300">{m.name}</span>
                        {activeTeam.lead_technician_id === m.id && (
                          <span className="inline-flex items-center gap-1 rounded bg-yellow-500/10 px-1.5 py-0.5 text-xs font-medium text-yellow-600 dark:text-yellow-400"><Crown size={10} /> Lead</span>
                        )}
                      </div>
                      <button
                        onClick={() => handleRemoveMember(m.id)}
                        disabled={busyTechId === m.id}
                        className="rounded-md px-2.5 py-1 text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10 disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Add {tp('engineers', 'Field Technicians').toLowerCase()}</p>
                {techsNotInActiveTeam.length > 5 && (
                  <div className="relative">
                    <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input type="text" value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} placeholder="Search..." className={`${inputCls} !py-1 !text-sm pl-8 w-40`} />
                  </div>
                )}
              </div>
              {techsNotInActiveTeam.length === 0 ? (
                <p className="rounded-lg bg-gray-50 p-3 text-sm italic text-gray-400 dark:bg-gray-900">Everyone is already in this team.</p>
              ) : addableTechs.length === 0 ? (
                <p className="rounded-lg bg-gray-50 p-3 text-sm italic text-gray-400 dark:bg-gray-900">No matches for your search.</p>
              ) : (
                <div className="space-y-2">
                  {addableTechs.map((tech) => (
                    <div key={tech.id} className="flex items-center justify-between rounded-lg bg-gray-50 p-2.5 dark:bg-gray-900">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={tech.name} />
                        <span className="truncate text-sm font-medium text-gray-700 dark:text-gray-300">{tech.name}</span>
                      </div>
                      <button
                        onClick={() => handleAddMember(tech.id)}
                        disabled={busyTechId === tech.id}
                        className="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-500/10 disabled:opacity-50 dark:text-blue-400"
                      >
                        <Plus size={12} /> Add
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete ${deleteTarget.name}?`}
          body="This will permanently delete the team. Its members are not deleted."
          confirmLabel="Delete"
          busyLabel="Deleting..."
          busy={deleting}
          onCancel={cancelDelete}
          onConfirm={handleDelete}
        />
      )}

      {toggleTarget && (
        <ConfirmDialog
          title={toggleTarget.is_active === false ? `Reactivate ${toggleTarget.name}?` : `Suspend ${toggleTarget.name}?`}
          body={
            toggleTarget.is_active === false
              ? 'This team will become available for new assignments again.'
              : 'Dispatchers will not be able to assign new jobs to this team until it is reactivated.'
          }
          confirmLabel={toggleTarget.is_active === false ? 'Reactivate' : 'Suspend'}
          busyLabel={toggleTarget.is_active === false ? 'Reactivating...' : 'Suspending...'}
          busy={toggling}
          tone={toggleTarget.is_active === false ? 'emerald' : 'amber'}
          onCancel={cancelToggle}
          onConfirm={handleToggleActive}
        />
      )}
    </div>
  );
}
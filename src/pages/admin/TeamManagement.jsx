import { useState, useEffect, useMemo } from 'react';
import {
  Users, Plus, Trash2, Edit, X, UserPlus, Crown, AlertCircle, CheckCircle, Search, UserCheck, ShieldAlert,
} from 'lucide-react';
import { teamsApi, ticketsApi } from '../../lib/api';
import { useTerminology } from '../../TerminologyContext';

const GRADIENTS = [
  'from-blue-500 to-indigo-600', 'from-emerald-500 to-teal-600', 'from-amber-500 to-orange-600',
  'from-pink-500 to-rose-600', 'from-violet-500 to-purple-600', 'from-sky-500 to-cyan-600',
];
const gradientFor = (text = '') => GRADIENTS[[...String(text)].reduce((h, c) => h + c.charCodeAt(0), 0) % GRADIENTS.length];
const initialsOf = (name = '?') => String(name).trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-colors';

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

function AvatarStack({ members, max = 5 }) {
  const shown = members.slice(0, max);
  const extra = members.length - shown.length;
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((m) => <Avatar key={m.id} name={m.name} size="w-8 h-8" ring="ring-2 ring-white dark:ring-gray-800" />)}
      {extra > 0 && (
        <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-bold flex items-center justify-center ring-2 ring-white dark:ring-gray-800">
          +{extra}
        </div>
      )}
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
      <div className={`bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full ${maxW} border border-gray-200 dark:border-gray-700 flex flex-col max-h-[90vh]`}>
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

function Toast({ message }) {
  if (!message.text) return null;
  const ok = message.type === 'success';
  return (
    <div className={`fixed top-5 right-5 z-[60] max-w-sm p-3 pr-4 rounded-lg shadow-lg flex items-center gap-2 text-sm font-medium border ${
      ok ? 'bg-green-50 dark:bg-green-900/40 border-green-500 text-green-700 dark:text-green-300' : 'bg-red-50 dark:bg-red-900/40 border-red-500 text-red-700 dark:text-red-300'
    }`}>
      {ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />} {message.text}
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, tint, hint }) {
  return (
    <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-4 flex items-center gap-4">
      <div className={`p-3 rounded-lg ${tint}`}><Icon size={20} /></div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums leading-tight">{value}</p>
        {hint && <p className="text-xs text-gray-400">{hint}</p>}
      </div>
    </div>
  );
}

function TeamCard({ team, lead, onEdit, onDelete, onManage }) {
  const members = team.members || [];
  const preview = members.slice(0, 4);
  const more = members.length - preview.length;

  return (
    <div className="group rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 overflow-hidden flex flex-col shadow-sm hover:shadow-md hover:border-blue-500/50 transition-all">
      <div className={`h-1.5 bg-gradient-to-r ${gradientFor(team.name)}`} />

      <div className="p-5 flex-1">
        <div className="flex justify-between items-start gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${gradientFor(team.name)} text-white font-bold flex items-center justify-center shrink-0 shadow-sm`}>
              {initialsOf(team.name)}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-gray-900 dark:text-white truncate">{team.name}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">{members.length} member{members.length === 1 ? '' : 's'}</p>
            </div>
          </div>
          <div className="flex gap-1 shrink-0">
            <button onClick={() => onEdit(team)} className="p-1.5 rounded-lg text-gray-500 hover:text-blue-500 hover:bg-blue-500/10 transition-colors" title="Edit"><Edit size={15} /></button>
            <button onClick={() => onDelete(team)} className="p-1.5 rounded-lg text-gray-500 hover:text-red-500 hover:bg-red-500/10 transition-colors" title="Delete"><Trash2 size={15} /></button>
          </div>
        </div>

        <p className={`text-sm mt-3 line-clamp-2 min-h-[2.5rem] ${team.description ? 'text-gray-600 dark:text-gray-300' : 'text-gray-400 italic'}`}>
          {team.description || 'No description'}
        </p>

        <div className="mt-3">
          {lead ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 text-xs font-medium">
              <Crown size={12} /> Lead: {lead.name}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-xs font-medium">
              <ShieldAlert size={12} /> No lead assigned
            </span>
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
          <div className="flex justify-between items-center mb-3">
            <p className="text-xs font-bold text-gray-500 uppercase">Members ({members.length})</p>
            <button onClick={() => onManage(team)} className="text-xs font-medium text-blue-500 hover:text-blue-400 flex items-center gap-1">
              <UserPlus size={12} /> Manage
            </button>
          </div>

          {members.length === 0 ? (
            <button
              onClick={() => onManage(team)}
              className="w-full py-3 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 text-xs text-gray-400 hover:text-blue-500 hover:border-blue-500/50 transition-colors"
            >
              No members yet — add the first one
            </button>
          ) : (
            <div className="space-y-2">
              {preview.map((m) => (
                <div key={m.id} className="flex items-center gap-2.5 text-sm">
                  <Avatar name={m.name} size="w-7 h-7" text="text-xs" />
                  <span className="text-gray-700 dark:text-gray-300 truncate flex-1">{m.name}</span>
                  {lead && lead.id === m.id && <Crown size={12} className="text-yellow-500 shrink-0" />}
                </div>
              ))}
              {more > 0 && <p className="text-xs text-gray-400 pl-8">+{more} more</p>}
            </div>
          )}
        </div>
      </div>

      {members.length > 0 && (
        <div className="px-5 py-3 bg-gray-50 dark:bg-gray-900/40 border-t border-gray-100 dark:border-gray-700">
          <AvatarStack members={members} />
        </div>
      )}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="h-10 w-64 rounded-lg bg-gray-200 dark:bg-gray-800 animate-pulse mb-6" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-xl bg-gray-200 dark:bg-gray-800 animate-pulse" />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => <div key={i} className="h-72 rounded-xl bg-gray-200 dark:bg-gray-800 animate-pulse" />)}
      </div>
    </div>
  );
}

export default function TeamManagement() {
  const { tp } = useTerminology(); // Uses your existing terminology context!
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

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | no-lead | empty
  const [memberSearch, setMemberSearch] = useState('');

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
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
      // A failed background poll keeps showing the last good data instead of wiping the page.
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

  const handleDelete = async (team) => {
    if (!window.confirm(`Delete team "${team.name}"?`)) return;
    try {
      await teamsApi.remove(team.id);
      showMessage('success', 'Team deleted');
      fetchAll();
    } catch (err) {
      showMessage('error', err.response?.data?.detail || 'Delete failed');
    }
  };

  const openMembers = (team) => {
    setActiveTeamId(team.id);
    setMemberSearch('');
    setMembersModalOpen(true);
  };

  const closeMembers = () => setMembersModalOpen(false);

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
      unassigned: technicians.filter((tech) => !assigned.has(tech.id)).length,
    };
  }, [teams, technicians]);

  const filteredTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter((tm) => {
      if (filter === 'no-lead' && tm.lead_technician_id) return false;
      if (filter === 'empty' && (tm.members || []).length > 0) return false;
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

  if (loading) return <SkeletonGrid />;

  const techsNotInActiveTeam = activeTeam
    ? technicians.filter((tech) => !(activeTeam.members || []).some((m) => m.id === tech.id))
    : [];
  const mq = memberSearch.trim().toLowerCase();
  const addableTechs = techsNotInActiveTeam.filter((tech) => !mq || (tech.name || '').toLowerCase().includes(mq));

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={message} />

      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Team Management</h1>
          <p className="text-gray-500 dark:text-gray-400">Group {tp('engineers', 'Field Technicians')} into teams for dispatch and analytics.</p>
        </div>
        <button onClick={openCreate} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 shadow-sm transition-colors">
          <Plus size={16} /> Create Team
        </button>
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <SummaryCard icon={Users} label="Teams" value={stats.teams} tint="bg-blue-500/10 text-blue-500" />
        <SummaryCard icon={UserCheck} label="Assigned Members" value={stats.members} tint="bg-emerald-500/10 text-emerald-500" />
        <SummaryCard icon={Crown} label="Teams Without Lead" value={stats.withoutLead} tint="bg-yellow-500/10 text-yellow-500" />
        <SummaryCard icon={UserPlus} label="Unassigned" value={stats.unassigned} tint="bg-purple-500/10 text-purple-500" hint={`${tp('engineers', 'Field Technicians')} in no team`} />
      </div>

      {/* TOOLBAR */}
      {teams.length > 0 && (
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teams, leads or members..."
              className={`${inputCls} pl-9 bg-white dark:bg-gray-800`}
            />
          </div>
          <div className="flex gap-1 p-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 self-start">
            {[
              { id: 'all', label: 'All' },
              { id: 'no-lead', label: 'No lead' },
              { id: 'empty', label: 'Empty' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                  filter === f.id ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TEAMS */}
      {teams.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-white border-gray-300 dark:bg-gray-800 dark:border-gray-600 p-12 text-center">
          <div className="inline-flex p-4 rounded-2xl bg-blue-500/10 text-blue-500 mb-4"><Users size={32} /></div>
          <p className="font-bold text-gray-900 dark:text-white">No teams yet</p>
          <p className="text-gray-500 mt-1 mb-5">Create your first team to start assigning group jobs.</p>
          <button onClick={openCreate} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium inline-flex items-center gap-2">
            <Plus size={16} /> Create Team
          </button>
        </div>
      ) : filteredTeams.length === 0 ? (
        <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-12 text-center">
          <Search size={32} className="mx-auto mb-3 text-gray-400" />
          <p className="font-bold text-gray-900 dark:text-white">No teams match</p>
          <p className="text-gray-500 text-sm mt-1">Try a different search or filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTeams.map((team) => (
            <TeamCard
              key={team.id}
              team={team}
              lead={technicians.find((tech) => tech.id === team.lead_technician_id)}
              onEdit={openEdit}
              onDelete={handleDelete}
              onManage={openMembers}
            />
          ))}
        </div>
      )}

      {/* Create/Edit Team Modal */}
      {modalOpen && (
        <Modal
          title={editingTeam ? 'Edit Team' : 'Create Team'}
          subtitle={editingTeam ? 'Update the team details and lead.' : 'Set up a new team, then add members.'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Team Name</label>
              <input type="text" required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Installation Crew A" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What does this team handle?" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Team Lead (optional)</label>
              <select value={form.lead_technician_id} onChange={(e) => setForm({ ...form, lead_technician_id: e.target.value })} className={inputCls}>
                <option value="">No lead</option>
                {technicians.map((tech) => <option key={tech.id} value={tech.id}>{tech.name}</option>)}
              </select>
            </div>
            <div className="pt-4 flex justify-end gap-3 border-t border-gray-100 dark:border-gray-700">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium transition-colors">Cancel</button>
              <button type="submit" disabled={saving} className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold transition-colors">
                {saving ? 'Saving...' : editingTeam ? 'Save' : 'Create'}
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
          <div className="p-5 space-y-6 overflow-y-auto">
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase mb-2">Current Members</p>
              {(activeTeam.members || []).length === 0 ? (
                <p className="text-sm text-gray-400 italic p-3 rounded-lg bg-gray-50 dark:bg-gray-900">No members</p>
              ) : (
                <div className="space-y-2">
                  {activeTeam.members.map((m) => (
                    <div key={m.id} className="flex justify-between items-center p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={m.name} />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{m.name}</span>
                        {activeTeam.lead_technician_id === m.id && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 text-xs font-medium"><Crown size={10} /> Lead</span>
                        )}
                      </div>
                      <button
                        onClick={() => handleRemoveMember(m.id)}
                        disabled={busyTechId === m.id}
                        className="px-2.5 py-1 rounded-md text-red-500 text-xs font-medium hover:bg-red-500/10 disabled:opacity-50 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-3 mb-2">
                <p className="text-xs font-bold text-gray-500 uppercase">Add Field Technician</p>
                {techsNotInActiveTeam.length > 5 && (
                  <div className="relative">
                    <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input type="text" value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} placeholder="Search..." className={`${inputCls} !py-1 !text-sm pl-8 w-40`} />
                  </div>
                )}
              </div>
              {techsNotInActiveTeam.length === 0 ? (
                <p className="text-sm text-gray-400 italic p-3 rounded-lg bg-gray-50 dark:bg-gray-900">All technicians are already in this team.</p>
              ) : addableTechs.length === 0 ? (
                <p className="text-sm text-gray-400 italic p-3 rounded-lg bg-gray-50 dark:bg-gray-900">No technicians match your search.</p>
              ) : (
                <div className="space-y-2">
                  {addableTechs.map((tech) => (
                    <div key={tech.id} className="flex justify-between items-center p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={tech.name} />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{tech.name}</span>
                      </div>
                      <button
                        onClick={() => handleAddMember(tech.id)}
                        disabled={busyTechId === tech.id}
                        className="px-2.5 py-1 rounded-md text-blue-500 text-xs font-medium hover:bg-blue-500/10 disabled:opacity-50 flex items-center gap-1 transition-colors"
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
    </div>
  );
}

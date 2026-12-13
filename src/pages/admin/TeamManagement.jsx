import { useState, useEffect } from 'react';
import { Users, Plus, Trash2, Edit, X, UserPlus, UserMinus, Crown, AlertCircle, CheckCircle } from 'lucide-react';
import { teamsApi, ticketsApi } from '../../lib/api';
import { useTerminology } from '../../TerminologyContext';

export default function TeamManagement() {
  const { t, tp } = useTerminology(); // Uses your existing terminology context!
  const [teams, setTeams] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [form, setForm] = useState({ name: '', description: '', lead_technician_id: '' });
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [activeTeam, setActiveTeam] = useState(null);

  const fetchAll = async () => {
    try {
      const [teamsData, techsData] = await Promise.all([
        teamsApi.list().catch(() => []),
        ticketsApi.listTechnicians().catch(() => []),
      ]);
      setTeams(teamsData);
      setTechnicians(techsData);
    } catch (err) {
      showMessage('error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 15000);
    return () => clearInterval(interval);
  }, []);

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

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
    setActiveTeam(team);
    setMembersModalOpen(true);
  };

  const handleAddMember = async (techId) => {
    try {
      await teamsApi.addMember(activeTeam.id, techId);
      const refreshed = await teamsApi.list();
      setTeams(refreshed);
      setActiveTeam(refreshed.find(t => t.id === activeTeam.id));
    } catch (err) {
      showMessage('error', err.response?.data?.detail || 'Add failed');
    }
  };

  const handleRemoveMember = async (techId) => {
    try {
      await teamsApi.removeMember(activeTeam.id, techId);
      const refreshed = await teamsApi.list();
      setTeams(refreshed);
      setActiveTeam(refreshed.find(t => t.id === activeTeam.id));
    } catch (err) {
      showMessage('error', err.response?.data?.detail || 'Remove failed');
    }
  };

  if (loading) return <p className="text-gray-500">Loading teams...</p>;

  const techsNotInActiveTeam = activeTeam
    ? technicians.filter(t => !(activeTeam.members || []).some(m => m.id === t.id))
    : [];

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Team Management</h1>
          <p className="text-gray-500 dark:text-gray-400">Group {tp('engineers', 'Field Technicians')} into teams for dispatch and analytics.</p>
        </div>
        <button onClick={openCreate} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2">
          <Plus size={16} /> Create Team
        </button>
      </div>

      {message.text && (
        <div className={`mb-4 p-3 rounded-lg flex items-center gap-2 ${message.type === 'success' ? 'bg-green-100 dark:bg-green-900/30 border border-green-500 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 border border-red-500 text-red-700 dark:text-red-300'}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {message.text}
        </div>
      )}

      {teams.length === 0 ? (
        <div className="rounded-lg border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-12 text-center">
          <Users size={48} className="mx-auto mb-3 text-gray-400" />
          <p className="text-gray-500">No teams yet. Create your first team to start assigning group jobs.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map(team => {
            const members = team.members || [];
            const lead = technicians.find(t => t.id === team.lead_technician_id);
            return (
              <div key={team.id} className="rounded-lg border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 overflow-hidden">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-900 dark:text-white truncate">{team.name}</h3>
                      {team.description && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{team.description}</p>}
                      {lead && (
                        <div className="flex items-center gap-1 mt-2 text-xs text-yellow-600 dark:text-yellow-400">
                          <Crown size={12} /> Lead: {lead.name}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1 ml-2">
                      <button onClick={() => openEdit(team)} className="p-1.5 rounded border border-blue-500/50 text-blue-500" title="Edit"><Edit size={14} /></button>
                      <button onClick={() => handleDelete(team)} className="p-1.5 rounded border border-red-500/50 text-red-500" title="Delete"><Trash2 size={14} /></button>
                    </div>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-xs font-bold text-gray-500 uppercase">Members ({members.length})</p>
                    <button onClick={() => openMembers(team)} className="text-xs text-blue-500 hover:underline flex items-center gap-1">
                      <UserPlus size={12} /> Manage
                    </button>
                  </div>
                  {members.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">No members yet</p>
                  ) : (
                    <div className="space-y-1">
                      {members.map(m => (
                        <div key={m.id} className="flex items-center justify-between text-sm">
                          <span className="text-gray-700 dark:text-gray-300 truncate">{m.name}</span>
                          <button onClick={() => openMembers(team)} className="text-gray-400 hover:text-red-500" title="Remove">
                            <UserMinus size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Team Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md border border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">{editingTeam ? 'Edit Team' : 'Create Team'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-gray-500"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Team Name</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Team Lead (optional)</label>
                <select value={form.lead_technician_id} onChange={(e) => setForm({ ...form, lead_technician_id: e.target.value })} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white">
                  <option value="">No lead</option>
                  {technicians.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium">Cancel</button>
                <button type="submit" className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold">{editingTeam ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Members Modal */}
      {membersModalOpen && activeTeam && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg border border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Members of {activeTeam.name}</h2>
              <button onClick={() => setMembersModalOpen(false)} className="text-gray-500"><X size={20} /></button>
            </div>
            <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase mb-2">Current Members</p>
                {(activeTeam.members || []).length === 0 ? (
                  <p className="text-sm text-gray-400 italic">No members</p>
                ) : (
                  <div className="space-y-2">
                    {activeTeam.members.map(m => (
                      <div key={m.id} className="flex justify-between items-center p-2 rounded bg-gray-50 dark:bg-gray-900">
                        <span className="text-sm text-gray-700 dark:text-gray-300">{m.name}</span>
                        <button onClick={() => handleRemoveMember(m.id)} className="text-red-500 text-xs font-medium hover:underline">Remove</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase mb-2">Add Field Technician</p>
                {techsNotInActiveTeam.length === 0 ? (
                  <p className="text-sm text-gray-400 italic">All technicians are already in this team.</p>
                ) : (
                  <div className="space-y-2">
                    {techsNotInActiveTeam.map(t => (
                      <div key={t.id} className="flex justify-between items-center p-2 rounded bg-gray-50 dark:bg-gray-900">
                        <span className="text-sm text-gray-700 dark:text-gray-300">{t.name}</span>
                        <button onClick={() => handleAddMember(t.id)} className="text-blue-500 text-xs font-medium hover:underline">Add</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
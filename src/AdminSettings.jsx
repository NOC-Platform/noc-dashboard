import { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, UserPlus, Search, CheckCircle, Trash2, Power, PowerOff, Edit, X, AlertCircle,
  Users, UserCheck, UserX, MapPin, Mail, Phone, AlertTriangle
} from 'lucide-react';
import { useTerminology } from './TerminologyContext'; // ADDED TERMINOLOGY

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const REGIONS = ["Ahafo", "Ashanti", "Bono", "Bono East", "Central", "Eastern", "Greater Accra", "North East", "Northern", "Oti", "Savannah", "Upper East", "Upper West", "Volta", "Western", "Western North"];

const SPECIALTIES = [
  { value: 'fiber', label: 'Fiber & FTTH' },
  { value: 'routing', label: 'Routing & Switching' },
  { value: 'wireless', label: 'Wireless & WISP' },
  { value: 'general', label: 'General Support' },
  { value: 'security', label: 'Network Security & Firewalls' },
  { value: 'datacenter', label: 'Data Center Operations' },
  { value: 'power', label: 'Power & Backup Systems' },
  { value: 'transmission', label: 'Transmission & Microwave' },
  { value: 'customer_premises', label: 'Customer Premises (CPE)' },
  { value: 'noc', label: 'NOC & Monitoring' },
];

const EMPTY_FORM = {
  name: '', email: '', password: '', region: 'Greater Accra', primary_phone: '', secondary_phone: '', specialty: 'fiber'
};

const INPUT_CLS =
  'w-full border rounded-lg px-3 py-2 text-sm outline-none transition-colors bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400 dark:bg-gray-900 dark:border-gray-600 dark:text-white dark:placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

const specialtyLabel = (value) =>
  SPECIALTIES.find(s => s.value === (value || '').toLowerCase())?.label || value || '—';

const AVATAR_COLORS = [
  'from-blue-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-violet-500 to-purple-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-cyan-500 to-sky-600',
];

/* ---------- module-level components (never declare these inside AdminSettings) ---------- */

function Avatar({ name }) {
  const initials = (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || '?';
  const color = AVATAR_COLORS[(name || '').length % AVATAR_COLORS.length];
  return (
    <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${color} text-white text-sm font-bold flex items-center justify-center shrink-0`}>
      {initials}
    </div>
  );
}

function StatusPill({ status }) {
  const active = status === 'available';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-green-500' : 'bg-red-500'}`} />
      {active ? 'ACTIVE' : 'SUSPENDED'}
    </span>
  );
}

function SummaryCard({ icon: Icon, label, value, tone }) {
  const tones = {
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
    violet: 'bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400',
  };
  return (
    <div className="rounded-xl border shadow-sm p-4 flex items-center gap-4 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
      <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${tones[tone]}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-3xl font-bold text-gray-900 dark:text-white leading-tight">{value}</p>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">{label}</label>
      {children}
    </div>
  );
}

function IconButton({ title, onClick, tone, children }) {
  const tones = {
    blue: 'border-blue-500/50 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20',
    orange: 'border-orange-500/50 text-orange-500 hover:bg-orange-500/10',
    green: 'border-green-500/50 text-green-500 hover:bg-green-500/10',
    red: 'border-red-500/50 text-red-500 hover:bg-red-500/10',
  };
  return (
    <button onClick={onClick} title={title} aria-label={title} className={`p-1.5 rounded-lg border transition-colors ${tones[tone]}`}>
      {children}
    </button>
  );
}

function SkeletonRows() {
  return Array.from({ length: 5 }).map((_, i) => (
    <tr key={i} className="animate-pulse">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700" />
          <div className="space-y-2">
            <div className="h-3 w-32 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-3 w-44 rounded bg-gray-200 dark:bg-gray-700" />
          </div>
        </div>
      </td>
      <td className="px-6 py-4"><div className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-700" /></td>
      <td className="px-6 py-4"><div className="h-5 w-24 rounded bg-gray-200 dark:bg-gray-700" /></td>
      <td className="px-6 py-4"><div className="h-5 w-20 rounded-full bg-gray-200 dark:bg-gray-700" /></td>
      <td className="px-6 py-4"><div className="h-7 w-24 ml-auto rounded bg-gray-200 dark:bg-gray-700" /></td>
    </tr>
  ));
}

function ConfirmDialog({ title, body, confirmLabel, busy, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4" onMouseDown={onCancel}>
      <div
        className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md border border-gray-200 dark:border-gray-700 overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="p-6 flex gap-4">
          <div className="w-11 h-11 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{body}</p>
          </div>
        </div>
        <div className="px-6 py-4 flex justify-end gap-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold disabled:opacity-50">
            {busy ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- page ---------- */

export default function AdminSettings() {
  const { t, tp } = useTerminology(); // USE HOOK
  const [engineers, setEngineers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Added 'password' to the form state
  const [form, setForm] = useState(EMPTY_FORM);

  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const messageTimer = useRef(null);

  const fetchEngineers = async () => {
    try {
      const res = await axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } });
      setEngineers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => { fetchEngineers(); }, []);

  useEffect(() => {
    return () => {
      if (messageTimer.current) clearTimeout(messageTimer.current);
    };
  }, []);

  // Escape closes whichever dialog is on top
  useEffect(() => {
    if (!showModal && !deleteTarget) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (deleteTarget) setDeleteTarget(null);
      else setShowModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showModal, deleteTarget]);

  const showMessage = (type, text) => {
    if (messageTimer.current) clearTimeout(messageTimer.current);
    setMessage({ type, text });
    messageTimer.current = setTimeout(() => {
      setMessage({ type: '', text: '' });
    }, 5000);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEditModal = (eng) => {
    setEditingId(eng.id);
    let cleanRegion = eng.region ? eng.region.replace(' Region', '').trim() : 'Greater Accra';
    if (cleanRegion === 'Unknown') cleanRegion = 'Greater Accra';

    setForm({
      name: eng.name || '',
      email: eng.email || '',
      password: '', // Leave password blank when editing
      region: cleanRegion,
      primary_phone: eng.primary_phone || '',
      secondary_phone: eng.secondary_phone || '',
      specialty: eng.specialty ? eng.specialty.toLowerCase() : 'fiber'
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (messageTimer.current) clearTimeout(messageTimer.current);
    setMessage({ type: '', text: '' });

    try {
      let cleanRegion = form.region.replace(' Region', '').trim();
      if (!cleanRegion || cleanRegion === 'Unknown') cleanRegion = 'Greater Accra';

      const payload = {
        ...form,
        region: cleanRegion
      };

      if (editingId) {
        // Don't send password on edit
        delete payload.password;
        await axios.put(`${API_URL}/technicians/${editingId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        showMessage('success', `${t('engineers', 'Engineer')} updated successfully!`);
      } else {
        await axios.post(`${API_URL}/technicians/`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        showMessage('success', `${t('engineers', 'Engineer')} added successfully! They can now log in with their email and password.`);
      }

      setShowModal(false);

      if (editingId) {
        setEngineers(prev => prev.map(e => e.id === editingId ? { ...e, ...payload } : e));
      }

      fetchEngineers();

    } catch (err) {
      let errorMsg = `Failed to save ${t('engineers', 'engineer').toLowerCase()}.`;
      const detail = err.response?.data?.detail;

      if (typeof detail === 'string') {
        errorMsg = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        errorMsg = detail[0].msg || JSON.stringify(detail[0]);
      }

      showMessage('error', errorMsg);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === 'offline' ? 'available' : 'offline';
    try {
      await axios.put(`${API_URL}/technicians/${id}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchEngineers();
    } catch (err) {
      showMessage('error', 'Failed to update status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await axios.delete(`${API_URL}/technicians/${deleteTarget.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDeleteTarget(null);
      fetchEngineers();
    } catch (err) {
      setDeleteTarget(null);
      showMessage('error', `Failed to delete ${t('engineers', 'engineer').toLowerCase()}. They may have assigned tickets.`);
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const active = engineers.filter(e => e.status === 'available').length;
    const regions = new Set(engineers.map(e => e.region).filter(Boolean)).size;
    return { total: engineers.length, active, suspended: engineers.length - active, regions };
  }, [engineers]);

  const filteredEngineers = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return engineers
      .filter(eng =>
        (eng.name || '').toLowerCase().includes(q) ||
        (eng.email || '').toLowerCase().includes(q) ||
        (eng.region || '').toLowerCase().includes(q)
      )
      .filter(eng => statusFilter === 'all' || (statusFilter === 'active' ? eng.status === 'available' : eng.status !== 'available'))
      .filter(eng => specialtyFilter === 'all' || (eng.specialty || '').toLowerCase() === specialtyFilter)
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [engineers, searchTerm, statusFilter, specialtyFilter]);

  const filtersActive = searchTerm || statusFilter !== 'all' || specialtyFilter !== 'all';
  const clearFilters = () => { setSearchTerm(''); setStatusFilter('all'); setSpecialtyFilter('all'); };

  const STATUS_TABS = [
    { id: 'all', label: 'All', count: stats.total },
    { id: 'active', label: 'Active', count: stats.active },
    { id: 'suspended', label: 'Suspended', count: stats.suspended },
  ];

  return (
    <div className="max-w-7xl mx-auto">
{/*       <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white mb-6 transition-colors">
        <ArrowLeft size={16} /> Back to Dashboard
      </button> */}

      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
{/*         <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Manage {tp('engineers')}</h1>
          <p className="text-gray-500 dark:text-gray-400">Add, search, and manage your field operations team.</p>
        </div> */}
        <button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 shadow-sm transition-colors">
          <UserPlus size={16} /> Add {t('engineers', 'Engineer')}
        </button>
      </div>

      {message.text && (
        <div className={`mb-4 p-3 rounded-lg flex items-center gap-2 ${message.type === 'success' ? 'bg-green-100 dark:bg-green-900/30 border border-green-500 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 border border-red-500 text-red-700 dark:text-red-300'}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span className="flex-1">{message.text}</span>
          <button onClick={() => setMessage({ type: '', text: '' })} className="opacity-70 hover:opacity-100" aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <SummaryCard icon={Users} label={`Total ${tp('engineers')}`} value={stats.total} tone="blue" />
        <SummaryCard icon={UserCheck} label="Active" value={stats.active} tone="green" />
        <SummaryCard icon={UserX} label="Suspended" value={stats.suspended} tone="red" />
        <SummaryCard icon={MapPin} label="Regions Covered" value={stats.regions} tone="violet" />
      </div>

      <div className="rounded-xl border shadow-lg overflow-hidden flex flex-col bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 space-y-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {t('engineers', 'Engineer')} Directory ({filteredEngineers.length}{filtersActive ? ` of ${engineers.length}` : ''})
            </h2>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
              <input
                type="text"
                placeholder="Search name, email, region..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`${INPUT_CLS} pl-10 pr-9`}
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200" aria-label="Clear search">
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-lg bg-gray-100 dark:bg-gray-900 w-fit">
              {STATUS_TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${statusFilter === tab.id ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white' : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'}`}
                >
                  {tab.label} <span className="text-xs text-gray-400 dark:text-gray-500 ml-1">{tab.count}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <select
                value={specialtyFilter}
                onChange={(e) => setSpecialtyFilter(e.target.value)}
                className={`${INPUT_CLS} w-auto`}
                aria-label="Filter by specialty"
              >
                <option value="all">All specialties</option>
                {SPECIALTIES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              {filtersActive && (
                <button onClick={clearFilters} className="text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 whitespace-nowrap">
                  Clear filters
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm">
            <thead className="uppercase text-xs bg-gray-50 text-gray-500 dark:bg-gray-900 dark:text-gray-400">
              <tr>
                <th className="px-6 py-3">{t('engineers', 'Engineer')}</th>
                <th className="px-6 py-3">Contact & Region</th>
                <th className="px-6 py-3">Specialty</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {fetching && <SkeletonRows />}

              {!fetching && filteredEngineers.map(eng => (
                <tr key={eng.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={eng.name} />
                      <div className="min-w-0">
                        <div className="font-bold text-gray-900 dark:text-white">{eng.name}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                          <Mail size={12} /> {eng.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-gray-900 dark:text-white flex items-center gap-1.5">
                      <Phone size={14} className="text-gray-400" />
                      <span>{eng.primary_phone} {eng.secondary_phone && <span className="text-gray-500">/ {eng.secondary_phone}</span>}</span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                      <MapPin size={12} /> {eng.region}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200 whitespace-nowrap">
                      {eng.specialty}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <StatusPill status={eng.status} />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                      <IconButton title="Edit" tone="blue" onClick={() => openEditModal(eng)}>
                        <Edit size={16} />
                      </IconButton>
                      <IconButton
                        title={eng.status === 'available' ? `Suspend ${t('engineers', 'Engineer')}` : `Activate ${t('engineers', 'Engineer')}`}
                        tone={eng.status === 'available' ? 'orange' : 'green'}
                        onClick={() => handleToggleStatus(eng.id, eng.status)}
                      >
                        {eng.status === 'available' ? <PowerOff size={16} /> : <Power size={16} />}
                      </IconButton>
                      <IconButton title={`Delete ${t('engineers', 'Engineer')}`} tone="red" onClick={() => setDeleteTarget(eng)}>
                        <Trash2 size={16} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}

              {!fetching && filteredEngineers.length === 0 && (
                <tr>
                  <td colSpan="5" className="text-center py-16 text-gray-500">
                    <div className="mx-auto w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-900 flex items-center justify-center mb-3">
                      <Users size={22} className="text-gray-400" />
                    </div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      No {t('engineers', 'engineers').toLowerCase()} found.
                    </p>
                    {filtersActive && (
                      <button onClick={clearFilters} className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400">
                        Clear filters
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onMouseDown={() => setShowModal(false)}>
          <div
            className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg border border-gray-200 dark:border-gray-700 overflow-hidden"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  {editingId ? <Edit size={18} /> : <UserPlus size={18} />}
                </div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editingId ? `Edit ${t('engineers', 'Engineer')}` : `Add New ${t('engineers', 'Engineer')}`}
                </h2>
              </div>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300" aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <Field label="Full Name">
                <input type="text" required autoFocus value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className={INPUT_CLS} />
              </Field>
              <Field label="Email Address">
                <input type="email" required value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} className={INPUT_CLS} />
              </Field>

              {/* Password field (Only shows when creating) */}
              {!editingId && (
                <Field label="Login Password">
                  <input
                    type="text"
                    required
                    value={form.password}
                    onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Set a password for the engineer"
                    className={INPUT_CLS}
                  />
                </Field>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Region">
                  <select value={form.region} onChange={(e) => setForm(f => ({ ...f, region: e.target.value }))} className={INPUT_CLS}>
                    {REGIONS.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Specialty">
                  <select value={form.specialty} onChange={(e) => setForm(f => ({ ...f, specialty: e.target.value }))} className={INPUT_CLS}>
                    {SPECIALTIES.map(s => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Primary Phone">
                  <input type="text" required value={form.primary_phone} onChange={(e) => setForm(f => ({ ...f, primary_phone: e.target.value }))} className={INPUT_CLS} />
                </Field>
                <Field label="Secondary Phone (Optional)">
                  <input type="text" value={form.secondary_phone} onChange={(e) => setForm(f => ({ ...f, secondary_phone: e.target.value }))} className={INPUT_CLS} />
                </Field>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-50 transition-colors">
                  {loading ? 'Saving...' : (editingId ? 'Save Changes' : `Create ${t('engineers', 'Engineer')}`)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete ${deleteTarget.name}?`}
          body={`This will permanently delete this ${t('engineers', 'engineer').toLowerCase()} and their login account.`}
          confirmLabel="Delete"
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

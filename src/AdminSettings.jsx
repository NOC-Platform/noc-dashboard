import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  UserPlus, Search, CheckCircle, Trash2, Power, PowerOff, Edit, X, AlertCircle,
  Users, UserCheck, UserX, MapPin, Mail, Phone, AlertTriangle, Eye, EyeOff, Play, Zap,
} from 'lucide-react';
import { useTerminology } from './TerminologyContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const BOTTOM_GAP = 24;
const MIN_HEIGHT = 420;

const REGIONS = ['Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern', 'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah', 'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'];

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
  name: '', email: '', password: '', region: 'Greater Accra',
  primary_phone: '', secondary_phone: '',
  specialty: 'fiber',
  specialties: ['fiber'],
};

const INPUT_CLS = 'w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:bg-gray-900 dark:border-gray-600 dark:text-white dark:placeholder-gray-500';
const TOOLBAR_CONTROL = 'h-9 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white';

const specialtyLabel = (value) =>
  SPECIALTIES.find((s) => s.value === (value || '').toLowerCase())?.label || value || '—';

const AVATAR_COLORS = ['from-blue-500 to-indigo-600', 'from-emerald-500 to-teal-600', 'from-violet-500 to-purple-600', 'from-amber-500 to-orange-600', 'from-rose-500 to-pink-600', 'from-cyan-500 to-sky-600'];

const isActive = (e) => (e.status || '').toLowerCase() === 'available';

const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const isForcedTodayDate = (dateStr) => {
  if (!dateStr) return false;
  return String(dateStr).slice(0, 10) === todayISO();
};

const isOnShift = (e) => {
  if ((e.status || '').toLowerCase() === 'offline') return false;
  if (e.on_shift !== undefined) return e.on_shift === true;
  if (e.force_shift_locked === true) return false;
  const now = new Date();
  const inWindow = now.getHours() >= 6 && now.getHours() < 18;
  const forcedToday = e.forced_today === true || e.force_shift_date === todayISO();
  return forcedToday || ((e.status || '').toLowerCase() === 'available' && inWindow);
};

/* ─── CHIP / TAG MULTI-SELECT FOR SPECIALTIES ─── */
function SpecialtyChipInput({ value, onChange }) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const boxRef = useRef(null);

  const selected = value || [];
  const q = query.trim().toLowerCase();
  const suggestions = SPECIALTIES
    .filter((s) => !selected.includes(s.value))
    .filter((s) => !q || s.label.toLowerCase().includes(q) || s.value.includes(q));

  const add = (val) => {
    if (!selected.includes(val)) onChange([...selected, val]);
    setQuery('');
  };
  const remove = (val) => onChange(selected.filter((v) => v !== val));

  useEffect(() => {
    const onDoc = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setFocused(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div ref={boxRef} className="relative">
      <div
        className={`${INPUT_CLS} flex min-h-[42px] flex-wrap items-center gap-1.5 pr-2 ${focused ? 'border-blue-500 ring-2 ring-blue-500/20' : ''}`}
        onClick={() => boxRef.current?.querySelector('input')?.focus()}
      >
        {selected.map((val) => (
          <span key={val} className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
            {specialtyLabel(val)}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); remove(val); }}
              aria-label={`Remove ${specialtyLabel(val)}`}
              className="rounded-full p-0.5 hover:bg-blue-200 dark:hover:bg-blue-500/30"
            >
              <X size={11} />
            </button>
          </span>
        ))}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          placeholder={selected.length === 0 ? 'Search specialties…' : ''}
          className="min-w-[80px] flex-1 border-0 bg-transparent p-1 text-sm outline-none placeholder-gray-400"
        />
      </div>

      {focused && suggestions.length > 0 && (
        <div className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-xl dark:border-gray-600 dark:bg-gray-800">
          {suggestions.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => add(s.value)}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-gray-700 hover:bg-blue-50 dark:text-gray-200 dark:hover:bg-blue-500/10"
            >
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      )}

      {focused && suggestions.length === 0 && query && (
        <div className="absolute z-20 mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-500 shadow-xl dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
          No matching specialties
        </div>
      )}
    </div>
  );
}

function Avatar({ name }) {
  const initials = (name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
  const color = AVATAR_COLORS[(name || '').length % AVATAR_COLORS.length];
  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${color} text-sm font-bold text-white`}>
      {initials}
    </div>
  );
}

function StatusPill({ status }) {
  const active = (status || '').toLowerCase() === 'available';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-red-500'}`} />
      {active ? 'Active' : 'Suspended'}
    </span>
  );
}

function ShiftPill({ onShift }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${onShift ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${onShift ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
      {onShift ? 'On Shift' : 'Off Shift'}
    </span>
  );
}

function SpecialtyChipList({ specialties }) {
  const list = Array.isArray(specialties) && specialties.length > 0 ? specialties : [];
  if (list.length === 0) {
    return <span className="text-xs text-gray-400">—</span>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {list.map((s) => (
        <span key={s} className="inline-block whitespace-nowrap rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
          {specialtyLabel(s)}
        </span>
      ))}
    </div>
  );
}

function ForcedChip() {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
      <Zap size={10} /> Forced
    </span>
  );
}

function SummaryCard({ icon: Icon, label, value, tone }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    red: 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
  };
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-gray-500 dark:text-gray-400 sm:text-sm">{label}</p>
        <p className="text-2xl font-bold leading-tight tabular-nums tracking-tight text-gray-900 dark:text-white">{value}</p>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">{label}</label>
      {children}
    </div>
  );
}

function IconButton({ title, onClick, tone, disabled, children }) {
  const tones = {
    blue: 'hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 dark:hover:border-blue-500/50 dark:hover:bg-blue-500/10 dark:hover:text-blue-400',
    orange: 'hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600 dark:hover:border-orange-500/50 dark:hover:bg-orange-500/10 dark:hover:text-orange-400',
    green: 'hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:border-emerald-500/50 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400',
    red: 'hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-500/50 dark:hover:bg-red-500/10 dark:hover:text-red-400',
  };
  return (
    <button onClick={onClick} disabled={disabled} title={title} aria-label={title}
      className={`rounded-lg border border-gray-200 p-1.5 text-gray-500 transition-colors disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:text-gray-400 ${tones[tone]}`}>
      {children}
    </button>
  );
}

function LoadingRows() {
  return (
    <div aria-busy="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex animate-pulse items-center gap-6 px-5 py-4">
          <div className="h-10 w-10 shrink-0 rounded-full bg-gray-200 dark:bg-gray-700" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-40 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-3 w-56 rounded bg-gray-200 dark:bg-gray-700" />
          </div>
          <div className="hidden h-5 w-28 rounded-full bg-gray-200 dark:bg-gray-700 md:block" />
          <div className="h-5 w-20 rounded-full bg-gray-200 dark:bg-gray-700" />
        </div>
      ))}
    </div>
  );
}

function ConfirmDialog({ title, body, confirmLabel, busyLabel, busy, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onMouseDown={onCancel}>
      <div role="alertdialog" aria-modal="true"
        className="w-full max-w-md overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-800"
        onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex gap-4 p-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{body}</p>
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-700 dark:bg-gray-900">
          <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">Cancel</button>
          <button type="button" onClick={onConfirm} disabled={busy} className="rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50">
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminSettings() {
  const { t, tp } = useTerminology();
  const [engineers, setEngineers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [busyIds, setBusyIds] = useState(() => new Set());

  const [showModal, setShowModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [height, setHeight] = useState(null);

  const token = localStorage.getItem('token');
  const authConfig = { headers: { Authorization: `Bearer ${token}` } };

  const rootRef = useRef(null);
  const messageTimer = useRef(null);

  const engineerWord = t('engineers', 'Engineer');
  const engineerLower = engineerWord.toLowerCase();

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

  const fetchEngineers = async () => {
    try {
      const res = await axios.get(`${API_URL}/technicians/`, authConfig);
      setEngineers(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchEngineers();
    const interval = setInterval(() => { if (!document.hidden) fetchEngineers(); }, 30_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => () => { if (messageTimer.current) clearTimeout(messageTimer.current); }, []);

  useEffect(() => {
    if (!showModal && !deleteTarget) return undefined;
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
    messageTimer.current = setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const setBusy = (id, on) => setBusyIds((prev) => {
    const next = new Set(prev);
    if (on) next.add(id); else next.delete(id);
    return next;
  });

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowPassword(false);
    setShowModal(true);
  };

  const openEditModal = (eng) => {
    setEditingId(eng.id);
    let cleanRegion = eng.region ? eng.region.replace(' Region', '').trim() : 'Greater Accra';
    if (cleanRegion === 'Unknown') cleanRegion = 'Greater Accra';
    const specs = (eng.specialties && eng.specialties.length > 0)
      ? eng.specialties.map((s) => s.toLowerCase())
      : (eng.specialty ? [eng.specialty.toLowerCase()] : ['fiber']);
    setForm({
      name: eng.name || '',
      email: eng.email || '',
      password: '',
      region: cleanRegion,
      primary_phone: eng.primary_phone || '',
      secondary_phone: eng.secondary_phone || '',
      specialty: specs[0] || 'fiber',
      specialties: specs,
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
      const specs = (form.specialties && form.specialties.length > 0) ? form.specialties : ['general'];
      const payload = {
        ...form,
        region: cleanRegion,
        specialty: specs[0],         // primary = first chip
        specialties: specs,          // full list
      };

      if (editingId) {
        delete payload.password;
        await axios.put(`${API_URL}/technicians/${editingId}`, payload, authConfig);
        showMessage('success', `${engineerWord} updated successfully.`);
      } else {
        await axios.post(`${API_URL}/technicians/`, payload, authConfig);
        showMessage('success', `${engineerWord} added. They can now log in with their email and password.`);
      }

      setShowModal(false);
      if (editingId) {
        setEngineers((prev) => prev.map((x) => (x.id === editingId ? { ...x, ...payload } : x)));
      }
      fetchEngineers();
    } catch (err) {
      let errorMsg = `Failed to save ${engineerLower}.`;
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') errorMsg = detail;
      else if (Array.isArray(detail) && detail.length > 0) errorMsg = detail[0].msg || JSON.stringify(detail[0]);
      showMessage('error', errorMsg);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    const isCurrentlyOffline = (currentStatus || '').toLowerCase() === 'offline';
    const newStatus = isCurrentlyOffline ? 'AVAILABLE' : 'OFFLINE';
    setBusy(id, true);
    try {
      await axios.put(`${API_URL}/technicians/${id}/status`, { status: newStatus }, authConfig);
      await fetchEngineers();
    } catch (err) {
      showMessage('error', 'Failed to update status.');
    } finally {
      setBusy(id, false);
    }
  };

  const handleForceShift = async (eng) => {
    const isForcedToday = isForcedTodayDate(eng.force_shift_date);
    setBusy(eng.id, true);
    try {
      if (isForcedToday) {
        await axios.delete(`${API_URL}/technicians/${eng.id}/force-shift`, authConfig);
        showMessage('success', `Forced shift ended for ${eng.name}. Tracking stopped.`);
      } else {
        await axios.post(`${API_URL}/technicians/${eng.id}/force-shift`, {}, authConfig);
        showMessage('success', `Shift started for ${eng.name}. They will see their jobs within 5s.`);
      }
      await fetchEngineers();
    } catch (err) {
      const detail = err.response?.data?.detail;
      showMessage('error', typeof detail === 'string' ? detail : 'Failed to update shift.');
    } finally {
      setBusy(eng.id, false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await axios.delete(`${API_URL}/technicians/${deleteTarget.id}`, authConfig);
      setDeleteTarget(null);
      fetchEngineers();
    } catch (err) {
      setDeleteTarget(null);
      showMessage('error', `Failed to delete ${engineerLower}. They may have assigned tickets.`);
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const active = engineers.filter(isActive).length;
    const regions = new Set(engineers.map((e) => e.region).filter(Boolean)).size;
    const forced = engineers.filter((e) => isForcedTodayDate(e.force_shift_date)).length;
    const onShift = engineers.filter(isOnShift).length;
    return { total: engineers.length, active, suspended: engineers.length - active, regions, forced, onShift };
  }, [engineers]);

  const filteredEngineers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return engineers
      .filter((eng) =>
        !q
        || (eng.name || '').toLowerCase().includes(q)
        || (eng.email || '').toLowerCase().includes(q)
        || (eng.region || '').toLowerCase().includes(q)
        || (eng.specialties || []).some((s) => s.toLowerCase().includes(q))
        || (eng.specialty || '').toLowerCase().includes(q))
      .filter((eng) => statusFilter === 'all' || (statusFilter === 'active' ? isActive(eng) : !isActive(eng)))
      .filter((eng) => {
        if (specialtyFilter === 'all') return true;
        const specs = (eng.specialties || []).map((s) => s.toLowerCase());
        if (specs.length > 0) return specs.includes(specialtyFilter);
        return (eng.specialty || '').toLowerCase() === specialtyFilter;
      })
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [engineers, searchTerm, statusFilter, specialtyFilter]);

  const filtersActive = searchTerm.trim() !== '' || statusFilter !== 'all' || specialtyFilter !== 'all';
  const clearFilters = () => { setSearchTerm(''); setStatusFilter('all'); setSpecialtyFilter('all'); };

  const STATUS_TABS = [
    { id: 'all', label: 'All', count: stats.total },
    { id: 'active', label: 'Active', count: stats.active },
    { id: 'suspended', label: 'Suspended', count: stats.suspended },
  ];

  const rowActions = (eng) => {
    const isForcedToday = isForcedTodayDate(eng.force_shift_date);
    const isSuspended = (eng.status || '').toLowerCase() === 'offline';
    const isBusy = busyIds.has(eng.id);

    const btnBase =
      'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap';

    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {!isSuspended && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleForceShift(eng)}
            title={isForcedToday ? `Force-end shift for ${eng.name}` : `Start ${eng.name}'s shift now`}
            className={`${btnBase} border ${isForcedToday
                ? 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-500/40 dark:bg-orange-500/10 dark:text-orange-300 dark:hover:bg-orange-500/20'
                : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20'
              }`}
          >
            {isForcedToday ? <PowerOff size={13} /> : <Play size={13} />}
            {isForcedToday ? 'End Shift' : 'Start Shift'}
          </button>
        )}

        <button
          type="button"
          onClick={() => openEditModal(eng)}
          title="Edit"
          className={`${btnBase} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700`}
        >
          <Edit size={13} />
          Edit
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleToggleStatus(eng.id, eng.status)}
          title={isActive(eng) ? `Suspend ${engineerWord}` : `Activate ${engineerWord}`}
          className={`${btnBase} border ${isActive(eng)
              ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20'
              : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20'
            }`}
        >
          {isActive(eng) ? <PowerOff size={13} /> : <Power size={13} />}
          {isActive(eng) ? 'Suspend' : 'Activate'}
        </button>

        <button
          type="button"
          onClick={() => setDeleteTarget(eng)}
          title={`Delete ${engineerWord}`}
          className={`${btnBase} border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20`}
        >
          <Trash2 size={13} />
          Delete
        </button>
      </div>
    );
  };

  return (
    <div ref={rootRef} style={height ? { height } : undefined} className="flex min-h-0 flex-col gap-3 lg:gap-4">
      {/* Toolbar */}
      <div className="flex shrink-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="inline-flex w-fit rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800">
          {STATUS_TABS.map((tab) => (
            <button key={tab.id} onClick={() => setStatusFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${statusFilter === tab.id ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white' : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'}`}>
              {tab.label} <span className="ml-1 text-xs opacity-60">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 xl:justify-end">
          <div className="relative min-w-[11rem] flex-1 xl:w-64 xl:flex-none">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder={`Search ${tp('engineers').toLowerCase()}`} value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`${TOOLBAR_CONTROL} w-full pl-9 pr-8`} />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
                <X size={14} />
              </button>
            )}
          </div>
          <select value={specialtyFilter} onChange={(e) => setSpecialtyFilter(e.target.value)} className={`${TOOLBAR_CONTROL} px-3`}>
            <option value="all">All specialties</option>
            {SPECIALTIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          {filtersActive && (
            <button onClick={clearFilters} className="whitespace-nowrap px-1 text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400">Clear filters</button>
          )}
          <button onClick={openCreateModal}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500">
            <UserPlus size={16} /> Add {engineerWord}
          </button>
        </div>
      </div>

      {message.text && (
        <div role={message.type === 'error' ? 'alert' : 'status'}
          className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm ${message.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400' : 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400'}`}>
          {message.type === 'success' ? <CheckCircle size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
          <span className="flex-1">{message.text}</span>
          <button onClick={() => setMessage({ type: '', text: '' })} className="rounded p-0.5 opacity-70 hover:opacity-100"><X size={14} /></button>
        </div>
      )}

      {/* Summary */}
      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-4">
        <SummaryCard icon={Users} label={`Total ${tp('engineers').toLowerCase()}`} value={stats.total} tone="blue" />
        <SummaryCard icon={UserCheck} label="Active" value={stats.active} tone="green" />
        <SummaryCard icon={UserX} label="Suspended" value={stats.suspended} tone="red" />
        <SummaryCard icon={Zap} label="On Shift" value={stats.onShift} tone="green" />
        <SummaryCard icon={MapPin} label="Regions" value={stats.regions} tone="violet" />
      </div>

      {/* Directory */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        {fetching ? (
          <LoadingRows />
        ) : filteredEngineers.length === 0 ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-500">
              <Users size={22} />
            </span>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {filtersActive ? `No ${tp('engineers').toLowerCase()} match these filters` : `No ${tp('engineers').toLowerCase()} yet`}
            </p>
            {filtersActive ? (
              <button onClick={clearFilters} className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700">Clear filters</button>
            ) : (
              <button onClick={openCreateModal} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500">
                <UserPlus size={14} /> Add {engineerWord}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden min-h-0 flex-1 overflow-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-gray-50 text-xs font-semibold text-gray-500 shadow-[0_1px_0_0_rgba(0,0,0,0.06)] dark:bg-gray-900 dark:text-gray-400">
                  <tr>
                    <th className="px-5 py-3">{engineerWord}</th>
                    <th className="px-5 py-3">Contact and region</th>
                    <th className="px-5 py-3">Specialties</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Shift</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                  {filteredEngineers.map((eng) => {
                    const isForcedToday = isForcedTodayDate(eng.force_shift_date);
                    const onShift = isOnShift(eng);
                    return (
                      <tr key={eng.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/40">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={eng.name} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <div className="truncate font-semibold text-gray-900 dark:text-white">{eng.name}</div>
                                {isForcedToday && <ForcedChip />}
                              </div>
                              <div className="flex items-center gap-1 truncate text-xs text-gray-500 dark:text-gray-400">
                                <Mail size={12} className="shrink-0" /> {eng.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1.5 text-gray-900 dark:text-white">
                            <Phone size={14} className="shrink-0 text-gray-400" />
                            <span>{eng.primary_phone}</span>
                          </div>
                          <div className="mt-1 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                            <MapPin size={12} className="shrink-0" /> {eng.region}
                          </div>
                        </td>
                        <td className="px-5 py-3"><SpecialtyChipList specialties={eng.specialties?.length ? eng.specialties : [eng.specialty]} /></td>
                        <td className="px-5 py-3"><StatusPill status={eng.status} /></td>
                        <td className="px-5 py-3"><ShiftPill onShift={onShift} /></td>
                        <td className="px-5 py-3">{rowActions(eng)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="min-h-0 flex-1 divide-y divide-gray-100 overflow-y-auto md:hidden dark:divide-gray-700/60">
              {filteredEngineers.map((eng) => {
                const isForcedToday = isForcedTodayDate(eng.force_shift_date);
                const onShift = isOnShift(eng);
                return (
                  <li key={eng.id} className="space-y-3 px-4 py-3.5">
                    <div className="flex items-start gap-3">
                      <Avatar name={eng.name} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <div className="truncate text-sm font-semibold text-gray-900 dark:text-white">{eng.name}</div>
                          {isForcedToday && <ForcedChip />}
                        </div>
                        <div className="truncate text-xs text-gray-500 dark:text-gray-400">{eng.email}</div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <StatusPill status={eng.status} />
                        <ShiftPill onShift={onShift} />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-gray-500 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1"><Phone size={12} /> {eng.primary_phone}</span>
                      <span className="inline-flex items-center gap-1"><MapPin size={12} /> {eng.region}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <SpecialtyChipList specialties={eng.specialties?.length ? eng.specialties : [eng.specialty]} />
                      {rowActions(eng)}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="shrink-0 border-t border-gray-100 px-5 py-2 text-xs text-gray-500 dark:border-gray-700/60 dark:text-gray-400">
              Showing <span className="font-semibold tabular-nums text-gray-700 dark:text-gray-200">{filteredEngineers.length}</span> of {engineers.length}
              {stats.onShift > 0 && (
                <span className="ml-3 text-emerald-600 dark:text-emerald-400">
                  · <Zap size={11} className="inline -mt-0.5" /> {stats.onShift} on shift
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onMouseDown={() => setShowModal(false)}>
          <div
            role="dialog"
            aria-modal="true"
            className="flex h-full w-full max-w-md flex-col border-l border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-800"
            onMouseDown={(e) => e.stopPropagation()}
          >
            {/* Sticky Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-700 dark:bg-gray-900">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                  {editingId ? <Edit size={18} /> : <UserPlus size={18} />}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    {editingId ? `Edit ${engineerWord}` : `Add new ${engineerWord}`}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {editingId ? 'Update profile, region, and specialties' : 'Create a new field account'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-700 dark:hover:text-gray-200"
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Body */}
            <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                <Field label="Full name">
                  <input
                    type="text"
                    required
                    autoFocus
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </Field>

                <Field label="Email address">
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </Field>

                {!editingId && (
                  <Field label="Login password">
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={form.password}
                        onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                        className={`${INPUT_CLS} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </Field>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Region">
                    <select
                      value={form.region}
                      onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
                      className={INPUT_CLS}
                    >
                      {REGIONS.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Primary phone">
                    <input
                      type="text"
                      required
                      value={form.primary_phone}
                      onChange={(e) => setForm((f) => ({ ...f, primary_phone: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </Field>
                </div>

                <Field label="Specialties (select all that apply)">
                  <SpecialtyChipInput
                    value={form.specialties}
                    onChange={(vals) =>
                      setForm((f) => ({
                        ...f,
                        specialties: vals,
                        specialty: vals[0] || 'general',
                      }))
                    }
                  />
                </Field>

                <Field label="Secondary phone (optional)">
                  <input
                    type="text"
                    value={form.secondary_phone}
                    onChange={(e) => setForm((f) => ({ ...f, secondary_phone: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </Field>
              </div>

              {/* Sticky Footer */}
              <div className="flex shrink-0 justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-700 dark:bg-gray-900">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 disabled:opacity-50"
                >
                  {loading ? 'Saving...' : editingId ? 'Save changes' : `Create ${engineerWord}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog title={`Delete ${deleteTarget.name}?`} body={`This will permanently delete this ${engineerLower} and their login account.`} confirmLabel="Delete" busyLabel="Deleting..." busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
      )}
    </div>
  );
}
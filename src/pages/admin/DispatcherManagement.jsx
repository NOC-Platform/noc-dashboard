import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  UserPlus, Search, Power, PowerOff, Trash2, Edit, X, CheckCircle, AlertCircle, Lock,
  Users, UserCheck, UserX, Gauge, Mail, Phone, Eye, EyeOff, AlertTriangle,
} from 'lucide-react';
import { useTerminology } from '../../TerminologyContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_MS = 5000;

// Fit-to-screen settings (same behaviour as the other pages)
const BOTTOM_GAP = 24;
const MIN_HEIGHT = 420;

const EMPTY_FORM = { full_name: '', email: '', phone: '', password: '' };

const AVATAR_COLORS = [
  'from-blue-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-violet-500 to-purple-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-cyan-500 to-sky-600',
];

const INPUT_CLS =
  'w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:bg-gray-900 dark:border-gray-600 dark:text-white dark:placeholder-gray-500';

const TOOLBAR_CONTROL =
  'h-9 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white';

// Only touches state when the data actually changed, so polling never flickers the page.
const sameOrNew = (prev, next) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next);

/* ---------- module-level components (never declare these inside the page) ---------- */

function Avatar({ name }) {
  const initials = (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?';
  const color = AVATAR_COLORS[(name || '').length % AVATAR_COLORS.length];
  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${color} text-sm font-bold text-white`}>
      {initials}
    </div>
  );
}

function StatusPill({ active }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
      active
        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
        : 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400'
    }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-red-500'}`} />
      {active ? 'Active' : 'Suspended'}
    </span>
  );
}

function SummaryCard({ icon: Icon, label, value, tint, hint, alert }) {
  return (
    <div className={`flex min-w-0 items-center gap-3 rounded-xl border bg-white p-3 shadow-sm dark:bg-gray-800 ${
      alert ? 'border-red-300 dark:border-red-500/50' : 'border-gray-200 dark:border-gray-700'
    }`}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tint}`}>
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-gray-500 dark:text-gray-400 sm:text-sm">{label}</p>
        <p className="text-2xl font-bold leading-tight tabular-nums tracking-tight text-gray-900 dark:text-white">{value}</p>
        {hint && <p className="hidden truncate text-xs text-gray-500 dark:text-gray-400 sm:block">{hint}</p>}
      </div>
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
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className={`rounded-lg border border-gray-200 p-1.5 text-gray-500 transition-colors disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:text-gray-400 ${tones[tone]}`}
    >
      {children}
    </button>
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
          <div className="hidden h-4 w-28 rounded bg-gray-200 dark:bg-gray-700 md:block" />
          <div className="h-5 w-20 rounded-full bg-gray-200 dark:bg-gray-700" />
        </div>
      ))}
    </div>
  );
}

function ConfirmDialog({ title, body, confirmLabel, busyLabel, busy, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onMouseDown={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-md overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-800"
        onMouseDown={(e) => e.stopPropagation()}
      >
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
          <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className="rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50">
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- page ---------- */

export default function DispatcherManagement() {
  const { t, tp } = useTerminology();
  const [dispatchers, setDispatchers] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [form, setForm] = useState(EMPTY_FORM);
  const [height, setHeight] = useState(null);

  // Plan limit state
  const [maxUsers, setMaxUsers] = useState(null); // null = no limit known yet
  const [planName, setPlanName] = useState('');

  const token = localStorage.getItem('token');
  const authConfig = { headers: { Authorization: `Bearer ${token}` } };

  const rootRef = useRef(null);
  const messageTimer = useRef(null);

  const word = t('dispatcher', 'Dispatcher');
  const wordLower = word.toLowerCase();
  const pluralLower = tp('dispatcher').toLowerCase();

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

  const fetchDispatchers = async () => {
    try {
      const res = await axios.get(`${API_URL}/dispatchers/`, authConfig);
      setDispatchers((prev) => sameOrNew(prev, res.data || []));
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  const fetchPlan = async () => {
    try {
      const res = await axios.get(`${API_URL}/tenants/me`, authConfig);
      const plan = res.data.subscription_plan;
      if (plan) {
        setMaxUsers(plan.max_users);
        setPlanName(plan.name);
      }
    } catch (err) {
      console.error('Failed to fetch plan:', err);
    }
  };

  useEffect(() => {
    fetchDispatchers();
    fetchPlan();
    const interval = setInterval(() => { if (!document.hidden) fetchDispatchers(); }, POLL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => {
    if (messageTimer.current) clearTimeout(messageTimer.current);
  }, []);

  // Escape closes whichever dialog is on top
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

  const setBusy = (id, on) =>
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id); else next.delete(id);
      return next;
    });

  const atLimit = maxUsers !== null && maxUsers > 0 && dispatchers.length >= maxUsers;
  const hasLimit = maxUsers !== null && maxUsers > 0;

  const openCreateModal = () => {
    if (atLimit) {
      showMessage('error', `Your ${planName || 'current'} plan allows up to ${maxUsers} ${pluralLower}. Upgrade to add more.`);
      return;
    }
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowPassword(false);
    setShowModal(true);
  };

  const openEditModal = (d) => {
    setEditingId(d.id);
    setForm({
      full_name: d.full_name || '',
      email: d.email || '',
      phone: d.phone || '',
      password: '',
    });
    setShowPassword(false);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (messageTimer.current) clearTimeout(messageTimer.current);
    setMessage({ type: '', text: '' });
    setSaving(true);

    try {
      if (editingId) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await axios.put(`${API_URL}/dispatchers/${editingId}`, payload, authConfig);
        showMessage('success', `${word} updated successfully.`);
      } else {
        await axios.post(`${API_URL}/dispatchers/`, form, authConfig);
        showMessage('success', `${word} created successfully.`);
      }
      setShowModal(false);
      fetchDispatchers();
    } catch (err) {
      let errorMsg = 'Operation failed';
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        errorMsg = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        errorMsg = detail[0].msg || JSON.stringify(detail[0]);
      }
      showMessage('error', errorMsg);
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id, isActive) => {
    setBusy(id, true);
    try {
      await axios.put(`${API_URL}/dispatchers/${id}`, { is_active: !isActive }, authConfig);
      await fetchDispatchers();
    } catch (err) {
      showMessage('error', 'Failed to update status.');
    } finally {
      setBusy(id, false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await axios.delete(`${API_URL}/dispatchers/${deleteTarget.id}`, authConfig);
      setDeleteTarget(null);
      showMessage('success', `${word} deleted.`);
      fetchDispatchers();
    } catch (err) {
      setDeleteTarget(null);
      showMessage('error', `Failed to delete ${wordLower}.`);
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const active = dispatchers.filter((d) => d.is_active).length;
    return { total: dispatchers.length, active, suspended: dispatchers.length - active };
  }, [dispatchers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dispatchers
      .filter((d) => !q || d.full_name?.toLowerCase().includes(q) || d.email?.toLowerCase().includes(q))
      .filter((d) => statusFilter === 'all' || (statusFilter === 'active' ? d.is_active : !d.is_active))
      .sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''));
  }, [dispatchers, search, statusFilter]);

  const filtersActive = search.trim() !== '' || statusFilter !== 'all';
  const clearFilters = () => { setSearch(''); setStatusFilter('all'); };

  const STATUS_TABS = [
    { id: 'all', label: 'All', count: stats.total },
    { id: 'active', label: 'Active', count: stats.active },
    { id: 'suspended', label: 'Suspended', count: stats.suspended },
  ];

  const rowActions = (d) => (
    <div className="flex justify-end gap-2">
      <IconButton title="Edit" tone="blue" onClick={() => openEditModal(d)}>
        <Edit size={16} />
      </IconButton>
      <IconButton
        title={d.is_active ? 'Suspend' : 'Activate'}
        tone={d.is_active ? 'orange' : 'green'}
        disabled={busyIds.has(d.id)}
        onClick={() => handleToggle(d.id, d.is_active)}
      >
        {d.is_active ? <PowerOff size={16} /> : <Power size={16} />}
      </IconButton>
      <IconButton title="Delete" tone="red" onClick={() => setDeleteTarget(d)}>
        <Trash2 size={16} />
      </IconButton>
    </div>
  );

  return (
    <div
      ref={rootRef}
      style={height ? { height } : undefined}
      className="flex min-h-0 flex-col gap-3 lg:gap-4"
    >
      {/* Toolbar: status tabs on the left, search and the Add button in the top right */}
      <div className="flex shrink-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                statusFilter === tab.id
                  ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              {tab.label} <span className="ml-1 text-xs opacity-60">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <div className="relative min-w-[11rem] flex-1 lg:w-64 lg:flex-none">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={`Search ${pluralLower}`}
              aria-label={`Search ${pluralLower}`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${TOOLBAR_CONTROL} w-full pl-9 pr-8`}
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
            onClick={openCreateModal}
            disabled={atLimit}
            title={atLimit ? `Plan limit reached (${maxUsers} users)` : undefined}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
              atLimit
                ? 'cursor-not-allowed bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                : 'bg-blue-600 text-white shadow-sm hover:bg-blue-500'
            }`}
          >
            {atLimit ? <Lock size={16} /> : <UserPlus size={16} />} Add {word}
          </button>
        </div>
      </div>

      {message.text && (
        <div
          role={message.type === 'error' ? 'alert' : 'status'}
          className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400'
              : 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400'
          }`}
        >
          {message.type === 'success' ? <CheckCircle size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
          <span className="flex-1">{message.text}</span>
          <button onClick={() => setMessage({ type: '', text: '' })} className="rounded p-0.5 opacity-70 hover:opacity-100" aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <SummaryCard icon={Users} label={`Total ${pluralLower}`} value={stats.total} tint="bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400" />
        <SummaryCard icon={UserCheck} label="Active" value={stats.active} tint="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400" />
        <SummaryCard icon={UserX} label="Suspended" value={stats.suspended} tint="bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400" />
        <SummaryCard
          icon={Gauge}
          label="Plan usage"
          value={hasLimit ? `${stats.total}/${maxUsers}` : stats.total}
          tint="bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400"
          hint={atLimit ? 'Limit reached. Upgrade to add more' : (planName ? `${planName} plan` : 'Users on your plan')}
          alert={atLimit}
        />
      </div>

      {/* Directory */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        {fetching ? (
          <LoadingRows />
        ) : filtered.length === 0 ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-500">
              <Users size={22} />
            </span>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {filtersActive ? `No ${pluralLower} match these filters` : `No ${pluralLower} yet`}
              </p>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {filtersActive ? 'Try a different search or filter.' : `Add your first ${wordLower} to get started.`}
              </p>
            </div>
            {filtersActive ? (
              <button onClick={clearFilters} className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700">
                Clear filters
              </button>
            ) : (
              !atLimit && (
                <button onClick={openCreateModal} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500">
                  <UserPlus size={14} /> Add {word}
                </button>
              )
            )}
          </div>
        ) : (
          <>
            {/* Desktop and tablet: table */}
            <div className="hidden min-h-0 flex-1 overflow-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-gray-50 text-xs font-semibold text-gray-500 shadow-[0_1px_0_0_rgba(0,0,0,0.06)] dark:bg-gray-900 dark:text-gray-400 dark:shadow-[0_1px_0_0_rgba(255,255,255,0.06)]">
                  <tr>
                    <th className="px-5 py-3">{word}</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                  {filtered.map((d) => (
                    <tr key={d.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={d.full_name} />
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-gray-900 dark:text-white">{d.full_name}</div>
                            <div className="flex items-center gap-1 truncate text-xs text-gray-500 dark:text-gray-400">
                              <Mail size={12} className="shrink-0" /> {d.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-gray-600 dark:text-gray-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone size={14} className="shrink-0 text-gray-400" /> {d.phone || 'N/A'}
                        </span>
                      </td>
                      <td className="px-5 py-3"><StatusPill active={d.is_active} /></td>
                      <td className="px-5 py-3">{rowActions(d)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phone: stacked cards */}
            <ul className="min-h-0 flex-1 divide-y divide-gray-100 overflow-y-auto md:hidden dark:divide-gray-700/60">
              {filtered.map((d) => (
                <li key={d.id} className="space-y-3 px-4 py-3.5">
                  <div className="flex items-start gap-3">
                    <Avatar name={d.full_name} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-gray-900 dark:text-white">{d.full_name}</div>
                      <div className="truncate text-xs text-gray-500 dark:text-gray-400">{d.email}</div>
                    </div>
                    <StatusPill active={d.is_active} />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                      <Phone size={12} /> {d.phone || 'N/A'}
                    </span>
                    {rowActions(d)}
                  </div>
                </li>
              ))}
            </ul>

            <div className="shrink-0 border-t border-gray-100 px-5 py-2 text-xs text-gray-500 dark:border-gray-700/60 dark:text-gray-400">
              Showing <span className="font-semibold tabular-nums text-gray-700 dark:text-gray-200">{filtered.length}</span> of {dispatchers.length}
            </div>
          </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onMouseDown={() => setShowModal(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? `Edit ${word}` : `Add new ${word}`}
            className="w-full max-w-md overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-800"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                  {editingId ? <Edit size={18} /> : <UserPlus size={18} />}
                </div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editingId ? `Edit ${word}` : `Add new ${word}`}
                </h2>
              </div>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300" aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <Field label="Full name">
                <input type="text" required autoFocus value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={INPUT_CLS} />
              </Field>
              <Field label="Email">
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={INPUT_CLS} />
              </Field>
              <Field label="Phone">
                <input type="text" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={INPUT_CLS} />
              </Field>
              <Field label={editingId ? 'New password (leave blank to keep)' : 'Temporary password'}>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required={!editingId}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className={`${INPUT_CLS} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </Field>

              <div className="flex justify-end gap-3 border-t border-gray-200 pt-4 dark:border-gray-700">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50">
                  {saving ? 'Saving...' : (editingId ? 'Save changes' : `Create ${word}`)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete ${deleteTarget.full_name || `this ${wordLower}`}?`}
          body={`This will permanently delete this ${wordLower} and their login account.`}
          confirmLabel="Delete"
          busyLabel="Deleting..."
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

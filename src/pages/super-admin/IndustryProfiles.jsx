import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import axios from 'axios';
import {
  Wifi, Radio, ShieldCheck, Server, Network, Zap, Flame, Camera, Building,
  Sun, BatteryCharging, HeartPulse, Landmark, Cpu, Truck, TrainFront,
  GraduationCap, Store, Factory, RadioTower, Briefcase,
  Search, Pencil, Copy, X, Save, CheckCircle2, AlertTriangle, Info, Trash2,
  Settings, ListChecks, Palette, Plus, LayoutGrid, List, ChevronRight,
  Loader2, Layers, SearchX,
} from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const ICON_MAP = {
  Wifi, Radio, ShieldCheck, Server, Network, Zap, Flame, Camera, Building,
  Sun, BatteryCharging, HeartPulse, Landmark, Cpu, Truck, TrainFront,
  GraduationCap, Store, Factory, RadioTower, Briefcase,
};

const ALL_MODULES = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'jobs', label: 'Jobs (Parent)' },
  { key: 'engineers', label: 'Engineers' },
  { key: 'dispatchers', label: 'Dispatcher Management' },
  { key: 'analytics', label: 'Analytics' },
  { key: 'teams', label: 'Teams' },
  { key: 'performance', label: 'Performance' },
  { key: 'sla', label: 'SLA Reports' },
  { key: 'customers', label: 'Customers' },
  { key: 'logs', label: 'System Logs' },
  { key: 'support', label: 'Support' },
  { key: 'settings', label: 'Settings' },
];

const TERMS = [
  { key: 'engineers', label: 'Engineers' },
  { key: 'dispatcher', label: 'Dispatcher' },
  { key: 'tickets', label: 'Tickets' },
  { key: 'customers', label: 'Customers' },
  { key: 'jobs', label: 'Jobs' },
];

const COLOR_FIELDS = [
  { key: 'primary_color', label: 'Primary', fallback: '#2563EB' },
  { key: 'secondary_color', label: 'Secondary', fallback: '#1E40AF' },
  { key: 'accent_color', label: 'Accent', fallback: '#10B981' },
];

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'prebuilt', label: 'Pre-built' },
  { id: 'custom', label: 'Custom' },
];

const EDIT_TABS = [
  { id: 'basic', label: 'Basic info', icon: Settings },
  { id: 'modules', label: 'Modules', icon: ListChecks },
  { id: 'branding', label: 'Terminology & colors', icon: Palette },
];

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const HEX = /^#[0-9a-f]{6}$/i;
const safeHex = (v, fb) => (HEX.test(v || '') ? v : fb);

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

function Swatches({ colors, size = 'w-3.5 h-3.5' }) {
  return (
    <div className="flex -space-x-1">
      {COLOR_FIELDS.map((c) => (
        <span
          key={c.key}
          className={`${size} rounded-full ring-2 ring-white dark:ring-slate-900`}
          style={{ backgroundColor: safeHex(colors?.[c.key], c.fallback) }}
        />
      ))}
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
        checked ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function IndustryProfiles() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('grid');

  const [editing, setEditing] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editTab, setEditTab] = useState('basic');
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null); // { type: 'delete' | 'discard', industry? }
  const [toast, setToast] = useState(null);

  const original = useRef('');
  const toastTimer = useRef(null);
  const token = localStorage.getItem('super_admin_token');
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  /* ---------- theme tokens ---------- */
  const t = {
    surface: isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
    divider: isDark ? 'border-slate-800' : 'border-slate-200',
    muted: isDark ? 'text-slate-400' : 'text-slate-500',
    faint: isDark ? 'text-slate-500' : 'text-slate-400',
    heading: isDark ? 'text-white' : 'text-slate-900',
    hover: isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100',
    input: isDark
      ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-600'
      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400',
    subtle: isDark ? 'bg-slate-800/60' : 'bg-slate-50',
  };
  const inputCls = `w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 ${t.input}`;

  /* ---------- data ---------- */
  const fetchIndustries = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/super-admin/industries`, { headers: authHeaders });
      setIndustries(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => { fetchIndustries(); }, [fetchIndustries]);

  const notify = (type, text) => {
    clearTimeout(toastTimer.current);
    setToast({ type, text });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  /* ---------- drawer lifecycle ---------- */
  const isDirty = editing ? JSON.stringify(editing) !== original.current : false;

  const openDrawer = (industry) => {
    const copy = JSON.parse(JSON.stringify(industry));
    original.current = JSON.stringify(copy);
    setEditing(copy);
    setEditTab('basic');
    requestAnimationFrame(() => requestAnimationFrame(() => setDrawerOpen(true)));
  };

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    setTimeout(() => setEditing(null), 250);
  }, []);

  const requestClose = useCallback(() => {
    if (saving) return;
    if (isDirty) setConfirm({ type: 'discard' });
    else closeDrawer();
  }, [isDirty, saving, closeDrawer]);

  useEffect(() => {
    if (!editing) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (confirm) setConfirm(null);
      else requestClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [editing, confirm, requestClose]);

  /* ---------- actions ---------- */
  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/super-admin/industries/${editing.id}`, {
        name: editing.name,
        description: editing.description,
        icon: editing.icon,
        terminology: editing.terminology,
        enabled_modules: editing.enabled_modules,
        custom_fields: editing.custom_fields,
        default_colors: editing.default_colors,
        custom_modules: editing.custom_modules || [],
      }, { headers: authHeaders });
      notify('success', `"${editing.name}" saved.`);
      closeDrawer();
      fetchIndustries();
    } catch (err) {
      notify('error', err.response?.data?.detail || 'Could not save this profile. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (industry) => {
    try {
      await axios.post(`${API_URL}/super-admin/industries/${industry.id}/duplicate`, {}, { headers: authHeaders });
      notify('success', `"${industry.name}" duplicated.`);
      fetchIndustries();
    } catch {
      notify('error', 'Could not duplicate this profile. Try again.');
    }
  };

  const handleDelete = async (industry) => {
    setConfirm(null);
    try {
      await axios.delete(`${API_URL}/super-admin/industries/${industry.id}`, { headers: authHeaders });
      notify('success', `"${industry.name}" deleted.`);
      fetchIndustries();
    } catch (err) {
      notify('error', err.response?.data?.detail || 'This profile cannot be deleted.');
    }
  };

  const toggleModule = (key) => {
    const current = editing.enabled_modules || [];
    setEditing({
      ...editing,
      enabled_modules: current.includes(key) ? current.filter((m) => m !== key) : [...current, key],
    });
  };

  const setAllModules = (on) =>
    setEditing({ ...editing, enabled_modules: on ? ALL_MODULES.map((m) => m.key) : [] });

  /* ---------- derived ---------- */
  const counts = useMemo(() => ({
    all: industries.length,
    prebuilt: industries.filter((i) => i.is_prebuilt).length,
    custom: industries.filter((i) => !i.is_prebuilt).length,
  }), [industries]);

  const visible = useMemo(() => industries.filter((i) => {
    const matchesText = i.name.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || (filter === 'prebuilt' ? i.is_prebuilt : !i.is_prebuilt);
    return matchesText && matchesFilter;
  }), [industries, search, filter]);

  /* ---------- row actions (shared by grid + table) ---------- */
  const RowActions = ({ industry, compact }) => (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => openDrawer(industry)}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${compact ? '' : 'flex-1'}`}
      >
        <Pencil size={13} /> Edit
      </button>
      <button
        onClick={() => handleDuplicate(industry)}
        title="Duplicate"
        aria-label={`Duplicate ${industry.name}`}
        className={`rounded-lg border p-1.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${t.divider} ${t.muted} ${t.hover}`}
      >
        <Copy size={14} />
      </button>
      {!industry.is_prebuilt && (
        <button
          onClick={() => setConfirm({ type: 'delete', industry })}
          title="Delete"
          aria-label={`Delete ${industry.name}`}
          className="rounded-lg border border-red-500/30 p-1.5 text-red-500 transition hover:bg-red-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );

  const TypeBadge = ({ industry }) => (
    <span
      className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
        industry.is_prebuilt
          ? 'bg-blue-500/10 text-blue-500'
          : 'bg-emerald-500/10 text-emerald-500'
      }`}
    >
      {industry.is_prebuilt ? 'Pre-built' : 'Custom'}
    </span>
  );

  /* ---------- loading skeleton ---------- */
  if (loading) {
    return (
      <div className="max-w-full space-y-6" aria-busy="true">
        <div className={`h-16 w-72 animate-pulse rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
        <div className={`h-12 animate-pulse rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={`h-52 animate-pulse rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
          ))}
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  return (
    <div className="max-w-full space-y-6">
      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed right-6 top-6 z-[70] flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${
            toast.type === 'success'
              ? isDark ? 'border-emerald-500/40 bg-slate-900 text-emerald-400' : 'border-emerald-200 bg-white text-emerald-700'
              : isDark ? 'border-red-500/40 bg-slate-900 text-red-400' : 'border-red-200 bg-white text-red-700'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
          <span className="flex-1">{toast.text}</span>
          <button onClick={() => setToast(null)} aria-label="Dismiss" className="opacity-60 hover:opacity-100"><X size={14} /></button>
        </div>
      )}

      {/* Header */}
{/*       <header className="space-y-3">
        <nav aria-label="Breadcrumb" className={`flex items-center gap-1.5 text-xs ${t.faint}`}>
          <span>Super Admin</span>
          <ChevronRight size={12} />
          <span className={t.muted}>Industry Profiles</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className={`text-2xl font-bold tracking-tight ${t.heading}`}>Industry Profiles</h1>
            <p className={`mt-1 max-w-xl text-sm ${t.muted}`}>
              Templates that set the modules, terminology and colors a tenant starts with.
              Changes apply to future tenants assigned an industry.
            </p>
          </div>
          <dl className="flex items-center gap-6">
            {[
              ['Profiles', counts.all],
              ['Pre-built', counts.prebuilt],
              ['Custom', counts.custom],
            ].map(([label, value]) => (
              <div key={label} className="text-right">
                <dd className={`text-xl font-semibold tabular-nums ${t.heading}`}>{value}</dd>
                <dt className={`text-xs ${t.faint}`}>{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </header> */}

      {/* Toolbar */}
      <div className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${t.surface}`}>
        <div className="relative min-w-[220px] flex-1">
          <Search className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${t.faint}`} size={16} />
          <input
            type="search"
            placeholder="Search industries"
            aria-label="Search industries"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputCls} pl-9`}
          />
        </div>

        <div role="tablist" aria-label="Filter profiles" className={`flex rounded-lg p-0.5 ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                filter === f.id
                  ? isDark ? 'bg-slate-700 text-white shadow-sm' : 'bg-white text-slate-900 shadow-sm'
                  : `${t.muted} ${isDark ? 'hover:text-white' : 'hover:text-slate-900'}`
              }`}
            >
              {f.label}
              <span className={`text-xs tabular-nums ${t.faint}`}>{counts[f.id]}</span>
            </button>
          ))}
        </div>

        <div className={`flex rounded-lg border p-0.5 ${t.divider}`} role="group" aria-label="Layout">
          {[
            { id: 'grid', icon: LayoutGrid, label: 'Grid view' },
            { id: 'table', icon: List, label: 'Table view' },
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setView(id)}
              aria-label={label}
              aria-pressed={view === id}
              title={label}
              className={`rounded-md p-1.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                view === id ? 'bg-blue-600 text-white' : `${t.muted} ${t.hover}`
              }`}
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
      </div>

      {/* Empty state */}
      {visible.length === 0 && (
        <div className={`flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center ${t.divider}`}>
          <SearchX size={32} className={t.faint} />
          <h2 className={`mt-3 font-semibold ${t.heading}`}>No industries match</h2>
          <p className={`mt-1 text-sm ${t.muted}`}>
            Try a different name, or switch the filter back to All.
          </p>
          {(search || filter !== 'all') && (
            <button
              onClick={() => { setSearch(''); setFilter('all'); }}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Clear search and filter
            </button>
          )}
        </div>
      )}

      {/* Grid view */}
      {visible.length > 0 && view === 'grid' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {visible.map((industry) => {
            const Icon = ICON_MAP[industry.icon] || Briefcase;
            const primary = safeHex(industry.default_colors?.primary_color, '#2563EB');
            const secondary = safeHex(industry.default_colors?.secondary_color, '#1E40AF');
            const moduleCount = (industry.enabled_modules || []).length;

            return (
              <article
                key={industry.id}
                className={`flex flex-col overflow-hidden rounded-xl border transition hover:shadow-lg ${t.surface}`}
              >
                <div className="h-1.5" style={{ background: `linear-gradient(90deg, ${primary}, ${secondary})` }} />
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${primary}1F`, color: primary }}
                    >
                      <Icon size={22} />
                    </div>
                    <TypeBadge industry={industry} />
                  </div>

                  <h3 className={`mt-3 text-sm font-semibold leading-snug ${t.heading}`}>{industry.name}</h3>
                  <p className={`mt-1 line-clamp-2 min-h-[2rem] text-xs leading-relaxed ${t.muted}`}>
                    {industry.description || 'No description yet.'}
                  </p>

                  <div className={`mt-4 flex items-center justify-between border-t pt-3 text-xs ${t.divider} ${t.muted}`}>
                    <span className="flex items-center gap-1.5">
                      <Layers size={13} /> {moduleCount} {moduleCount === 1 ? 'module' : 'modules'}
                    </span>
                    <Swatches colors={industry.default_colors} />
                  </div>

                  <div className="mt-4"><RowActions industry={industry} /></div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Table view */}
      {visible.length > 0 && view === 'table' && (
        <div className={`overflow-x-auto rounded-xl border ${t.surface}`}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className={`border-b text-xs ${t.divider} ${t.faint}`}>
                <th className="px-4 py-3 font-medium">Industry</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Modules</th>
                <th className="px-4 py-3 font-medium">Colors</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((industry) => {
                const Icon = ICON_MAP[industry.icon] || Briefcase;
                const primary = safeHex(industry.default_colors?.primary_color, '#2563EB');
                return (
                  <tr key={industry.id} className={`border-b last:border-0 ${t.divider} ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                          style={{ backgroundColor: `${primary}1F`, color: primary }}
                        >
                          <Icon size={18} />
                        </div>
                        <div className="min-w-0">
                          <div className={`font-medium ${t.heading}`}>{industry.name}</div>
                          <div className={`max-w-md truncate text-xs ${t.muted}`}>{industry.description}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><TypeBadge industry={industry} /></td>
                    <td className={`px-4 py-3 tabular-nums ${t.muted}`}>{(industry.enabled_modules || []).length}</td>
                    <td className="px-4 py-3"><Swatches colors={industry.default_colors} size="w-4 h-4" /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end"><RowActions industry={industry} compact /></div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ------------------------- Edit drawer ------------------------- */}
      {editing && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Edit ${editing.name}`}>
          <div
            onClick={requestClose}
            className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${drawerOpen ? 'opacity-100' : 'opacity-0'}`}
          />

          <aside
            className={`absolute right-0 top-0 flex h-full w-full max-w-2xl flex-col shadow-2xl transition-transform duration-300 ease-out ${
              drawerOpen ? 'translate-x-0' : 'translate-x-full'
            } ${isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}`}
          >
            {/* Drawer header */}
            <div className={`flex items-center justify-between gap-4 border-b px-6 py-4 ${t.divider}`}>
              <div className="flex min-w-0 items-center gap-3">
                {(() => {
                  const Icon = ICON_MAP[editing.icon] || Briefcase;
                  const c = safeHex(editing.default_colors?.primary_color, '#2563EB');
                  return (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${c}1F`, color: c }}>
                      <Icon size={20} />
                    </div>
                  );
                })()}
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold">{editing.name || 'Untitled industry'}</h2>
                  <p className={`text-xs ${t.muted}`}>
                    {editing.is_prebuilt ? 'Pre-built profile' : 'Custom profile'}
                  </p>
                </div>
              </div>
              <button onClick={requestClose} aria-label="Close" className={`rounded-lg p-2 transition ${t.muted} ${t.hover}`}>
                <X size={18} />
              </button>
            </div>

            {/* Tab navigation */}
            <div role="tablist" aria-label="Profile sections" className={`flex gap-1 border-b px-4 ${t.divider}`}>
              {EDIT_TABS.map(({ id, label, icon: Icon }) => {
                const active = editTab === id;
                return (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setEditTab(id)}
                    className={`relative flex items-center gap-2 px-3 py-3.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
                      active ? 'text-blue-500' : `${t.muted} ${isDark ? 'hover:text-white' : 'hover:text-slate-900'}`
                    }`}
                  >
                    <Icon size={16} />
                    {label}
                    {id === 'modules' && (
                      <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${active ? 'bg-blue-500/15 text-blue-500' : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                        {(editing.enabled_modules || []).length}
                      </span>
                    )}
                    {active && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-blue-500" />}
                  </button>
                );
              })}
            </div>

            {/* Drawer body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {/* BASIC */}
              {editTab === 'basic' && (
                <div className="space-y-5">
                  <div>
                    <label htmlFor="ind-name" className="mb-1.5 block text-sm font-medium">Industry name</label>
                    <input
                      id="ind-name"
                      type="text"
                      value={editing.name}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="ind-desc" className="mb-1.5 block text-sm font-medium">Description</label>
                    <textarea
                      id="ind-desc"
                      rows={3}
                      value={editing.description || ''}
                      onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <span className="mb-1.5 block text-sm font-medium">Icon</span>
                    <div className="grid grid-cols-6 gap-2 sm:grid-cols-7">
                      {Object.entries(ICON_MAP).map(([name, Icon]) => {
                        const selected = editing.icon === name;
                        return (
                          <button
                            key={name}
                            type="button"
                            title={name}
                            aria-label={name}
                            aria-pressed={selected}
                            onClick={() => setEditing({ ...editing, icon: name })}
                            className={`flex aspect-square items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                              selected
                                ? 'border-blue-500 bg-blue-500/10 text-blue-500'
                                : `${t.divider} ${t.muted} ${t.hover}`
                            }`}
                          >
                            <Icon size={20} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* MODULES */}
              {editTab === 'modules' && (
                <div className="space-y-8">
                  <section>
                    <div className="mb-3 flex items-end justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold">Base modules</h3>
                        <p className={`text-xs ${t.muted}`}>
                          {(editing.enabled_modules || []).length} of {ALL_MODULES.length} enabled
                        </p>
                      </div>
                      <div className="flex gap-1 text-xs font-medium">
                        <button onClick={() => setAllModules(true)} className="rounded-md px-2 py-1 text-blue-500 hover:bg-blue-500/10">Enable all</button>
                        <button onClick={() => setAllModules(false)} className={`rounded-md px-2 py-1 ${t.muted} ${t.hover}`}>Clear</button>
                      </div>
                    </div>

                    <ul className={`divide-y overflow-hidden rounded-xl border ${t.divider} ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
                      {ALL_MODULES.map((mod) => {
                        const on = (editing.enabled_modules || []).includes(mod.key);
                        return (
                          <li key={mod.key} className={`flex items-center justify-between px-4 py-2.5 ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}`}>
                            <span className={`text-sm ${on ? '' : t.muted}`}>{mod.label}</span>
                            <Toggle checked={on} onChange={() => toggleModule(mod.key)} label={`Enable ${mod.label}`} />
                          </li>
                        );
                      })}
                    </ul>

                    <div className="mt-4 flex items-start gap-3 rounded-lg border border-blue-500/20 bg-blue-500/10 p-3 text-sm text-blue-500">
                      <Info size={16} className="mt-0.5 shrink-0" />
                      <p>
                        Drop-down menus and submenus are managed under{' '}
                        <strong>Custom Industry Profile</strong> in the main sidebar. This page only sets the base template.
                      </p>
                    </div>
                  </section>

                  <section>
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold">Custom modules</h3>
                        <p className={`text-xs ${t.muted}`}>
                          Modules outside the standard list. They appear in the tenant sidebar for this industry.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const custom = [...(editing.custom_modules || [])];
                          custom.push({ key: `custom_${Date.now()}`, label: 'New module' });
                          setEditing({ ...editing, custom_modules: custom });
                        }}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                      >
                        <Plus size={14} /> Add module
                      </button>
                    </div>

                    {(editing.custom_modules || []).length === 0 ? (
                      <div className={`rounded-xl border border-dashed px-4 py-6 text-center text-sm ${t.divider} ${t.muted}`}>
                        No custom modules yet. Add one to extend this industry's sidebar.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {editing.custom_modules.map((mod, idx) => (
                          <div key={mod.key} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={mod.label}
                              aria-label={`Custom module ${idx + 1} name`}
                              placeholder="Module name, for example Inventory"
                              onChange={(e) => {
                                const custom = [...editing.custom_modules];
                                custom[idx] = { ...custom[idx], label: e.target.value };
                                setEditing({ ...editing, custom_modules: custom });
                              }}
                              className={inputCls}
                            />
                            <button
                              type="button"
                              aria-label={`Remove ${mod.label}`}
                              onClick={() => setEditing({ ...editing, custom_modules: editing.custom_modules.filter((_, i) => i !== idx) })}
                              className="rounded-lg border border-red-500/30 p-2 text-red-500 hover:bg-red-500/10"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* BRANDING */}
              {editTab === 'branding' && (
                <div className="space-y-8">
                  <section>
                    <h3 className="text-sm font-semibold">Terminology</h3>
                    <p className={`mb-3 text-xs ${t.muted}`}>Rename labels to match this industry's language. Leave a field empty to keep the default.</p>
                    <div className="space-y-2">
                      {TERMS.map((term) => (
                        <div key={term.key} className="flex items-center gap-3">
                          <label htmlFor={`term-${term.key}`} className={`w-28 shrink-0 text-sm ${t.muted}`}>{term.label}</label>
                          <input
                            id={`term-${term.key}`}
                            type="text"
                            value={editing.terminology?.[term.key] || ''}
                            onChange={(e) => setEditing({ ...editing, terminology: { ...editing.terminology, [term.key]: e.target.value } })}
                            placeholder={term.label}
                            className={inputCls}
                          />
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="mb-3 text-sm font-semibold">Default color palette</h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {COLOR_FIELDS.map(({ key, label, fallback }) => {
                        const value = editing.default_colors?.[key] || fallback;
                        const update = (v) => setEditing({ ...editing, default_colors: { ...editing.default_colors, [key]: v } });
                        return (
                          <div key={key} className={`rounded-xl border p-3 ${t.divider}`}>
                            <span className="mb-2 block text-xs font-medium">{label}</span>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                aria-label={`${label} color`}
                                value={safeHex(value, fallback)}
                                onChange={(e) => update(e.target.value)}
                                className="h-9 w-9 shrink-0 cursor-pointer rounded-md border-0 bg-transparent p-0"
                              />
                              <input
                                type="text"
                                aria-label={`${label} hex value`}
                                value={value}
                                onChange={(e) => update(e.target.value)}
                                maxLength={7}
                                className={`w-full rounded-md border px-2 py-1.5 font-mono text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 ${t.input} ${HEX.test(value) ? '' : 'border-red-500'}`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Live preview */}
                  <section>
                    <h3 className="mb-3 text-sm font-semibold">Preview</h3>
                    {(() => {
                      const p = safeHex(editing.default_colors?.primary_color, '#2563EB');
                      const s = safeHex(editing.default_colors?.secondary_color, '#1E40AF');
                      const a = safeHex(editing.default_colors?.accent_color, '#10B981');
                      const Icon = ICON_MAP[editing.icon] || Briefcase;
                      return (
                        <div className={`overflow-hidden rounded-xl border ${t.divider}`}>
                          <div className="flex items-center gap-3 px-4 py-3 text-white" style={{ background: `linear-gradient(90deg, ${p}, ${s})` }}>
                            <Icon size={18} />
                            <span className="text-sm font-semibold">{editing.name || 'Industry'}</span>
                          </div>
                          <div className={`flex items-center gap-3 p-4 ${t.subtle}`}>
                            <span className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white" style={{ backgroundColor: p }}>
                              {editing.terminology?.jobs || 'Jobs'}
                            </span>
                            <span className="rounded-lg border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: s, color: s }}>
                              {editing.terminology?.engineers || 'Engineers'}
                            </span>
                            <span className="rounded-full px-2.5 py-1 text-xs font-medium" style={{ backgroundColor: `${a}26`, color: a }}>
                              {editing.terminology?.tickets || 'Tickets'}
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </section>
                </div>
              )}
            </div>

            {/* Drawer footer */}
            <div className={`flex items-center justify-between gap-3 border-t px-6 py-4 ${t.divider}`}>
              <span className={`flex items-center gap-2 text-xs ${t.muted}`}>
                {isDirty && <><span className="h-2 w-2 rounded-full bg-amber-500" /> Unsaved changes</>}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={requestClose}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${t.muted} ${t.hover}`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !isDirty || !editing.name?.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {saving ? 'Saving' : 'Save changes'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ------------------------- Confirm dialog ------------------------- */}
      {confirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="alertdialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setConfirm(null)} />
          <div className={`relative w-full max-w-sm rounded-xl border p-6 shadow-2xl ${t.surface}`}>
            <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full ${confirm.type === 'delete' ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'}`}>
              <AlertTriangle size={20} />
            </div>
            <h3 className={`font-semibold ${t.heading}`}>
              {confirm.type === 'delete' ? `Delete "${confirm.industry.name}"?` : 'Discard unsaved changes?'}
            </h3>
            <p className={`mt-1 text-sm ${t.muted}`}>
              {confirm.type === 'delete'
                ? 'This custom industry profile will be removed. This cannot be undone.'
                : 'Your edits to this profile will be lost.'}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setConfirm(null)} className={`rounded-lg px-4 py-2 text-sm font-medium ${t.muted} ${t.hover}`}>
                {confirm.type === 'delete' ? 'Keep profile' : 'Keep editing'}
              </button>
              <button
                onClick={() => {
                  if (confirm.type === 'delete') handleDelete(confirm.industry);
                  else { setConfirm(null); closeDrawer(); }
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${confirm.type === 'delete' ? 'bg-red-600 hover:bg-red-500' : 'bg-amber-600 hover:bg-amber-500'}`}
              >
                {confirm.type === 'delete' ? 'Delete profile' : 'Discard changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

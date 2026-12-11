import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  Wifi, Radio, ShieldCheck, Server, Network, Zap, Flame, Camera, Building,
  Sun, BatteryCharging, HeartPulse, Landmark, Cpu, Truck, TrainFront,
  GraduationCap, Store, Factory, RadioTower, Briefcase, Search, Edit, Copy, X, Save, CheckCircle,
  Settings, ListChecks, Palette, Plus, Trash2, ChevronUp, ChevronDown, ChevronRight
} from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import { getRoutesForModule } from '../../config/knownRoutes';

const ICON_MAP = {
  Wifi, Radio, ShieldCheck, Server, Network, Zap, Flame, Camera, Building,
  Sun, BatteryCharging, HeartPulse, Landmark, Cpu, Truck, TrainFront,
  GraduationCap, Store, Factory, RadioTower, Briefcase,
};

const ALL_MODULES = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'jobs', label: 'Active Jobs' },
  { key: 'pending-jobs', label: 'Pending Jobs' },
  { key: 'closed-jobs', label: 'Closed Jobs' },
  { key: 'engineers', label: 'Engineers' },
  { key: 'dispatchers', label: 'Dispatcher Management' },
  { key: 'analytics', label: 'Analytics' },
  { key: 'performance', label: 'Performance' },
  { key: 'sla', label: 'SLA Reports' },
  { key: 'customers', label: 'Customers' },
  { key: 'logs', label: 'System Logs' },
  { key: 'support', label: 'Support' },
  { key: 'settings', label: 'Settings' },
];

// Map each ALL_MODULES key → the knownRoutes module key
// (e.g. "pending-jobs" and "closed-jobs" both belong to the "jobs" module in knownRoutes)
const MODULE_TO_ROUTE_KEY = {
  'dashboard': 'dashboard',
  'jobs': 'jobs',
  'pending-jobs': 'jobs',
  'closed-jobs': 'jobs',
  'engineers': 'engineers',
  'dispatchers': 'dispatchers',
  'analytics': 'analytics',
  'performance': 'performance',
  'sla': 'sla',
  'customers': 'customers',
  'logs': 'logs',
  'support': 'support',
  'settings': 'settings',
};

const EDIT_TABS = [
  { id: 'basic', label: 'Basic Info', icon: <Settings size={16} /> },
  { id: 'modules', label: 'Modules', icon: <ListChecks size={16} /> },
  { id: 'branding', label: 'Terminology & Colors', icon: <Palette size={16} /> },
];

export default function IndustryProfiles() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [editTab, setEditTab] = useState('basic');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [expandedModule, setExpandedModule] = useState(null);
  const drawerRef = useRef(null);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  const fetchIndustries = async () => {
    try {
      const res = await axios.get(`${API_URL}/super-admin/industries`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIndustries(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchIndustries(); }, [token]);

  useEffect(() => {
    const handler = (e) => {
      if (editing && drawerRef.current && !drawerRef.current.contains(e.target)) {
        setEditing(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [editing]);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  // ─── OPTION X: seed modules_config from enabled_modules if empty ───
  const seedModulesConfig = (industry) => {
    const existing = Array.isArray(industry.modules_config) ? industry.modules_config : [];
    if (existing.length > 0) return existing;

    const enabled = Array.isArray(industry.enabled_modules) ? industry.enabled_modules : [];
    return enabled.map((key) => ({ key, enabled: true, submenu: [] }));
  };

  const handleEdit = (industry) => {
    const clone = JSON.parse(JSON.stringify(industry));
    clone.modules_config = seedModulesConfig(clone);
    setEditing(clone);
    setEditTab('basic');
    setExpandedModule(null);
  };

  const handleSave = async () => {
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
        modules_config: editing.modules_config || [],
      }, { headers: { Authorization: `Bearer ${token}` } });
      flash('success', `Industry "${editing.name}" saved!`);
      setEditing(null);
      fetchIndustries();
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Failed to save.');
    }
  };

  const handleDuplicate = async (id) => {
    try {
      await axios.post(`${API_URL}/super-admin/industries/${id}/duplicate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      flash('success', 'Industry duplicated.');
      fetchIndustries();
    } catch (err) { flash('error', 'Failed to duplicate.'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this custom industry profile?')) return;
    try {
      await axios.delete(`${API_URL}/super-admin/industries/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      flash('success', 'Industry deleted.');
      fetchIndustries();
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Cannot delete this industry.');
    }
  };

  // ─── MODULE TOGGLING ───
  const toggleModule = (moduleKey) => {
    const enabledList = editing.enabled_modules || [];
    const cfgList = editing.modules_config || [];
    const isCurrentlyEnabled = enabledList.includes(moduleKey);

    let newEnabled;
    let newCfg;

    if (isCurrentlyEnabled) {
      newEnabled = enabledList.filter(m => m !== moduleKey);
      newCfg = cfgList.filter(m => m.key !== moduleKey);
    } else {
      newEnabled = [...enabledList, moduleKey];
      const existing = cfgList.find(m => m.key === moduleKey);
      newCfg = existing
        ? cfgList.map(m => m.key === moduleKey ? { ...m, enabled: true } : m)
        : [...cfgList, { key: moduleKey, enabled: true, submenu: [] }];
    }

    setEditing({ ...editing, enabled_modules: newEnabled, modules_config: newCfg });
  };

  // ─── SUBMENU OPERATIONS ───
  const getRoutesForUiModule = (moduleKey) => {
    const routeKey = MODULE_TO_ROUTE_KEY[moduleKey] || moduleKey;
    return getRoutesForModule(routeKey);
  };

  const addSubmenuItem = (moduleKey) => {
    const cfg = [...(editing.modules_config || [])];
    const idx = cfg.findIndex(m => m.key === moduleKey);
    if (idx < 0) return;

    const routes = getRoutesForUiModule(moduleKey);
    const usedPaths = (cfg[idx].submenu || []).map(s => s.path);
    const availableRoute = routes.find(r => !usedPaths.includes(r.path));

    const submenu = [...(cfg[idx].submenu || [])];
    submenu.push({
      name: availableRoute?.label || 'New Item',
      path: availableRoute?.path || '',
      enabled: true,
    });
    cfg[idx] = { ...cfg[idx], submenu };

    setEditing({ ...editing, modules_config: cfg });
    setExpandedModule(moduleKey);
  };

  const updateSubmenu = (moduleKey, subIdx, patch) => {
    const cfg = [...(editing.modules_config || [])];
    const idx = cfg.findIndex(m => m.key === moduleKey);
    if (idx < 0) return;
    const submenu = [...(cfg[idx].submenu || [])];
    submenu[subIdx] = { ...submenu[subIdx], ...patch };
    cfg[idx] = { ...cfg[idx], submenu };
    setEditing({ ...editing, modules_config: cfg });
  };

  const removeSubmenu = (moduleKey, subIdx) => {
    const cfg = [...(editing.modules_config || [])];
    const idx = cfg.findIndex(m => m.key === moduleKey);
    if (idx < 0) return;
    const submenu = (cfg[idx].submenu || []).filter((_, i) => i !== subIdx);
    cfg[idx] = { ...cfg[idx], submenu };
    setEditing({ ...editing, modules_config: cfg });
  };

  const moveSubmenu = (moduleKey, subIdx, dir) => {
    const cfg = [...(editing.modules_config || [])];
    const idx = cfg.findIndex(m => m.key === moduleKey);
    if (idx < 0) return;
    const submenu = [...(cfg[idx].submenu || [])];
    const target = subIdx + dir;
    if (target < 0 || target >= submenu.length) return;
    [submenu[subIdx], submenu[target]] = [submenu[target], submenu[subIdx]];
    cfg[idx] = { ...cfg[idx], submenu };
    setEditing({ ...editing, modules_config: cfg });
  };

  const filteredIndustries = industries.filter(i =>
    i.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="p-8 text-center text-slate-500">Loading industries...</div>;

  return (
    <div className="max-w-7xl space-y-6">
      {message.text && (
        <div className={`p-4 rounded-lg flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      <div className={`rounded-xl border p-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="relative">
          <Search className={`absolute left-3 top-2.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} size={18} />
          <input
            type="text"
            placeholder="Search industries..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`w-full pl-10 pr-4 py-2 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredIndustries.map((industry) => {
          const IconComponent = ICON_MAP[industry.icon] || Briefcase;
          const primaryColor = industry.default_colors?.primary_color || '#6366F1';
          const secondaryColor = industry.default_colors?.secondary_color || '#4338CA';

          return (
            <div
              key={industry.id}
              className={`rounded-xl border overflow-hidden group transition-all hover:shadow-xl hover:-translate-y-1 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}
            >
              <div className="h-2 w-full" style={{ background: `linear-gradient(to right, ${primaryColor}, ${secondaryColor})` }} />

              <div className="p-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3" style={{ backgroundColor: `${primaryColor}20`, color: primaryColor }}>
                  <IconComponent size={24} />
                </div>

                <h3 className="font-bold text-sm leading-tight mb-1">{industry.name}</h3>
                <p className={`text-xs line-clamp-2 mb-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {industry.description}
                </p>

                <div className="flex items-center gap-2 mb-3">
                  <div className="flex gap-1">
                    <div className="w-3 h-3 rounded" style={{ backgroundColor: industry.default_colors?.primary_color || '#6366F1' }} />
                    <div className="w-3 h-3 rounded" style={{ backgroundColor: industry.default_colors?.secondary_color || '#4338CA' }} />
                    <div className="w-3 h-3 rounded" style={{ backgroundColor: industry.default_colors?.accent_color || '#A5B4FC' }} />
                  </div>
                  <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    {(industry.enabled_modules || []).length} mods
                  </span>
                  {industry.is_prebuilt && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-500 font-bold">
                      Pre-built
                    </span>
                  )}
                </div>

                <div className="flex gap-1.5">
                  <button
                    onClick={() => handleEdit(industry)}
                    className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition"
                  >
                    <Edit size={12} /> Edit
                  </button>
                  <button
                    onClick={() => handleDuplicate(industry.id)}
                    className={`p-1.5 rounded-lg transition ${isDark ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200'}`}
                    title="Duplicate"
                  >
                    <Copy size={12} />
                  </button>
                  {!industry.is_prebuilt && (
                    <button
                      onClick={() => handleDelete(industry.id)}
                      className="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition"
                      title="Delete"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <div className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${editing ? 'opacity-100' : 'opacity-0'}`}>
          <div
            ref={drawerRef}
            className={`w-full max-w-2xl h-full ml-auto overflow-y-auto shadow-2xl transform transition-transform duration-300 ease-out ${editing ? 'translate-x-0' : 'translate-x-full'} ${isDark ? 'bg-slate-900' : 'bg-white'}`}
          >
            <div className={`sticky top-0 z-10 p-6 border-b flex justify-between items-center ${isDark ? 'bg-slate-900/90 border-slate-800 backdrop-blur-md' : 'bg-white/90 border-slate-200 backdrop-blur-md'}`}>
              <div>
                <h2 className="text-xl font-bold">Edit: {editing.name}</h2>
                <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Changes apply to future tenants assigned this industry.
                </p>
              </div>
              <button onClick={() => setEditing(null)} className={`p-2 rounded-full ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>
                <X size={20} />
              </button>
            </div>

            <div className={`flex border-b px-6 gap-4 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              {EDIT_TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setEditTab(tab.id)}
                  className={`py-4 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors ${
                    editTab === tab.id
                      ? 'border-indigo-500 text-indigo-500'
                      : `border-transparent ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`
                  }`}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
            </div>

            <div className="p-6 space-y-6">
              {editTab === 'basic' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Industry Name</label>
                    <input
                      type="text"
                      value={editing.name}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                      rows="3"
                      value={editing.description || ''}
                      onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                      className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Icon</label>
                    <select
                      value={editing.icon}
                      onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                      className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                    >
                      {Object.keys(ICON_MAP).map(iconName => (
                        <option key={iconName} value={iconName}>{iconName}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {editTab === 'modules' && (
                <div className="space-y-6">
                  <div>
                    <p className={`text-sm mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Enable or disable sidebar modules. For each enabled module, you can add a drop-down submenu with custom items (link to any existing page).
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {ALL_MODULES.map((mod) => (
                        <label
                          key={mod.key}
                          className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition ${
                            (editing.enabled_modules || []).includes(mod.key)
                              ? 'border-indigo-500 bg-indigo-500/10'
                              : isDark ? 'border-slate-700 hover:border-slate-600' : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={(editing.enabled_modules || []).includes(mod.key)}
                            onChange={() => toggleModule(mod.key)}
                            className="w-4 h-4"
                          />
                          <span className="text-sm">{mod.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* ─── SUBMENU BUILDER ─── */}
                  <div className={`pt-6 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className="mb-3">
                      <h4 className="font-bold">Submenu Builder</h4>
                      <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        For each enabled module, add drop-down items that link to existing pages. Tenants see these as nested links under the module.
                      </p>
                    </div>

                    {(editing.modules_config || []).filter(m => m.enabled).length === 0 ? (
                      <p className={`text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        No modules enabled yet. Enable one above to start building its submenu.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {(editing.modules_config || []).filter(m => m.enabled).map((m) => {
                          const moduleLabel = ALL_MODULES.find(x => x.key === m.key)?.label || m.key;
                          const submenu = m.submenu || [];
                          const isExpanded = expandedModule === m.key;
                          const availableRoutes = getRoutesForUiModule(m.key);
                          const usedPaths = submenu.map(s => s.path);

                          return (
                            <div
                              key={m.key}
                              className={`rounded-lg border ${isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-slate-50/50'}`}
                            >
                              <button
                                type="button"
                                onClick={() => setExpandedModule(isExpanded ? null : m.key)}
                                className={`w-full flex items-center justify-between p-3 text-sm font-medium ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-100'}`}
                              >
                                <div className="flex items-center gap-2">
                                  {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                  <span>{moduleLabel}</span>
                                  <span className={`text-xs px-1.5 py-0.5 rounded ${submenu.length > 0 ? 'bg-indigo-500/20 text-indigo-400' : isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-200 text-slate-500'}`}>
                                    {submenu.length} {submenu.length === 1 ? 'item' : 'items'}
                                  </span>
                                </div>
                                <span className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                  {availableRoutes.length} routes available
                                </span>
                              </button>

                              {isExpanded && (
                                <div className={`p-3 pt-0 space-y-2`}>
                                  {submenu.length === 0 && (
                                    <p className={`text-xs italic ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                      No submenu items yet. Add one below.
                                    </p>
                                  )}

                                  {submenu.map((item, si) => (
                                    <div
                                      key={si}
                                      className={`flex gap-2 items-center p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={item.enabled !== false}
                                        onChange={(e) => updateSubmenu(m.key, si, { enabled: e.target.checked })}
                                        className="w-4 h-4"
                                        title="Enable/disable this item"
                                      />
                                      <input
                                        type="text"
                                        value={item.name}
                                        onChange={(e) => updateSubmenu(m.key, si, { name: e.target.value })}
                                        placeholder="Display name"
                                        className={`flex-1 border rounded p-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                                      />
                                      <select
                                        value={item.path}
                                        onChange={(e) => {
                                          const route = availableRoutes.find(r => r.path === e.target.value);
                                          updateSubmenu(m.key, si, {
                                            path: e.target.value,
                                            name: item.name || route?.label || '',
                                          });
                                        }}
                                        className={`flex-1 border rounded p-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                                      >
                                        <option value="">-- pick a route --</option>
                                        {availableRoutes.map(r => (
                                          <option key={r.path} value={r.path}>
                                            {r.label} ({r.path})
                                          </option>
                                        ))}
                                      </select>
                                      <button
                                        type="button"
                                        onClick={() => moveSubmenu(m.key, si, -1)}
                                        disabled={si === 0}
                                        className={`p-1 rounded ${isDark ? 'hover:bg-slate-800 disabled:opacity-30' : 'hover:bg-slate-200 disabled:opacity-30'}`}
                                      >
                                        <ChevronUp size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => moveSubmenu(m.key, si, 1)}
                                        disabled={si === submenu.length - 1}
                                        className={`p-1 rounded ${isDark ? 'hover:bg-slate-800 disabled:opacity-30' : 'hover:bg-slate-200 disabled:opacity-30'}`}
                                      >
                                        <ChevronDown size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeSubmenu(m.key, si)}
                                        className="p-1 rounded text-red-500 hover:bg-red-500/10"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  ))}

                                  {usedPaths.length < availableRoutes.length && (
                                    <button
                                      type="button"
                                      onClick={() => addSubmenuItem(m.key)}
                                      className="text-xs px-2 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1"
                                    >
                                      <Plus size={12} /> Add Submenu Item
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Custom Modules (unchanged) */}
                  <div className={`pt-6 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className="flex justify-between items-center mb-3">
                      <div>
                        <h4 className="font-bold">Custom Modules</h4>
                        <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                          Add modules not in the standard list. These appear in the tenant sidebar for this industry.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const custom = [...(editing.custom_modules || [])];
                          custom.push({ key: `custom_${Date.now()}`, label: 'New Module' });
                          setEditing({ ...editing, custom_modules: custom });
                        }}
                        className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold"
                      >
                        + Add Module
                      </button>
                    </div>

                    {(editing.custom_modules || []).length === 0 ? (
                      <p className={`text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No custom modules yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {(editing.custom_modules || []).map((mod, idx) => (
                          <div key={mod.key} className="flex gap-2 items-center">
                            <input
                              type="text"
                              value={mod.label}
                              onChange={(e) => {
                                const custom = [...editing.custom_modules];
                                custom[idx] = { ...custom[idx], label: e.target.value };
                                setEditing({ ...editing, custom_modules: custom });
                              }}
                              className={`flex-1 border rounded-lg p-2 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                              placeholder="Module name (e.g., Inventory)"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const custom = editing.custom_modules.filter((_, i) => i !== idx);
                                setEditing({ ...editing, custom_modules: custom });
                              }}
                              className="px-3 py-2 text-xs text-red-500 border border-red-500/30 rounded-lg hover:bg-red-500/10"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {editTab === 'branding' && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium mb-1">Terminology Overrides</label>
                    <p className={`text-xs mb-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                      Rename labels to match this industry's language.
                    </p>
                    <div className="space-y-2">
                      {[
                        { key: 'engineers', label: 'Engineers' },
                        { key: 'dispatcher', label: 'Dispatcher' },
                        { key: 'tickets', label: 'Tickets' },
                        { key: 'customers', label: 'Customers' },
                        { key: 'jobs', label: 'Jobs' },
                      ].map((term) => (
                        <div key={term.key} className="flex items-center gap-2">
                          <span className={`text-xs w-32 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Default: "{term.label}"</span>
                          <input
                            type="text"
                            value={editing.terminology?.[term.key] || ''}
                            onChange={(e) => setEditing({
                              ...editing,
                              terminology: { ...editing.terminology, [term.key]: e.target.value }
                            })}
                            placeholder={term.label}
                            className={`flex-1 border rounded-lg p-2 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Default Color Palette</label>
                    <div className="grid grid-cols-3 gap-3">
                      {['primary_color', 'secondary_color', 'accent_color'].map((key) => (
                        <div key={key}>
                          <label className="block text-xs mb-1 capitalize">{key.replace('_color', '')}</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="color"
                              value={editing.default_colors?.[key] || '#6366F1'}
                              onChange={(e) => setEditing({
                                ...editing,
                                default_colors: { ...editing.default_colors, [key]: e.target.value }
                              })}
                              className="w-10 h-10 rounded cursor-pointer border-0"
                            />
                            <input
                              type="text"
                              value={editing.default_colors?.[key] || '#6366F1'}
                              onChange={(e) => setEditing({
                                ...editing,
                                default_colors: { ...editing.default_colors, [key]: e.target.value }
                              })}
                              className={`flex-1 px-2 py-1 rounded border font-mono text-xs ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className={`sticky bottom-0 p-4 border-t flex justify-end gap-3 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <button
                onClick={() => setEditing(null)}
                className={`px-4 py-2 rounded-lg font-medium ${isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-2"
              >
                <Save size={16} /> Save Industry Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
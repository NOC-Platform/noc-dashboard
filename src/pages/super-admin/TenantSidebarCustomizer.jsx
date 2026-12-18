import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  X, Save, CheckCircle, Plus, Trash2, ChevronUp, ChevronDown, RefreshCw, ChevronRight, Boxes, Zap
} from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import { getRoutesForModule } from '../../config/knownRoutes';

const BASE_MODULES = [
  { key: 'dashboard', label: 'Dashboard', defaultDesc: 'Overview of platform health, metrics, and recent activity.' },
  { key: 'jobs', label: 'Jobs', defaultDesc: 'Manage open tickets, alerts, and assignments.' },
  { key: 'job-archive', label: 'Job Archive', defaultDesc: 'Pending holds and closed jobs.' },
  { key: 'engineers', label: 'Engineers', defaultDesc: 'Manage field engineers and assignments.' },
  { key: 'dispatchers', label: 'Dispatcher Management', defaultDesc: 'Manage dispatchers and activity.' },
  { key: 'analytics', label: 'Analytics', defaultDesc: 'View platform analytics and metrics.' },
  { key: 'teams', label: 'Teams', defaultDesc: 'Group field technicians into teams for dispatch.' },
  { key: 'performance', label: 'Performance', defaultDesc: 'Track engineer and platform performance.' },
  { key: 'sla', label: 'SLA Reports', defaultDesc: 'View SLA breaches and reports.' },
  { key: 'customers', label: 'Customers', defaultDesc: 'Manage customer accounts and billing.' },
  { key: 'map', label: 'Live Map', defaultDesc: 'See engineers in real time on the map.' },
  { key: 'logs', label: 'System Logs', defaultDesc: 'View system audit logs and events.' },
  { key: 'support', label: 'Support', defaultDesc: 'Manage support tickets and requests.' },
  { key: 'settings', label: 'Settings', defaultDesc: 'Configure account and platform settings.' },
  { key: 'sdfa', label: 'SDFA Access', defaultDesc: 'Search and manage subscriber accounts.' },
  { key: 'data-capture', label: 'Data Capture', defaultDesc: 'Capture new customer details in the field.' },
  { key: 'green', label: 'Project Green', defaultDesc: 'Customer prospect leads.' },
];

const ROUTE_META = {
  '/jobs': { title: 'Active Jobs', desc: 'Manage open tickets, alerts, and assignments.' },
  '/pending-jobs': { title: 'Pending Jobs', desc: 'View jobs waiting to be dispatched.' },
  '/closed-jobs': { title: 'Closed Jobs', desc: 'View resolved and archived jobs.' },
  '/admin': { title: 'Engineers', desc: 'Manage field engineers.' },
  '/teams': { title: 'Teams', desc: 'Manage field engineering teams.' },
  '/dispatchers': { title: 'Dispatchers', desc: 'Manage dispatcher accounts.' },
  '/dispatcher-activity': { title: 'Dispatcher Activity', desc: 'Monitor dispatcher actions.' },
  '/analytics': { title: 'Analytics', desc: 'View platform analytics.' },
  '/performance': { title: 'Performance', desc: 'Track engineer performance.' },
  '/sla': { title: 'SLA Reports', desc: 'View SLA breaches.' },
  '/customers': { title: 'Customers', desc: 'Manage customer accounts.' },
  '/map': { title: 'Live Map', desc: 'See engineers in real time on the map.' },
  '/logs': { title: 'System Logs', desc: 'View audit logs.' },
  '/support': { title: 'Support', desc: 'Manage support tickets.' },
  '/settings/profile': { title: 'Profile & Branding', desc: 'Manage your personal details.' },
  '/settings/subscription': { title: 'Subscription', desc: 'Manage subscription plans.' },
  '/settings/security': { title: 'Security & MFA', desc: 'Manage security settings.' },
};

export default function TenantSidebarCustomizer({ tenant, onClose }) {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [modulesConfig, setModulesConfig] = useState([]);
  const [customModules, setCustomModules] = useState([]);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const drawerRef = useRef(null);
  const [expandedModule, setExpandedModule] = useState(null);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/super-admin/tenants/${tenant.id}/custom-profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProfile(res.data);
      setModulesConfig(res.data.modules_config || []);

      if (res.data.industry_profile_id) {
        try {
          const indRes = await axios.get(`${API_URL}/super-admin/industries/${res.data.industry_profile_id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setCustomModules(indRes.data.custom_modules || []);
        } catch (err) {
          console.warn('Failed to load custom modules:', err);
        }
      }
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Failed to load custom profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProfile(); }, [tenant.id]);

  useEffect(() => {
    const handler = (e) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const ALL_MODULES = [
    ...BASE_MODULES,
    ...customModules.map(cm => ({
      key: cm.key,
      label: cm.label,
      defaultDesc: `${cm.label} module`,
      isCustom: true,
    })),
  ];

  const orderedModules = modulesConfig
    .map(cfg => {
      const meta = ALL_MODULES.find(m => m.key === cfg.key);
      return meta ? { ...meta, ...cfg } : null;
    })
    .filter(Boolean);

  const unconfiguredModules = ALL_MODULES.filter(
    m => !modulesConfig.some(cfg => cfg.key === m.key)
  );

  const isModuleEnabled = (k) => {
    const m = modulesConfig.find(x => x.key === k);
    return m ? m.enabled : false;
  };

  const toggleModule = (k) => {
    const next = [...modulesConfig];
    const i = next.findIndex(m => m.key === k);
    if (i >= 0) {
      next[i] = { ...next[i], enabled: !next[i].enabled };
    } else {
      next.push({ key: k, enabled: true, submenu: [], custom_name: '' });
    }
    setModulesConfig(next);
  };

  const moveModule = (k, direction) => {
    const idx = modulesConfig.findIndex(m => m.key === k);
    if (idx < 0) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= modulesConfig.length) return;

    const next = [...modulesConfig];
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    setModulesConfig(next);
  };

  const updateCustomName = (k, name) => {
    const next = [...modulesConfig];
    const i = next.findIndex(m => m.key === k);
    if (i < 0) return;
    next[i] = { ...next[i], custom_name: name };
    setModulesConfig(next);
  };

  const addSubmenu = (k) => {
    const next = [...modulesConfig];
    const i = next.findIndex(m => m.key === k);
    if (i < 0) return;

    const routes = getRoutesForModule(k);
    if (routes.length === 0) return;

    next[i] = { ...next[i], submenu: [...(next[i].submenu || []), { name: '', path: routes[0]?.path || '', enabled: true, title: '', description: '' }] };
    setModulesConfig(next);
    setExpandedModule(k);
  };

  const handleInjectTeams = (k) => {
    const next = [...modulesConfig];
    const i = next.findIndex(m => m.key === k);
    if (i < 0) return;

    const currentSubs = next[i].submenu || [];
    const hasTeams = currentSubs.some(s => s.path === '/teams');

    if (hasTeams) {
      flash('error', 'Teams submenu already exists!');
      return;
    }

    const hasSelf = currentSubs.some(s => s.path === '/admin');
    const newSubs = [...currentSubs];

    if (!hasSelf) {
      newSubs.push({ name: 'Engineers', path: '/admin', enabled: true, title: 'Engineers', description: 'Manage field engineers.' });
    }

    newSubs.push({
      name: 'Teams',
      path: '/teams',
      enabled: true,
      title: 'Teams',
      description: 'Manage field engineering teams.'
    });

    next[i] = { ...next[i], submenu: newSubs };
    setModulesConfig(next);
    setExpandedModule(k);
    flash('success', 'Teams submenu injected! Click "Save Custom Sidebar" to apply.');
  };

  const updateSub = (k, si, patch) => {
    const next = [...modulesConfig];
    const i = next.findIndex(m => m.key === k);
    if (i < 0) return;
    const sub = [...(next[i].submenu || [])];
    sub[si] = { ...sub[si], ...patch };
    next[i] = { ...next[i], submenu: sub };
    setModulesConfig(next);
  };

  const removeSub = (k, si) => {
    const next = [...modulesConfig];
    const i = next.findIndex(m => m.key === k);
    if (i < 0) return;
    next[i] = { ...next[i], submenu: (next[i].submenu || []).filter((_, j) => j !== si) };
    setModulesConfig(next);
  };

  const moveSub = (k, si, dir) => {
    const next = [...modulesConfig];
    const i = next.findIndex(m => m.key === k);
    if (i < 0) return;
    const sub = [...(next[i].submenu || [])];
    const t = si + dir;
    if (t < 0 || t >= sub.length) return;
    [sub[si], sub[t]] = [sub[t], sub[si]];
    next[i] = { ...next[i], submenu: sub };
    setModulesConfig(next);
  };

  const handleSave = async () => {
    setBusy(true);
    try {
      await axios.put(`${API_URL}/super-admin/tenants/${tenant.id}/custom-profile`, {
        modules_config: modulesConfig,
      }, { headers: { Authorization: `Bearer ${token}` } });
      flash('success', 'Custom profile saved!');
      await loadProfile();
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Failed to save.');
    } finally { setBusy(false); }
  };

  const handleResync = async () => {
    if (!window.confirm('This will overwrite the tenant\'s custom sidebar with the industry template. Continue?')) return;
    setBusy(true);
    try {
      await axios.post(`${API_URL}/super-admin/tenants/${tenant.id}/custom-profile/sync-from-industry`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      flash('success', 'Re-synced from industry profile.');
      await loadProfile();
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Re-sync failed.');
    } finally { setBusy(false); }
  };

  const displayModules = [
    ...orderedModules,
    ...unconfiguredModules.map(m => ({ ...m, enabled: false, submenu: [] }))
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm">
      <div ref={drawerRef} className={`w-full max-w-2xl h-full ml-auto overflow-y-auto shadow-2xl ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <div className={`sticky top-0 z-10 p-6 border-b flex justify-between items-center ${isDark ? 'bg-slate-900/90 border-slate-800 backdrop-blur-md' : 'bg-white/90 border-slate-200 backdrop-blur-md'}`}>
          <div>
            <h2 className="text-xl font-bold">Customize Sidebar: {tenant.company_name || tenant.name}</h2>
            {profile && (
              <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {profile.industry_name ? (
                  <>
                    Industry: <span className="font-medium">{profile.industry_name}</span>
                    {' · '}
                    {profile.is_synced_with_industry ? (
                      <span className="text-emerald-500 font-bold">✓ Synced</span>
                    ) : (
                      <span className="text-orange-500 font-bold">Customized</span>
                    )}
                  </>
                ) : (
                  <span className="text-slate-500">No industry assigned</span>
                )}
              </p>
            )}
          </div>
          <button onClick={onClose} className={`p-2 rounded-full ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}><X size={20} /></button>
        </div>

        {message.text && (
          <div className={`m-6 p-3 rounded-lg flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
            {message.type === 'success' && <CheckCircle size={16} />} {message.text}
          </div>
        )}

        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading custom profile...</div>
        ) : (
          <div className="p-6 space-y-4">
            <div className={`p-3 rounded-lg border flex justify-between items-center ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <div>
                <p className="text-sm font-bold">Template Actions</p>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Pull the latest config from the industry profile</p>
              </div>
              <button
                onClick={handleResync}
                disabled={busy || !profile?.industry_name}
                className="px-3 py-2 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1 disabled:opacity-50"
              >
                <RefreshCw size={12} /> Re-sync from Industry
              </button>
            </div>

            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Only this tenant is affected by changes below. Use the arrows to reorder.
            </p>

            {displayModules.map((mod, index) => {
              const enabled = isModuleEnabled(mod.key);
              const entry = modulesConfig.find(m => m.key === mod.key);
              const submenu = entry?.submenu || [];
              const routes = mod.isCustom ? [] : getRoutesForModule(mod.key);
              const isExpanded = expandedModule === mod.key;
              const customName = entry?.custom_name || mod.label;
              const isFirst = index === 0;
              const isLast = index === displayModules.length - 1;

              return (
                <div key={mod.key} className={`rounded-lg border ${enabled ? 'border-indigo-500 bg-indigo-500/5' : isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                  <div className="flex items-center gap-2 p-3">

                    <div className="flex flex-col gap-0.5">
                      <button
                        onClick={() => moveModule(mod.key, -1)}
                        disabled={isFirst}
                        className={`p-0.5 rounded text-slate-400 hover:text-indigo-500 disabled:opacity-20`}
                      >
                        <ChevronUp size={14} />
                      </button>
                      <button
                        onClick={() => moveModule(mod.key, 1)}
                        disabled={isLast}
                        className={`p-0.5 rounded text-slate-400 hover:text-indigo-500 disabled:opacity-20`}
                      >
                        <ChevronDown size={14} />
                      </button>
                    </div>

                    <input type="checkbox" checked={enabled} onChange={() => toggleModule(mod.key)} className="w-4 h-4" />
                    {mod.isCustom ? <Boxes size={16} className="text-indigo-500" /> : null}
                    <span className="text-sm font-medium flex-1">{mod.label}</span>
                    {mod.isCustom && <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400 font-bold">Custom</span>}
                    {enabled && (
                      <button
                        type="button"
                        onClick={() => setExpandedModule(isExpanded ? null : mod.key)}
                        className={`text-xs px-2 py-1 rounded flex items-center gap-1 font-bold ${isExpanded ? 'bg-indigo-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}
                      >
                        {isExpanded ? 'Collapse' : 'Expand'}
                        <ChevronRight size={12} className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                      </button>
                    )}
                  </div>

                  {enabled && isExpanded && (
                    <div className={`px-3 pb-3 space-y-4 border-t ${isDark ? 'border-slate-700' : 'border-slate-200'} pt-3`}>

                      <div className="space-y-1">
                        <label className={`block text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Parent Module Display Name</label>
                        <input
                          type="text"
                          value={customName}
                          onChange={(e) => updateCustomName(mod.key, e.target.value)}
                          placeholder={mod.label}
                          className={`w-full border rounded p-1.5 text-xs ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                        />
                      </div>

                      {!mod.isCustom && (
                        <div className="space-y-2">
                          <div className="flex justify-between items-center mb-1">
                            <label className={`block text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Submenu Items</label>

                            <div className="flex gap-2">
                              {mod.key === 'engineers' && (
                                <button
                                  type="button"
                                  onClick={() => handleInjectTeams(mod.key)}
                                  className="text-xs px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1"
                                >
                                  <Zap size={12} /> Inject Teams
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => addSubmenu(mod.key)}
                                className="text-xs px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1"
                                disabled={routes.length === 0}
                              >
                                <Plus size={12} /> Add Submenu
                              </button>
                            </div>
                          </div>

                          {submenu.length === 0 && (
                            <p className={`text-xs italic ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No submenu items added yet.</p>
                          )}

                          {submenu.map((item, si) => {
                            const routeMeta = ROUTE_META[item.path] || { title: '', desc: '' };
                            return (
                              <div key={si} className={`flex flex-col gap-2 p-2 rounded border ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-200'}`}>
                                <div className="flex gap-2 items-center">
                                  <input type="checkbox" checked={item.enabled !== false} onChange={(e) => updateSub(mod.key, si, { enabled: e.target.checked })} className="w-4 h-4" />
                                  <select
                                    value={item.path}
                                    onChange={(e) => updateSub(mod.key, si, { path: e.target.value })}
                                    className={`flex-1 border rounded p-1.5 text-xs ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                                  >
                                    <option value="">-- pick a route --</option>
                                    {routes.map(r => <option key={r.path} value={r.path}>{r.path} — {r.label}</option>)}
                                  </select>
                                  <button type="button" onClick={() => moveSub(mod.key, si, -1)} disabled={si === 0} className={`p-1 rounded ${isDark ? 'hover:bg-slate-800 disabled:opacity-30' : 'hover:bg-slate-200 disabled:opacity-30'}`}><ChevronUp size={12} /></button>
                                  <button type="button" onClick={() => moveSub(mod.key, si, 1)} disabled={si === submenu.length - 1} className={`p-1 rounded ${isDark ? 'hover:bg-slate-800 disabled:opacity-30' : 'hover:bg-slate-200 disabled:opacity-30'}`}><ChevronDown size={12} /></button>
                                  <button type="button" onClick={() => removeSub(mod.key, si)} className="p-1 rounded text-red-500 hover:bg-red-500/10"><Trash2 size={12} /></button>
                                </div>

                                <div className="grid grid-cols-2 gap-2 mt-1">
                                  <div>
                                    <label className={`block text-[10px] uppercase font-bold mb-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Title / Name</label>
                                    <input
                                      type="text"
                                      value={item.title || ''}
                                      onChange={(e) => updateSub(mod.key, si, { title: e.target.value })}
                                      placeholder={routeMeta.title || 'e.g. Active Jobs'}
                                      className={`w-full border rounded p-1.5 text-xs ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                                    />
                                  </div>
                                  <div>
                                    <label className={`block text-[10px] uppercase font-bold mb-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Description</label>
                                    <input
                                      type="text"
                                      value={item.description || ''}
                                      onChange={(e) => updateSub(mod.key, si, { description: e.target.value })}
                                      placeholder={routeMeta.desc || 'Manage open tickets...'}
                                      className={`w-full border rounded p-1.5 text-xs ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {mod.isCustom && (
                        <p className={`text-[10px] italic ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                          This is a custom module. Its content is defined by the platform (placeholder page will be shown).
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className={`sticky bottom-0 p-4 border-t flex justify-end gap-3 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <button onClick={onClose} className={`px-4 py-2 rounded-lg font-medium ${isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}>Cancel</button>
          <button onClick={handleSave} disabled={busy || loading}
            className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-2 disabled:opacity-50">
            <Save size={16} /> {busy ? 'Saving...' : 'Save Custom Sidebar'}
          </button>
        </div>
      </div>
    </div>
  );
}
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  X, Save, CheckCircle, Plus, Trash2, ChevronUp, ChevronDown, RefreshCw
} from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import { getRoutesForModule } from '../../config/knownRoutes';

const ALL_MODULES = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'jobs', label: 'Jobs' },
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

export default function TenantSidebarCustomizer({ tenant, onClose }) {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [modulesConfig, setModulesConfig] = useState([]);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const drawerRef = useRef(null);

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

  const isModuleEnabled = (k) => {
    const m = modulesConfig.find(x => x.key === k);
    return m ? m.enabled : false;
  };

  const toggleModule = (k) => {
    const next = [...modulesConfig];
    const i = next.findIndex(m => m.key === k);
    if (i >= 0) next[i] = { ...next[i], enabled: !next[i].enabled };
    else next.push({ key: k, enabled: true, submenu: [] });
    setModulesConfig(next);
  };

  const addSubmenu = (k) => {
    const next = [...modulesConfig];
    const i = next.findIndex(m => m.key === k);
    if (i < 0) return;
    const routes = getRoutesForModule(k);
    next[i] = { ...next[i], submenu: [...(next[i].submenu || []), { name: 'New Item', path: routes[0]?.path || '', enabled: true }] };
    setModulesConfig(next);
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
                title={!profile?.industry_name ? 'No industry assigned' : 'Re-sync from industry'}
              >
                <RefreshCw size={12} /> Re-sync from Industry
              </button>
            </div>

            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Only this tenant is affected by changes below.
            </p>

            {ALL_MODULES.map((mod) => {
              const enabled = isModuleEnabled(mod.key);
              const entry = modulesConfig.find(m => m.key === mod.key);
              const submenu = entry?.submenu || [];
              const routes = getRoutesForModule(mod.key);

              return (
                <div key={mod.key} className={`rounded-lg border ${enabled ? 'border-indigo-500 bg-indigo-500/5' : isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                  <label className="flex items-center gap-2 p-3 cursor-pointer">
                    <input type="checkbox" checked={enabled} onChange={() => toggleModule(mod.key)} className="w-4 h-4" />
                    <span className="text-sm font-medium flex-1">{mod.label}</span>
                    {enabled && (
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); addSubmenu(mod.key); }}
                        className="text-xs px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1"
                        disabled={routes.length === 0}
                      >
                        <Plus size={12} /> Submenu
                      </button>
                    )}
                  </label>

                  {enabled && submenu.length > 0 && (
                    <div className={`px-3 pb-3 space-y-2 border-t ${isDark ? 'border-slate-700' : 'border-slate-200'} pt-3`}>
                      {submenu.map((item, si) => (
                        <div key={si} className={`flex gap-2 items-center p-2 rounded border ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-200'}`}>
                          <input type="checkbox" checked={item.enabled} onChange={(e) => updateSub(mod.key, si, { enabled: e.target.checked })} className="w-4 h-4" />
                          <input type="text" value={item.name} onChange={(e) => updateSub(mod.key, si, { name: e.target.value })}
                            className={`flex-1 border rounded p-1.5 text-xs ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
                          <select value={item.path} onChange={(e) => updateSub(mod.key, si, { path: e.target.value })}
                            className={`flex-1 border rounded p-1.5 text-xs ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}>
                            {routes.map(r => <option key={r.path} value={r.path}>{r.path} — {r.label}</option>)}
                          </select>
                          <button type="button" onClick={() => moveSub(mod.key, si, -1)} disabled={si === 0}
                            className={`p-1 rounded ${isDark ? 'hover:bg-slate-800 disabled:opacity-30' : 'hover:bg-slate-200 disabled:opacity-30'}`}><ChevronUp size={12} /></button>
                          <button type="button" onClick={() => moveSub(mod.key, si, 1)} disabled={si === submenu.length - 1}
                            className={`p-1 rounded ${isDark ? 'hover:bg-slate-800 disabled:opacity-30' : 'hover:bg-slate-200 disabled:opacity-30'}`}><ChevronDown size={12} /></button>
                          <button type="button" onClick={() => removeSub(mod.key, si)} className="p-1 rounded text-red-500 hover:bg-red-500/10"><Trash2 size={12} /></button>
                        </div>
                      ))}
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
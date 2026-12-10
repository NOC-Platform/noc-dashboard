import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Wifi, Radio, ShieldCheck, Server, Network, Zap, Flame, Camera, Building,
  Sun, BatteryCharging, HeartPulse, Landmark, Cpu, Truck, TrainFront,
  GraduationCap, Store, Factory, RadioTower, Briefcase, Search, Edit, Copy, X, Save, CheckCircle, Plus
} from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

const ICON_MAP = {
  Wifi, Radio, ShieldCheck, Server, Network, Zap, Flame, Camera, Building,
  Sun, BatteryCharging, HeartPulse, Landmark, Cpu, Truck, TrainFront,
  GraduationCap, Store, Factory, RadioTower, Briefcase,
};

const ALL_MODULES = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'jobs', label: 'Active Jobs' },
  { key: 'pending-jobs', label: 'Pending Jobs' },
  { key: 'engineers', label: 'Engineers' },
  { key: 'dispatchers', label: 'Dispatcher Management' },
  { key: 'closed-jobs', label: 'Closed Jobs' },
  { key: 'analytics', label: 'Analytics' },
  { key: 'performance', label: 'Performance' },
  { key: 'sla', label: 'SLA Reports' },
  { key: 'customers', label: 'Customers' },
  { key: 'logs', label: 'System Logs' },
  { key: 'support', label: 'Support' },
  { key: 'settings', label: 'Settings' },
];

export default function IndustryProfiles() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  
  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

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

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleEdit = (industry) => {
    setEditing(JSON.parse(JSON.stringify(industry))); // deep copy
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
      const res = await axios.post(`${API_URL}/super-admin/industries/${id}/duplicate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      flash('success', 'Industry duplicated. You can now edit the copy.');
      fetchIndustries();
    } catch (err) {
      flash('error', 'Failed to duplicate.');
    }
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

  const toggleModule = (moduleKey) => {
    const current = editing.enabled_modules || [];
    if (current.includes(moduleKey)) {
      setEditing({ ...editing, enabled_modules: current.filter(m => m !== moduleKey) });
    } else {
      setEditing({ ...editing, enabled_modules: [...current, moduleKey] });
    }
  };

  const filteredIndustries = industries.filter(i => 
    i.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="p-8 text-center text-slate-500">Loading industries...</div>;

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Industry Profiles</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Customize how the platform looks and feels for each industry. These profiles auto-apply when you onboard a new tenant.
        </p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      {/* Search Bar */}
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

      {/* Industry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredIndustries.map((industry) => {
          const IconComponent = ICON_MAP[industry.icon] || Briefcase;
          const primaryColor = industry.default_colors?.primary_color || '#6366F1';
          
          return (
            <div
              key={industry.id}
              className={`rounded-xl border p-4 transition-all hover:shadow-lg ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}
            >
              <div className="flex items-start gap-3 mb-3">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${primaryColor}20`, color: primaryColor }}
                >
                  <IconComponent size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-sm leading-tight">{industry.name}</h3>
                  <p className={`text-xs mt-1 line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {industry.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-3">
                <div className="flex gap-1">
                  <div className="w-4 h-4 rounded" style={{ backgroundColor: industry.default_colors?.primary_color || '#6366F1' }} />
                  <div className="w-4 h-4 rounded" style={{ backgroundColor: industry.default_colors?.secondary_color || '#4338CA' }} />
                  <div className="w-4 h-4 rounded" style={{ backgroundColor: industry.default_colors?.accent_color || '#A5B4FC' }} />
                </div>
                <span className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  {(industry.enabled_modules || []).length} modules
                </span>
                {industry.is_prebuilt && (
                  <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-500 font-bold">
                    Pre-built
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(industry)}
                  className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition"
                >
                  <Edit size={12} /> Edit
                </button>
                <button
                  onClick={() => handleDuplicate(industry.id)}
                  className={`p-1.5 rounded-lg transition ${isDark ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200'}`}
                  title="Duplicate"
                >
                  <Copy size={14} />
                </button>
                {!industry.is_prebuilt && (
                  <button
                    onClick={() => handleDelete(industry.id)}
                    className="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition"
                    title="Delete"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* EDIT DRAWER */}
      {editing && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-end backdrop-blur-sm">
          <div className={`w-full max-w-2xl h-full overflow-y-auto shadow-2xl ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
            
            <div className={`sticky top-0 z-10 p-6 border-b flex justify-between items-center ${isDark ? 'bg-slate-900/90 border-slate-800 backdrop-blur-md' : 'bg-white/90 border-slate-200 backdrop-blur-md'}`}>
              <div>
                <h2 className="text-xl font-bold">Edit: {editing.name}</h2>
                <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Changes apply to all future tenants assigned this industry.
                </p>
              </div>
              <button onClick={() => setEditing(null)} className={`p-2 rounded-full ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              
              {/* Name & Description */}
              <div className="space-y-3">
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
                    rows="2"
                    value={editing.description || ''}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                  />
                </div>
              </div>

              {/* Enabled Modules */}
              <div>
                <label className="block text-sm font-medium mb-2">Enabled Sidebar Modules</label>
                <p className={`text-xs mb-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  Uncheck modules this industry doesn't need. Tenants will only see what's enabled.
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

              {/* Terminology */}
              <div>
                <label className="block text-sm font-medium mb-2">Terminology Overrides</label>
                <p className={`text-xs mb-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  Rename labels to match this industry's language. Leave blank to use default.
                </p>
                <div className="space-y-2">
                  {[
                    { key: 'engineers', label: 'Default: "Engineers"', placeholder: 'e.g. Field Technicians' },
                    { key: 'dispatcher', label: 'Default: "Dispatcher"', placeholder: 'e.g. Outage Coordinator' },
                    { key: 'tickets', label: 'Default: "Tickets"', placeholder: 'e.g. Work Orders' },
                    { key: 'customers', label: 'Default: "Customers"', placeholder: 'e.g. Subscribers' },
                    { key: 'jobs', label: 'Default: "Jobs"', placeholder: 'e.g. Service Requests' },
                  ].map((term) => (
                    <div key={term.key} className="flex items-center gap-2">
                      <span className={`text-xs w-40 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{term.label}</span>
                      <input
                        type="text"
                        value={editing.terminology?.[term.key] || ''}
                        onChange={(e) => setEditing({
                          ...editing,
                          terminology: { ...editing.terminology, [term.key]: e.target.value }
                        })}
                        placeholder={term.placeholder}
                        className={`flex-1 border rounded-lg p-2 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Default Colors */}
              <div>
                <label className="block text-sm font-medium mb-2">Default Color Palette</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { key: 'primary_color', label: 'Primary' },
                    { key: 'secondary_color', label: 'Secondary' },
                    { key: 'accent_color', label: 'Accent' },
                  ].map((c) => (
                    <div key={c.key}>
                      <label className="block text-xs mb-1">{c.label}</label>
                      <div className="flex items-center gap-1">
                        <input
                          type="color"
                          value={editing.default_colors?.[c.key] || '#6366F1'}
                          onChange={(e) => setEditing({
                            ...editing,
                            default_colors: { ...editing.default_colors, [c.key]: e.target.value }
                          })}
                          className="w-10 h-10 rounded cursor-pointer border-0"
                        />
                        <input
                          type="text"
                          value={editing.default_colors?.[c.key] || '#6366F1'}
                          onChange={(e) => setEditing({
                            ...editing,
                            default_colors: { ...editing.default_colors, [c.key]: e.target.value }
                          })}
                          className={`flex-1 px-2 py-1 rounded border font-mono text-xs ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Save Button */}
              <div className={`sticky bottom-0 -mx-6 -mb-6 p-4 border-t flex justify-end gap-3 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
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
        </div>
      )}
    </div>
  );
}
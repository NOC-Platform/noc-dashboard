import { useState, useEffect } from 'react';
import axios from 'axios';
import { Settings, Save, CheckCircle, AlertTriangle, Palette, Wrench } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

const MAINTENANCE_TEMPLATES = [
  { id: 'scheduled', label: 'Scheduled Maintenance', icon: '🗓️' },
  { id: 'emergency', label: 'Emergency Downtime', icon: '🚨' },
  { id: 'upgrade', label: 'System Upgrade', icon: '⚙️' },
  { id: 'security', label: 'Security Patching', icon: '🔒' },
  { id: 'network', label: 'Network Issues', icon: '📡' },
];

export default function PlatformSettingsConfig() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Global Settings
  const [supportEmail, setSupportEmail] = useState('support@nocplatform.com');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [template, setTemplate] = useState('scheduled');
  const [maintenanceTitle, setMaintenanceTitle] = useState('Scheduled Maintenance');
  const [maintenanceMessage, setMaintenanceMessage] = useState('We are currently performing scheduled maintenance. Please check back soon.');

  // Tenant Branding State
  const [tenants, setTenants] = useState([]);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [primaryColor, setPrimaryColor] = useState('#2563EB');
  const [secondaryColor, setSecondaryColor] = useState('#1E40AF');
  const [savingBrand, setSavingBrand] = useState(false);

  const [saving, setSaving] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [settingsRes, tenantsRes] = await Promise.all([
          axios.get(`${API_URL}/super-admin/settings`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/super-admin/tenants`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);

        setSupportEmail(settingsRes.data.support_email);
        setMaintenanceMode(settingsRes.data.maintenance_mode);
        setTemplate(settingsRes.data.maintenance_template || 'scheduled');
        setMaintenanceTitle(settingsRes.data.maintenance_title || 'Scheduled Maintenance');
        setMaintenanceMessage(settingsRes.data.maintenance_message || 'We are currently performing scheduled maintenance. Please check back soon.');
        setTenants(tenantsRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  // Handle template change — update title & message to match the template
  const handleTemplateChange = (newTemplate) => {
    setTemplate(newTemplate);
    const templates = {
      scheduled: { title: 'Scheduled Maintenance', message: 'We are currently performing scheduled maintenance. Please check back soon.' },
      emergency: { title: 'Emergency Downtime', message: 'We are currently experiencing an unexpected outage. Our team is working to restore service immediately.' },
      upgrade: { title: 'System Upgrade', message: 'We are upgrading our systems to improve your experience. We will be back online shortly.' },
      security: { title: 'Security Patching', message: 'We are applying critical security updates. Your data remains safe. We will return shortly.' },
      network: { title: 'Network Issues', message: 'We are experiencing network connectivity issues. Our engineers are actively investigating.' },
    };
    if (templates[newTemplate]) {
      setMaintenanceTitle(templates[newTemplate].title);
      setMaintenanceMessage(templates[newTemplate].message);
    }
  };

  const handleSaveGlobal = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/super-admin/settings`, {
        support_email: supportEmail,
        maintenance_mode: maintenanceMode,
        default_tier: 'starter',
        default_max_users: 5,
        maintenance_template: template,
        maintenance_title: maintenanceTitle,
        maintenance_message: maintenanceMessage,
      }, { headers: { Authorization: `Bearer ${token}` } });
      flash('success', 'Global configuration saved!');
    } catch (err) {
      flash('error', 'Failed to save configuration.');
    } finally {
      setSaving(false);
    }
  };

  // Handle tenant selection
  const handleSelectTenant = (tenant) => {
    setSelectedTenant(tenant);
    setPrimaryColor(tenant.primary_color || '#2563EB');
    setSecondaryColor(tenant.secondary_color || '#1E40AF');
  };

  const handleSaveBranding = async () => {
    if (!selectedTenant) return;
    setSavingBrand(true);
    try {
      await axios.put(`${API_URL}/super-admin/tenants/${selectedTenant.id}`, {
        primary_color: primaryColor,
        secondary_color: secondaryColor,
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      // Update the local tenants array
      setTenants(tenants.map(t => t.id === selectedTenant.id ? { ...t, primary_color: primaryColor, secondary_color: secondaryColor } : t));
      flash('success', `Branding saved for ${selectedTenant.company_name}!`);
    } catch (err) {
      flash('error', 'Failed to save branding.');
    } finally {
      setSavingBrand(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Global Configuration</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage platform-wide settings and tenant branding.</p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      {/* SECTION 1: MAINTENANCE MODE */}
      <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Wrench size={20} className="text-amber-500"/> Maintenance Mode</h2>

        <div className={`mb-6 p-4 rounded-lg border ${maintenanceMode ? 'bg-amber-500/10 border-amber-500/30' : (isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200')}`}>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={maintenanceMode} onChange={(e) => setMaintenanceMode(e.target.checked)} className="w-5 h-5 text-amber-500 rounded focus:ring-amber-500" />
            <div>
              <p className={`font-bold ${maintenanceMode ? 'text-amber-500' : ''}`}>Enable Maintenance Mode</p>
              <p className="text-xs text-slate-500 mt-1">Blocks all tenant logins. Super Admin access remains active.</p>
            </div>
          </label>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Select Template</label>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {MAINTENANCE_TEMPLATES.map(t => (
                <button
                  key={t.id}
                  onClick={() => handleTemplateChange(t.id)}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    template === t.id
                      ? 'border-amber-500 bg-amber-500/10'
                      : isDark ? 'border-slate-700 hover:border-slate-600' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-2xl mb-1">{t.icon}</div>
                  <p className="text-xs font-bold">{t.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Maintenance Title</label>
            <input type="text" value={maintenanceTitle} onChange={(e) => setMaintenanceTitle(e.target.value)} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Maintenance Message</label>
            <textarea rows="3" value={maintenanceMessage} onChange={(e) => setMaintenanceMessage(e.target.value)} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Support Email (shown to tenants)</label>
            <input type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>

          <button onClick={handleSaveGlobal} disabled={saving} className="w-full bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50">
            <Save size={16} /> {saving ? 'Saving...' : 'Save Global Configuration'}
          </button>
        </div>
      </div>

      {/* SECTION 2: TENANT BRANDING */}
      <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Palette size={20} className="text-indigo-500"/> Tenant Branding Colors</h2>
        <p className="text-sm text-slate-500 mb-4">Select a tenant and customize their brand colors. This will update the entire tenant UI.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Tenant List */}
          <div className={`p-4 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} max-h-64 overflow-y-auto`}>
            <p className="text-xs font-bold uppercase text-slate-500 mb-2">Select Tenant</p>
            {tenants.map(t => (
              <button
                key={t.id}
                onClick={() => handleSelectTenant(t)}
                className={`w-full text-left p-3 rounded-lg mb-1 transition-colors flex items-center justify-between ${
                  selectedTenant?.id === t.id
                    ? 'bg-indigo-600 text-white'
                    : isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <span className="text-sm font-medium truncate">{t.company_name || t.name}</span>
                <div className="flex gap-1">
                  <div className="w-4 h-4 rounded-full" style={{ background: t.primary_color || '#2563EB' }}></div>
                  <div className="w-4 h-4 rounded-full" style={{ background: t.secondary_color || '#1E40AF' }}></div>
                </div>
              </button>
            ))}
          </div>

          {/* Color Picker */}
          <div className="md:col-span-2">
            {selectedTenant ? (
              <div className="space-y-4">
                <div className={`p-4 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <p className="font-bold mb-3">{selectedTenant.company_name}</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-2">Primary Color</label>
                      <div className="flex items-center gap-2">
                        <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-10 h-10 rounded cursor-pointer border-0" />
                        <input type="text" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className={`flex-1 px-3 py-2 rounded border font-mono text-sm ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`} />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-2">Secondary Color</label>
                      <div className="flex items-center gap-2">
                        <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="w-10 h-10 rounded cursor-pointer border-0" />
                        <input type="text" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className={`flex-1 px-3 py-2 rounded border font-mono text-sm ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Preview */}
                <div className="p-4 rounded-lg border border-slate-200" style={{ background: '#F8FAFC' }}>
                  <p className="text-xs font-bold text-slate-500 mb-3">LIVE PREVIEW</p>
                  <div className="flex gap-2">
                    <button className="px-4 py-2 rounded-lg font-bold text-white text-sm" style={{ background: primaryColor }}>Primary Button</button>
                    <button className="px-4 py-2 rounded-lg font-bold text-white text-sm" style={{ background: secondaryColor }}>Secondary Button</button>
                  </div>
                  <div className="mt-3 h-2 rounded" style={{ background: primaryColor }}></div>
                </div>

                <button onClick={handleSaveBranding} disabled={savingBrand} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50">
                  <Save size={16} /> {savingBrand ? 'Saving...' : `Save Branding for ${selectedTenant.company_name}`}
                </button>
              </div>
            ) : (
              <div className={`p-8 rounded-lg border flex flex-col items-center justify-center h-full ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <Palette size={48} className="text-slate-400 mb-4" />
                <p className="text-sm text-slate-500 text-center">Select a tenant from the left to customize their brand colors.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
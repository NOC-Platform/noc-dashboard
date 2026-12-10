import { useState, useEffect } from 'react';
import axios from 'axios';
import { Save, CheckCircle, Wrench, Palette, Shield, Mail, Settings as SettingsIcon } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

const MAINTENANCE_TEMPLATES = [
  { id: 'scheduled', label: 'Scheduled Maintenance', icon: '🗓️' },
  { id: 'emergency', label: 'Emergency Downtime', icon: '🚨' },
  { id: 'upgrade', label: 'System Upgrade', icon: '⚙️' },
  { id: 'security', label: 'Security Patching', icon: '🔒' },
  { id: 'network', label: 'Network Issues', icon: '📡' },
];

const TABS = [
  { id: 'general', label: 'General', icon: <SettingsIcon size={16} /> },
  { id: 'contact', label: 'Contact And Social', icon: <Mail size={16} /> },
  { id: 'branding', label: 'Branding', icon: <Palette size={16} /> },
  { id: 'signin', label: 'Sign-In Screens', icon: <Shield size={16} /> },
  { id: 'related', label: 'Related Settings', icon: <Wrench size={16} /> },
];

const BRAND_COLOR_FIELDS = [
  { key: 'primary_color', label: 'Brand colour', hint: 'Buttons, links, highlights.' },
  { key: 'secondary_color', label: 'Brand colour, dark shade', hint: 'Hover states and header bands.' },
  { key: 'accent_color', label: 'Accent colour', hint: 'Secondary highlights and badges.' },
  { key: 'bg_color', label: 'Page background', hint: 'Behind everything.' },
  { key: 'alt_bg_color', label: 'Alternate section background', hint: 'Every second section on a page.' },
  { key: 'card_bg_color', label: 'Card background', hint: 'Cards, forms and menus.' },
  { key: 'heading_color', label: 'Heading text', hint: 'Titles and main text.' },
  { key: 'body_text_color', label: 'Body text', hint: 'Paragraphs and descriptions.' },
  { key: 'muted_text_color', label: 'Muted text', hint: 'Captions, dates and small print.' },
];

function getContrast(hex1, hex2) {
  const getL = (hex) => {
    const rgb = hex.replace('#', '').match(/.{2}/g).map(x => {
      const c = parseInt(x, 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const l1 = getL(hex1), l2 = getL(hex2);
  return ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
}

export default function PlatformSettingsConfig() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('general');

  const [supportEmail, setSupportEmail] = useState('support@nocplatform.com');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [template, setTemplate] = useState('scheduled');
  const [maintenanceTitle, setMaintenanceTitle] = useState('Scheduled Maintenance');
  const [maintenanceMessage, setMaintenanceMessage] = useState('We are currently performing scheduled maintenance. Please check back soon.');
  const [saving, setSaving] = useState(false);

  const [tenants, setTenants] = useState([]);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [colors, setColors] = useState({});
  const [savingBrand, setSavingBrand] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    (async () => {
      try {
        const [settingsRes, tenantsRes] = await Promise.all([
          axios.get(`${API_URL}/super-admin/settings`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/super-admin/tenants`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        setSupportEmail(settingsRes.data.support_email);
        setMaintenanceMode(settingsRes.data.maintenance_mode);
        setTemplate(settingsRes.data.maintenance_template || 'scheduled');
        setMaintenanceTitle(settingsRes.data.maintenance_title);
        setMaintenanceMessage(settingsRes.data.maintenance_message);
        setTenants(tenantsRes.data);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, [token]);

  const flash = (type, text) => { setMessage({ type, text }); setTimeout(() => setMessage({ type: '', text: '' }), 4000); };

  const handleTemplateChange = (t) => {
    setTemplate(t);
    const templates = {
      scheduled: { title: 'Scheduled Maintenance', message: 'We are currently performing scheduled maintenance. Please check back soon.' },
      emergency: { title: 'Emergency Downtime', message: 'We are currently experiencing an unexpected outage. Our team is working to restore service immediately.' },
      upgrade: { title: 'System Upgrade', message: 'We are upgrading our systems to improve your experience. We will be back online shortly.' },
      security: { title: 'Security Patching', message: 'We are applying critical security updates. Your data remains safe. We will return shortly.' },
      network: { title: 'Network Issues', message: 'We are experiencing network connectivity issues. Our engineers are actively investigating.' },
    };
    if (templates[t]) { setMaintenanceTitle(templates[t].title); setMaintenanceMessage(templates[t].message); }
  };

  const handleSaveGlobal = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/super-admin/settings`, {
        support_email: supportEmail, maintenance_mode: maintenanceMode, default_tier: 'starter', default_max_users: 5,
        maintenance_template: template, maintenance_title: maintenanceTitle, maintenance_message: maintenanceMessage,
      }, { headers: { Authorization: `Bearer ${token}` } });
      flash('success', 'Settings saved!');
    } catch (err) { flash('error', 'Failed to save settings.'); }
    finally { setSaving(false); }
  };

  const handleSelectTenant = (tenant) => {
    setSelectedTenant(tenant);
    const initial = {};
    BRAND_COLOR_FIELDS.forEach(f => { initial[f.key] = tenant[f.key] || '#000000'; });
    setColors(initial);
  };

  const handleSaveBranding = async () => {
    if (!selectedTenant) return;
    setSavingBrand(true);
    try {
      await axios.put(`${API_URL}/super-admin/tenants/${selectedTenant.id}`, colors, { headers: { Authorization: `Bearer ${token}` } });
      setTenants(tenants.map(t => t.id === selectedTenant.id ? { ...t, ...colors } : t));
      flash('success', `Branding saved for ${selectedTenant.company_name}!`);
    } catch (err) { flash('error', 'Failed to save branding.'); }
    finally { setSavingBrand(false); }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Site identity, contact details, brand colours and sign-in screens.</p>
      </div>

      <div className={`flex items-center gap-1 p-1 rounded-xl ${isDark ? 'bg-slate-900' : 'bg-slate-100'}`}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab.id ? 'bg-white text-slate-900 shadow-sm' : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}>
            {tab.icon}{tab.label}
          </button>
        ))}
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      {activeTab === 'general' && (
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <h2 className="text-xl font-bold mb-4">General Settings</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Support Email</label>
              <input type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
            </div>
            <button onClick={handleSaveGlobal} disabled={saving} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50">{saving ? 'Saving...' : 'Save Settings'}</button>
          </div>
        </div>
      )}

      {activeTab === 'related' && (
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Wrench size={20} className="text-amber-500"/> Maintenance Mode</h2>
          <div className={`mb-6 p-4 rounded-lg border ${maintenanceMode ? 'bg-amber-500/10 border-amber-500/30' : (isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200')}`}>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={maintenanceMode} onChange={(e) => setMaintenanceMode(e.target.checked)} className="w-5 h-5 text-amber-500 rounded" />
              <div>
                <p className={`font-bold ${maintenanceMode ? 'text-amber-500' : ''}`}>Enable Maintenance Mode</p>
                <p className="text-xs text-slate-500 mt-1">Blocks all tenant logins. Shows the maintenance page.</p>
              </div>
            </label>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Select Template</label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {MAINTENANCE_TEMPLATES.map(t => (
                  <button key={t.id} onClick={() => handleTemplateChange(t.id)} className={`p-3 rounded-lg border-2 text-left transition-all ${template === t.id ? 'border-amber-500 bg-amber-500/10' : isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                    <div className="text-2xl mb-1">{t.icon}</div>
                    <p className="text-xs font-bold">{t.label}</p>
                  </button>
                ))}
              </div>
            </div>
            <div><label className="block text-sm font-medium mb-1">Title</label><input type="text" value={maintenanceTitle} onChange={(e) => setMaintenanceTitle(e.target.value)} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} /></div>
            <div><label className="block text-sm font-medium mb-1">Message</label><textarea rows="3" value={maintenanceMessage} onChange={(e) => setMaintenanceMessage(e.target.value)} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} /></div>
            <button onClick={handleSaveGlobal} disabled={saving} className="bg-amber-600 hover:bg-amber-500 text-white px-6 py-2 rounded-lg font-bold disabled:opacity-50">{saving ? 'Saving...' : 'Save Maintenance'}</button>
          </div>
        </div>
      )}

      {activeTab === 'branding' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <p className="text-xs font-bold uppercase text-slate-500 mb-2">Select Tenant</p>
              <div className="space-y-1 max-h-[600px] overflow-y-auto">
                {tenants.map(t => (
                  <button key={t.id} onClick={() => handleSelectTenant(t)} className={`w-full text-left p-3 rounded-lg transition-colors ${selectedTenant?.id === t.id ? 'bg-indigo-600 text-white' : isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>
                    <div className="text-sm font-medium truncate">{t.company_name || t.name}</div>
                    <div className="flex gap-1 mt-1">
                      <div className="w-4 h-4 rounded" style={{ background: t.primary_color }}></div>
                      <div className="w-4 h-4 rounded" style={{ background: t.secondary_color }}></div>
                      <div className="w-4 h-4 rounded" style={{ background: t.accent_color }}></div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
            <div className="lg:col-span-2">
              {selectedTenant ? (
                <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <h3 className="font-bold text-lg mb-4">{selectedTenant.company_name} — Brand Colours</h3>
                  <div className="space-y-3">
                    {BRAND_COLOR_FIELDS.map(field => (
                      <div key={field.key} className="flex items-center gap-3">
                        <input type="color" value={colors[field.key] || '#000000'} onChange={(e) => setColors({ ...colors, [field.key]: e.target.value })} className="w-10 h-10 rounded cursor-pointer border-0" />
                        <div className="flex-1">
                          <p className="text-sm font-bold">{field.label}</p>
                          <p className="text-xs text-slate-500">{field.hint}</p>
                        </div>
                        <input type="text" value={colors[field.key] || ''} onChange={(e) => setColors({ ...colors, [field.key]: e.target.value })} className={`w-24 px-2 py-1 rounded border font-mono text-xs ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
                      </div>
                    ))}
                  </div>
                  <button onClick={handleSaveBranding} disabled={savingBrand} className="mt-6 w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2 rounded-lg font-bold disabled:opacity-50">{savingBrand ? 'Saving...' : 'Save Brand Colours'}</button>
                </div>
              ) : (
                <div className={`p-8 rounded-xl border flex flex-col items-center justify-center h-full ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <Palette size={48} className="text-slate-400 mb-4" />
                  <p className="text-sm text-slate-500">Select a tenant to customise their brand colours.</p>
                </div>
              )}
            </div>
          </div>

          {selectedTenant && (
            <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <h3 className="font-bold text-lg mb-1">Readability check</h3>
              <p className="text-xs text-slate-500 mb-4">Text must be at least 4.5 to 1 against its background (WCAG AA).</p>
              <div className="space-y-2">
                {[
                  { label: 'Heading text on page background', fg: colors.heading_color, bg: colors.bg_color },
                  { label: 'Body text on page background', fg: colors.body_text_color, bg: colors.bg_color },
                  { label: 'Body text on cards', fg: colors.body_text_color, bg: colors.card_bg_color },
                  { label: 'Muted text on page background', fg: colors.muted_text_color, bg: colors.bg_color },
                  { label: 'Brand colour as text on page background', fg: colors.primary_color, bg: colors.bg_color },
                  { label: 'Button text on brand colour', fg: '#FFFFFF', bg: colors.primary_color },
                  { label: 'White text on the dark brand shade', fg: '#FFFFFF', bg: colors.secondary_color },
                ].map((check, i) => {
                  const ratio = getContrast(check.fg || '#000000', check.bg || '#FFFFFF');
                  const pass = parseFloat(ratio) >= 4.5;
                  return (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                      <span className="text-sm">{check.label}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono text-slate-500">{ratio} : 1</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${pass ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{pass ? 'PASS' : 'FAIL'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {(activeTab === 'contact' || activeTab === 'signin') && (
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <p className="text-sm text-slate-500">This section is coming soon.</p>
        </div>
      )}
    </div>
  );
}
import { useState, useEffect } from 'react';
import axios from 'axios';
import { Save, CheckCircle, Wrench, Palette, Shield, Mail, Settings as SettingsIcon, Phone, MapPin, Facebook, Twitter, Instagram, Linkedin, MessageCircle, Copy, ExternalLink, Calendar, AlertOctagon, Zap, Lock, Wifi } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

const MAINTENANCE_TEMPLATES = [
  { id: 'scheduled', label: 'Scheduled Maintenance', icon: <Calendar size={28} />, color: 'text-blue-500', title: 'Scheduled Maintenance', message: 'We are currently performing scheduled maintenance to improve your experience. We will be back online shortly.' },
  { id: 'emergency', label: 'Emergency Downtime', icon: <AlertOctagon size={28} />, color: 'text-red-500', title: 'Emergency Downtime', message: 'We are experiencing an unexpected outage. Our engineering team is working around the clock to restore service.' },
  { id: 'upgrade', label: 'System Upgrade', icon: <Zap size={28} />, color: 'text-yellow-500', title: 'System Upgrade in Progress', message: 'We are upgrading our core systems to serve you better. The platform will be back online within the hour.' },
  { id: 'security', label: 'Security Patching', icon: <Lock size={28} />, color: 'text-purple-500', title: 'Security Update in Progress', message: 'We are applying critical security patches. Your data remains safe. We will return shortly.' },
  { id: 'network', label: 'Network Issues', icon: <Wifi size={28} />, color: 'text-orange-500', title: 'Network Connectivity Issues', message: 'We are experiencing network disruptions. Our engineers are actively investigating. Please try again in a few minutes.' },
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

  // Global Settings
  const [supportEmail, setSupportEmail] = useState('support@nocplatform.com');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [template, setTemplate] = useState('scheduled');
  const [maintenanceTitle, setMaintenanceTitle] = useState('Scheduled Maintenance');
  const [maintenanceMessage, setMaintenanceMessage] = useState('We are currently performing scheduled maintenance. Please check back soon.');
  const [saving, setSaving] = useState(false);

  // Tenant Branding / Contact
  const [tenants, setTenants] = useState([]);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [colors, setColors] = useState({});
  const [contact, setContact] = useState({});
  const [savingBrand, setSavingBrand] = useState(false);
  const [savingContact, setSavingContact] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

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
    const found = MAINTENANCE_TEMPLATES.find(x => x.id === t);
    if (found) {
      setMaintenanceTitle(found.title);
      setMaintenanceMessage(found.message);
    }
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
    const initialColors = {};
    BRAND_COLOR_FIELDS.forEach(f => { initialColors[f.key] = tenant[f.key] || '#000000'; });
    setColors(initialColors);
    
    setContact({
      support_phone: tenant.support_phone || '',
      support_email: tenant.support_email || '',
      address: tenant.address || '',
      social_facebook: tenant.social_facebook || '',
      social_twitter: tenant.social_twitter || '',
      social_instagram: tenant.social_instagram || '',
      social_linkedin: tenant.social_linkedin || '',
      social_whatsapp: tenant.social_whatsapp || '',
    });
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

  const handleSaveContact = async () => {
    if (!selectedTenant) return;
    setSavingContact(true);
    try {
      await axios.put(`${API_URL}/super-admin/tenants/${selectedTenant.id}`, contact, { headers: { Authorization: `Bearer ${token}` } });
      setTenants(tenants.map(t => t.id === selectedTenant.id ? { ...t, ...contact } : t));
      flash('success', `Contact & social saved for ${selectedTenant.company_name}!`);
    } catch (err) { flash('error', 'Failed to save contact.'); }
    finally { setSavingContact(false); }
  };

  const generateLoginUrl = (tenantId) => {
    const base = window.location.origin;
    return `${base}/?tenant=${tenantId}`;
  };

  const handleCopyLoginUrl = () => {
    if (!selectedTenant) return;
    navigator.clipboard.writeText(generateLoginUrl(selectedTenant.id));
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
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

      {/* GENERAL TAB */}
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

      {/* CONTACT AND SOCIAL TAB */}
      {activeTab === 'contact' && (
        <>
          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <p className="text-xs font-bold uppercase text-slate-500 mb-2">Select Tenant</p>
            <div className="flex gap-2 flex-wrap">
              {tenants.map(t => (
                <button key={t.id} onClick={() => handleSelectTenant(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedTenant?.id === t.id ? 'bg-indigo-600 text-white' : isDark ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200'}`}>
                  {t.company_name || t.name}
                </button>
              ))}
            </div>
          </div>

          {selectedTenant ? (
            <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <h3 className="font-bold text-lg mb-4">{selectedTenant.company_name} — Contact & Social</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 flex items-center gap-2"><Phone size={14}/> Support Phone</label>
                  <input type="text" value={contact.support_phone} onChange={(e) => setContact({...contact, support_phone: e.target.value})} placeholder="+233 XX XXX XXXX" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 flex items-center gap-2"><Mail size={14}/> Support Email</label>
                  <input type="email" value={contact.support_email} onChange={(e) => setContact({...contact, support_email: e.target.value})} placeholder="support@company.com" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-1 flex items-center gap-2"><MapPin size={14}/> Physical Address</label>
                  <textarea rows="2" value={contact.address} onChange={(e) => setContact({...contact, address: e.target.value})} placeholder="123 Main St, Accra, Ghana" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
                </div>
              </div>

              <h3 className="font-bold text-lg mt-6 mb-4">Social Media</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 flex items-center gap-2 text-blue-600"><Facebook size={14}/> Facebook URL</label>
                  <input type="url" value={contact.social_facebook} onChange={(e) => setContact({...contact, social_facebook: e.target.value})} placeholder="https://facebook.com/yourpage" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 flex items-center gap-2 text-sky-500"><Twitter size={14}/> Twitter / X URL</label>
                  <input type="url" value={contact.social_twitter} onChange={(e) => setContact({...contact, social_twitter: e.target.value})} placeholder="https://x.com/yourhandle" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 flex items-center gap-2 text-pink-500"><Instagram size={14}/> Instagram URL</label>
                  <input type="url" value={contact.social_instagram} onChange={(e) => setContact({...contact, social_instagram: e.target.value})} placeholder="https://instagram.com/yourhandle" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 flex items-center gap-2 text-blue-700"><Linkedin size={14}/> LinkedIn URL</label>
                  <input type="url" value={contact.social_linkedin} onChange={(e) => setContact({...contact, social_linkedin: e.target.value})} placeholder="https://linkedin.com/company/yourcompany" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-1 flex items-center gap-2 text-green-500"><MessageCircle size={14}/> WhatsApp Number</label>
                  <input type="text" value={contact.social_whatsapp} onChange={(e) => setContact({...contact, social_whatsapp: e.target.value})} placeholder="+233 XX XXX XXXX" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
                </div>
              </div>
              <button onClick={handleSaveContact} disabled={savingContact} className="mt-6 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-bold disabled:opacity-50">{savingContact ? 'Saving...' : 'Save Contact & Social'}</button>
            </div>
          ) : (
            <div className={`p-8 rounded-xl border text-center ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <Mail size={48} className="text-slate-400 mb-4 mx-auto" />
              <p className="text-sm text-slate-500">Select a tenant above to manage their contact information.</p>
            </div>
          )}
        </>
      )}

      {/* BRANDING TAB */}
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

      {/* SIGN-IN SCREENS TAB */}
      {activeTab === 'signin' && (
        <>
          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <p className="text-xs font-bold uppercase text-slate-500 mb-2">Select Tenant</p>
            <div className="flex gap-2 flex-wrap">
              {tenants.map(t => (
                <button key={t.id} onClick={() => handleSelectTenant(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedTenant?.id === t.id ? 'bg-indigo-600 text-white' : isDark ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200'}`}>
                  {t.company_name || t.name}
                </button>
              ))}
            </div>
          </div>

          {selectedTenant ? (
            <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <h3 className="font-bold text-lg mb-2">Sign-In URL for {selectedTenant.company_name}</h3>
              <p className="text-sm text-slate-500 mb-4">Share this URL with your tenant. When they visit, they'll see their own branded login page.</p>

              <div className={`p-4 rounded-lg border font-mono text-sm break-all ${isDark ? 'bg-slate-950 border-slate-700 text-emerald-400' : 'bg-slate-50 border-slate-300 text-emerald-700'}`}>
                {generateLoginUrl(selectedTenant.id)}
              </div>

              <div className="flex gap-2 mt-4">
                <button onClick={handleCopyLoginUrl} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition">
                  {copiedUrl ? <CheckCircle size={16} /> : <Copy size={16} />}
                  {copiedUrl ? 'Copied!' : 'Copy URL'}
                </button>
                <a href={generateLoginUrl(selectedTenant.id)} target="_blank" rel="noreferrer" className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-900'}`}>
                  <ExternalLink size={16} /> Preview
                </a>
              </div>

              <div className={`mt-6 p-4 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-blue-50 border-blue-200'}`}>
                <p className="text-sm font-bold mb-2">How it works:</p>
                <ul className="text-xs text-slate-500 space-y-1">
                  <li>• Each tenant gets their own unique URL with their ID embedded</li>
                  <li>• The login page automatically fetches the tenant's logo, name and brand colours</li>
                  <li>• No DNS or subdomain setup required</li>
                  <li>• Share the URL directly via email or your onboarding flow</li>
                </ul>
              </div>
            </div>
          ) : (
            <div className={`p-8 rounded-xl border text-center ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <Shield size={48} className="text-slate-400 mb-4 mx-auto" />
              <p className="text-sm text-slate-500">Select a tenant above to generate their sign-in URL.</p>
            </div>
          )}
        </>
      )}

      {/* RELATED SETTINGS TAB (MAINTENANCE MODE) */}
      {activeTab === 'related' && (
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Wrench size={20} className="text-indigo-500"/> Maintenance Mode</h2>
          
          <div className={`mb-6 p-4 rounded-lg border ${maintenanceMode ? 'bg-indigo-500/10 border-indigo-500/30' : (isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200')}`}>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={maintenanceMode} onChange={(e) => setMaintenanceMode(e.target.checked)} className="w-5 h-5 text-indigo-500 rounded" />
              <div>
                <p className={`font-bold ${maintenanceMode ? 'text-indigo-500' : ''}`}>Enable Maintenance Mode</p>
                <p className="text-xs text-slate-500 mt-1">Blocks all tenant logins. Shows the maintenance page.</p>
              </div>
            </label>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Select Template</label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {MAINTENANCE_TEMPLATES.map(t => (
                  <button key={t.id} onClick={() => handleTemplateChange(t.id)} className={`p-4 rounded-xl border-2 text-left transition-all relative overflow-hidden ${template === t.id ? 'border-indigo-500 bg-indigo-500/10' : isDark ? 'border-slate-700 hover:border-slate-600' : 'border-slate-200 hover:border-slate-300'}`}>
                    <div className={`${t.color} mb-2`}>{t.icon}</div>
                    <p className="text-xs font-bold">{t.label}</p>
                    {template === t.id && (
                      <div className="absolute top-2 right-2"><CheckCircle size={16} className="text-indigo-500" /></div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Title</label>
              <input type="text" value={maintenanceTitle} onChange={(e) => setMaintenanceTitle(e.target.value)} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Message</label>
              <textarea rows="3" value={maintenanceMessage} onChange={(e) => setMaintenanceMessage(e.target.value)} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
            </div>

            <div className={`p-4 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <p className="text-sm font-bold mb-2">Live Preview</p>
              <div className="rounded-lg p-8 flex flex-col items-center justify-center text-center" style={{ background: '#F9F9F9' }}>
                <div className="mb-4 text-indigo-500">
                  {MAINTENANCE_TEMPLATES.find(t => t.id === template)?.icon}
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{maintenanceTitle}</h3>
                <p className="text-sm text-gray-600 max-w-md">{maintenanceMessage}</p>
              </div>
            </div>

            <button onClick={handleSaveGlobal} disabled={saving} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-bold disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Maintenance'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
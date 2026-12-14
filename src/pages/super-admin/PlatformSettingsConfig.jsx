import { useState, useEffect } from 'react';
import axios from 'axios';
import { CheckCircle, AlertCircle, Wrench, Palette, Shield, Mail, Settings as SettingsIcon, Copy, ExternalLink, Calendar, AlertOctagon, Zap, Lock, Wifi, Search, CreditCard, Plus, Trash2, Save } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const MAINTENANCE_TEMPLATES = [
  { id: 'scheduled', label: 'Scheduled maintenance', hint: 'Planned work, announced ahead', Icon: Calendar, tone: 'text-blue-500 bg-blue-500/10', title: 'Scheduled Maintenance', message: 'We are currently performing scheduled maintenance to improve your experience. We will be back online shortly.' },
  { id: 'emergency', label: 'Emergency downtime', hint: 'Unexpected outage', Icon: AlertOctagon, tone: 'text-red-500 bg-red-500/10', title: 'Emergency Downtime', message: 'We are experiencing an unexpected outage. Our engineering team is working around the clock to restore service.' },
  { id: 'upgrade', label: 'System upgrade', hint: 'New version rollout', Icon: Zap, tone: 'text-amber-500 bg-amber-500/10', title: 'System Upgrade in Progress', message: 'We are upgrading our core systems to serve you better. The platform will be back online within the hour.' },
  { id: 'security', label: 'Security patching', hint: 'Critical security fixes', Icon: Lock, tone: 'text-violet-500 bg-violet-500/10', title: 'Security Update in Progress', message: 'We are applying critical security patches. Your data remains safe. We will return shortly.' },
  { id: 'network', label: 'Network issues', hint: 'Connectivity disruption', Icon: Wifi, tone: 'text-orange-500 bg-orange-500/10', title: 'Network Connectivity Issues', message: 'We are experiencing network disruptions. Our engineers are actively investigating. Please try again in a few minutes.' },
];

const TABS = [
  { id: 'general', label: 'General', Icon: SettingsIcon, about: 'Platform-wide support details.' },
  { id: 'contact', label: 'Contact and social', Icon: Mail, about: 'How each tenant’s users can reach them.' },
  { id: 'branding', label: 'Branding', Icon: Palette, about: 'Colours for each tenant, with a readability check.' },
  { id: 'signin', label: 'Sign-in screens', Icon: Shield, about: 'Branded sign-in links for tenants.' },
  { id: 'subscription', label: 'Subscription Plans', Icon: CreditCard, about: 'Pricing and features for each tier.' },
  { id: 'related', label: 'Maintenance', Icon: Wrench, about: 'Take the platform offline and tell people why.' },
];

const DEFAULT_PLANS = [
  {
    key: 'starter', name: 'Starter', price: 199,
    features: [
      'Up to 5 users',
      '1 Monitoring Integration (Zabbix)',
      'Basic Alert Ingestion',
      'Standard Ticketing',
      'Basic Analytics Dashboard',
      'Email Notifications',
      '7-day audit log retention',
    ],
    max_users: 5, max_integrations: 1, sla_hours: 24,
  },
  {
    key: 'growth', name: 'Growth', price: 499,
    features: [
      'Up to 20 users',
      '3 Monitoring Integrations',
      'Advanced Alert Routing',
      'SLA Breach Automation',
      'Team Management',
      'Performance Analytics',
      'Email & SMS Notifications',
      '30-day audit log retention',
      'Priority Email Support',
    ],
    max_users: 20, max_integrations: 3, sla_hours: 8,
  },
  {
    key: 'enterprise', name: 'Enterprise', price: 999,
    features: [
      'Unlimited users',
      'Unlimited integrations',
      'Custom Industry Profiles',
      'Advanced SLA & Escalation Rules',
      'Team Management + Lead Assignment',
      'Custom Branding & Login Page',
      'Full Analytics & KPI Reports',
      'All Notifications (Email, SMS, Webhook)',
      '365-day audit log retention',
      'Dedicated Account Manager',
      'Priority 24/7 Support',
    ],
    max_users: -1, max_integrations: -1, sla_hours: 2,
  },
];

const BRAND_COLOR_FIELDS = [
  { key: 'primary_color', label: 'Brand colour', hint: 'Buttons, links, highlights' },
  { key: 'secondary_color', label: 'Brand colour, dark shade', hint: 'Hover states and header bands' },
  { key: 'accent_color', label: 'Accent colour', hint: 'Secondary highlights and badges' },
  { key: 'bg_color', label: 'Page background', hint: 'Behind everything' },
  { key: 'alt_bg_color', label: 'Alternate section background', hint: 'Every second section' },
  { key: 'card_bg_color', label: 'Card background', hint: 'Cards, forms and menus' },
  { key: 'heading_color', label: 'Heading text', hint: 'Titles and main text' },
  { key: 'body_text_color', label: 'Body text', hint: 'Paragraphs and descriptions' },
  { key: 'muted_text_color', label: 'Muted text', hint: 'Captions, dates and small print' },
];

const CONTACT_FIELDS = [
  { key: 'support_phone', label: 'Support phone', placeholder: '+233 XX XXX XXXX' },
  { key: 'support_email', label: 'Support email', type: 'email', placeholder: 'support@company.com' },
  { key: 'address', label: 'Physical address', placeholder: '123 Main St, Accra, Ghana', wide: true, area: true },
];

const SOCIAL_FIELDS = [
  { key: 'social_facebook', label: 'Facebook', type: 'url', placeholder: 'https://facebook.com/yourpage' },
  { key: 'social_twitter', label: 'X (Twitter)', type: 'url', placeholder: 'https://x.com/yourhandle' },
  { key: 'social_instagram', label: 'Instagram', type: 'url', placeholder: 'https://instagram.com/yourhandle' },
  { key: 'social_linkedin', label: 'LinkedIn', type: 'url', placeholder: 'https://linkedin.com/company/yourcompany' },
  { key: 'social_whatsapp', label: 'WhatsApp number', placeholder: '+233 XX XXX XXXX', wide: true },
];

const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v || '');

function getContrast(hex1, hex2) {
  const lum = (hex) => {
    const [r, g, b] = hex.slice(1).match(/.{2}/g).map((x) => {
      const c = parseInt(x, 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = lum(hex1), b = lum(hex2);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function Panel({ ui, title, about, footer, children, className = '' }) {
  return (
    <section className={`rounded-xl border flex flex-col ${ui.card} ${className}`}>
      {title && (
        <header className={`px-6 py-4 border-b ${ui.line}`}>
          <h2 className="text-base font-semibold">{title}</h2>
          {about && <p className="text-sm text-slate-500 mt-0.5">{about}</p>}
        </header>
      )}
      <div className="p-6 flex-1">{children}</div>
      {footer && <footer className={`px-6 py-4 border-t flex justify-end ${ui.line}`}>{footer}</footer>}
    </section>
  );
}

function Button({ busy, children, ...props }) {
  return (
    <button {...props} disabled={busy || props.disabled} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50">
      {busy ? 'Saving...' : children}
    </button>
  );
}

function Fields({ ui, fields, values, onChange }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {fields.map((f) => {
        const Tag = f.area ? 'textarea' : 'input';
        return (
          <label key={f.key} className={`block ${f.wide ? 'md:col-span-2' : ''}`}>
            <span className="block text-sm font-medium mb-1.5">{f.label}</span>
            <Tag type={f.area ? undefined : f.type || 'text'} rows={f.area ? 2 : undefined} value={values[f.key] || ''} placeholder={f.placeholder} onChange={(e) => onChange(f.key, e.target.value)} className={ui.input} />
          </label>
        );
      })}
    </div>
  );
}

export default function PlatformSettingsConfig() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const ui = {
    card: isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
    line: isDark ? 'border-slate-800' : 'border-slate-200',
    soft: isDark ? 'bg-slate-950' : 'bg-slate-50',
    hover: isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100',
    active: isDark ? 'bg-indigo-500/15 text-indigo-300' : 'bg-indigo-50 text-indigo-700',
    input: `w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`,
  };

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('general');
  const [supportEmail, setSupportEmail] = useState('support@nocplatform.com');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [liveMode, setLiveMode] = useState(false);
  const [template, setTemplate] = useState('scheduled');
  const [maintenanceTitle, setMaintenanceTitle] = useState('Scheduled Maintenance');
  const [maintenanceMessage, setMaintenanceMessage] = useState('We are currently performing scheduled maintenance. Please check back soon.');
  const [saving, setSaving] = useState(false);
  const [tenants, setTenants] = useState([]);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [query, setQuery] = useState('');
  const [colors, setColors] = useState({});
  const [contact, setContact] = useState({});
  const [savingBrand, setSavingBrand] = useState(false);
  const [savingContact, setSavingContact] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [savingPlans, setSavingPlans] = useState(false);

  const token = localStorage.getItem('super_admin_token');
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  // Replace the localStorage load with API call
  useEffect(() => {
    (async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [s, t, p] = await Promise.all([
          axios.get(`${API_URL}/super-admin/settings`, { headers }),
          axios.get(`${API_URL}/super-admin/tenants`, { headers }),
          axios.get(`${API_URL}/super-admin/subscription-plans`, { headers }),
        ]);
        setSupportEmail(s.data.support_email);
        setMaintenanceMode(s.data.maintenance_mode);
        setLiveMode(s.data.maintenance_mode);
        setTemplate(s.data.maintenance_template || 'scheduled');
        setMaintenanceTitle(s.data.maintenance_title);
        setMaintenanceMessage(s.data.maintenance_message);
        setTenants(t.data);
        setPlans(p.data);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, [token]);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleTemplateChange = (t) => {
    setTemplate(t.id);
    setMaintenanceTitle(t.title);
    setMaintenanceMessage(t.message);
  };

  const handleSaveGlobal = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/super-admin/settings`, {
        support_email: supportEmail, maintenance_mode: maintenanceMode, default_tier: 'starter', default_max_users: 5,
        maintenance_template: template, maintenance_title: maintenanceTitle, maintenance_message: maintenanceMessage,
      }, auth);
      setLiveMode(maintenanceMode);
      flash('success', 'Settings saved');
    } catch { flash('error', 'Failed to save settings.'); }
    finally { setSaving(false); }
  };

  const handleSavePlans = async () => {
    setSavingPlans(true);
    try {
      await axios.put(`${API_URL}/super-admin/subscription-plans`, { plans }, auth);
      flash('success', 'Subscription plans saved to database!');
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Failed to save plans.');
    } finally {
      setSavingPlans(false);
    }
  };

  const updatePlan = (key, field, value) => {
    setPlans(plans.map(p => p.key === key ? { ...p, [field]: value } : p));
  };

  const updatePlanFeature = (key, index, value) => {
    setPlans(plans.map(p => {
      if (p.key !== key) return p;
      const features = [...p.features];
      features[index] = value;
      return { ...p, features };
    }));
  };

  const addPlanFeature = (key) => {
    setPlans(plans.map(p => p.key === key ? { ...p, features: [...p.features, ''] } : p));
  };

  const removePlanFeature = (key, index) => {
    setPlans(plans.map(p => p.key === key ? { ...p, features: p.features.filter((_, i) => i !== index) } : p));
  };

  const handleSelectTenant = (tenant) => {
    setSelectedTenant(tenant);
    setColors(Object.fromEntries(BRAND_COLOR_FIELDS.map((f) => [f.key, tenant[f.key] || '#000000'])));
    setContact(Object.fromEntries([...CONTACT_FIELDS, ...SOCIAL_FIELDS].map((f) => [f.key, tenant[f.key] || ''])));
  };

  const saveTenant = async (data, setBusy, label) => {
    const tenant = selectedTenant;
    setBusy(true);
    try {
      await axios.put(`${API_URL}/super-admin/tenants/${tenant.id}`, data, auth);
      setTenants((list) => list.map((t) => (t.id === tenant.id ? { ...t, ...data } : t)));
      setSelectedTenant((cur) => (cur?.id === tenant.id ? { ...cur, ...data } : cur));
      flash('success', `${label} saved for ${tenant.company_name || tenant.name}`);
    } catch { flash('error', `Failed to save ${label.toLowerCase()}.`); }
    finally { setBusy(false); }
  };

  const loginUrl = selectedTenant ? `${window.location.origin}/?tenant=${selectedTenant.id}` : '';

  const handleCopyLoginUrl = async () => {
    try {
      await navigator.clipboard.writeText(loginUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch { flash('error', 'Could not copy. Select the link and copy it manually.'); }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading settings...</div>;

  const tab = TABS.find((t) => t.id === activeTab);
  const current = MAINTENANCE_TEMPLATES.find((t) => t.id === template) || MAINTENANCE_TEMPLATES[0];
  const tenantName = selectedTenant?.company_name || selectedTenant?.name;
  const needsTenant = ['contact', 'branding', 'signin'].includes(activeTab);
  const shown = tenants.filter((t) => (t.company_name || t.name || '').toLowerCase().includes(query.toLowerCase()));
  const checks = [
    ['Heading text on page', colors.heading_color, colors.bg_color],
    ['Body text on page', colors.body_text_color, colors.bg_color],
    ['Body text on cards', colors.body_text_color, colors.card_bg_color],
    ['Muted text on page', colors.muted_text_color, colors.bg_color],
    ['Brand colour as text', colors.primary_color, colors.bg_color],
    ['White text on brand colour', '#FFFFFF', colors.primary_color],
    ['White text on dark shade', '#FFFFFF', colors.secondary_color],
  ];

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${liveMode ? 'border-amber-500/40 bg-amber-500/10 text-amber-600' : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'}`}>
          <span className={`w-2 h-2 rounded-full ${liveMode ? 'bg-amber-500' : 'bg-emerald-500'}`} />
          {liveMode ? 'Maintenance mode is on' : 'Platform is online'}
        </span>
      </div>

      <nav className={`flex gap-1 overflow-x-auto border-b ${ui.line}`}>
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)} className={`flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-medium border-b-2 -mb-px ${activeTab === id ? 'border-indigo-500 text-indigo-500' : 'border-transparent text-slate-500 hover:text-indigo-500'}`}>
            <Icon size={16} />{label}
          </button>
        ))}
      </nav>

      {message.text && (
        <div role="status" className={`p-4 rounded-lg flex items-center gap-2 border text-sm ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600' : 'bg-red-500/10 border-red-500/40 text-red-500'}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}{message.text}
        </div>
      )}

      {activeTab === 'general' && (
        <Panel ui={ui} title="General settings" about="Used across the whole platform." footer={<Button busy={saving} onClick={handleSaveGlobal}>Save settings</Button>}>
          <div className="grid lg:grid-cols-3 gap-6">
            <div>
              <p className="text-sm font-medium">Support email</p>
              <p className="text-sm text-slate-500 mt-1">The platform’s main address for support requests.</p>
            </div>
            <input aria-label="Support email" type="email" value={supportEmail || ''} onChange={(e) => setSupportEmail(e.target.value)} className={`${ui.input} lg:col-span-2 self-start`} />
          </div>
        </Panel>
      )}

      {needsTenant && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          <aside className={`rounded-xl border p-3 ${ui.card}`}>
            <div className="relative mb-2">
              <Search size={15} className="absolute left-3 top-3 text-slate-400" />
              <input aria-label="Search tenants" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tenants" className={ui.input} style={{ paddingLeft: 34 }} />
            </div>
            <div className="max-h-96 lg:max-h-screen overflow-y-auto space-y-1">
              {shown.map((t) => (
                <button key={t.id} onClick={() => handleSelectTenant(t)} className={`w-full flex items-center gap-3 text-left p-2.5 rounded-lg ${selectedTenant?.id === t.id ? ui.active : ui.hover}`}>
                  <span className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-sm font-bold text-white" style={{ background: t.primary_color || '#6366f1' }}>
                    {(t.company_name || t.name || '?').charAt(0).toUpperCase()}
                  </span>
                  <span className="text-sm font-medium truncate">{t.company_name || t.name}</span>
                </button>
              ))}
              {!shown.length && <p className="text-sm text-slate-500 p-2">No tenants found.</p>}
            </div>
          </aside>

          <div className="lg:col-span-3 space-y-6 min-w-0">
            {!selectedTenant && (
              <Panel ui={ui}>
                <div className="py-20 text-center">
                  <tab.Icon size={40} className="mx-auto mb-3 text-slate-400" />
                  <p className="text-sm text-slate-500">Select a tenant from the list to continue.</p>
                </div>
              </Panel>
            )}

            {selectedTenant && activeTab === 'contact' && (
              <Panel ui={ui} title={`${tenantName}: contact and social`} footer={<Button busy={savingContact} onClick={() => saveTenant(contact, setSavingContact, 'Contact details')}>Save contact details</Button>}>
                <Fields ui={ui} fields={CONTACT_FIELDS} values={contact} onChange={(k, v) => setContact({ ...contact, [k]: v })} />
                <h3 className={`text-sm font-semibold mt-8 mb-4 pt-6 border-t ${ui.line}`}>Social media</h3>
                <Fields ui={ui} fields={SOCIAL_FIELDS} values={contact} onChange={(k, v) => setContact({ ...contact, [k]: v })} />
              </Panel>
            )}

            {selectedTenant && activeTab === 'branding' && (
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
                <Panel ui={ui} className="xl:col-span-3" title={`${tenantName}: brand colours`} footer={<Button busy={savingBrand} disabled={!Object.values(colors).every(isHex)} onClick={() => saveTenant(colors, setSavingBrand, 'Branding')}>Save brand colours</Button>}>
                  <div className="space-y-4">
                    {BRAND_COLOR_FIELDS.map((f) => (
                      <div key={f.key} className="flex items-center gap-3">
                        <input aria-label={f.label} type="color" value={isHex(colors[f.key]) ? colors[f.key] : '#000000'} onChange={(e) => setColors({ ...colors, [f.key]: e.target.value })} className="w-10 h-10 shrink-0 cursor-pointer rounded border-0 bg-transparent" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{f.label}</p>
                          <p className="text-xs text-slate-500">{f.hint}</p>
                        </div>
                        <div className="w-28 shrink-0">
                          <input aria-label={`${f.label} hex code`} value={colors[f.key] || ''} onChange={(e) => setColors({ ...colors, [f.key]: e.target.value })} className={`${ui.input} font-mono`} />
                        </div>
                      </div>
                    ))}
                  </div>
                </Panel>

                <div className="xl:col-span-2 space-y-6">
                  <Panel ui={ui} title="Preview">
                    <div className="rounded-lg overflow-hidden border border-slate-200" style={{ background: colors.bg_color }}>
                      <div className="px-4 py-3 text-sm font-semibold text-white" style={{ background: colors.secondary_color }}>{tenantName}</div>
                      <div className="p-4">
                        <div className="rounded-lg p-4" style={{ background: colors.card_bg_color }}>
                          <p className="font-bold" style={{ color: colors.heading_color }}>Card heading</p>
                          <p className="text-sm my-2" style={{ color: colors.body_text_color }}>This is how body text will read.</p>
                          <p className="text-xs mb-3" style={{ color: colors.muted_text_color }}>Muted caption</p>
                          <span className="inline-block rounded-md px-3 py-1.5 text-xs font-semibold text-white" style={{ background: colors.primary_color }}>Button</span>
                          <span className="inline-block ml-2 rounded-full px-2 py-1 text-xs font-semibold" style={{ background: colors.accent_color, color: '#fff' }}>Badge</span>
                        </div>
                      </div>
                      <div className="px-4 py-3 text-xs" style={{ background: colors.alt_bg_color, color: colors.body_text_color }}>Alternate section</div>
                    </div>
                  </Panel>

                  <Panel ui={ui} title="Readability" about="Text needs at least 4.5 to 1 contrast (WCAG AA).">
                    {checks.map(([label, fg, bg]) => {
                      const ratio = isHex(fg) && isHex(bg) ? getContrast(fg, bg) : null;
                      const pass = ratio >= 4.5;
                      return (
                        <div key={label} className="flex items-center justify-between gap-2 py-2 text-sm">
                          <span>{label}</span>
                          <span className={`text-xs font-semibold whitespace-nowrap ${pass ? 'text-emerald-500' : 'text-red-500'}`}>{ratio ? `${ratio.toFixed(2)} ${pass ? 'Pass' : 'Fail'}` : 'Invalid code'}</span>
                        </div>
                      );
                    })}
                  </Panel>
                </div>
              </div>
            )}

            {selectedTenant && activeTab === 'signin' && (
              <Panel ui={ui} title={`Sign-in link for ${tenantName}`} about="Visitors see this tenant’s logo, name and colours. No DNS or subdomain setup is needed.">
                <div className={`p-4 rounded-lg border font-mono text-sm break-all ${ui.soft} ${ui.line}`}>{loginUrl}</div>
                <div className="flex flex-wrap gap-3 mt-4">
                  <Button onClick={handleCopyLoginUrl}>{copiedUrl ? <CheckCircle size={16} /> : <Copy size={16} />}{copiedUrl ? 'Copied' : 'Copy link'}</Button>
                  <a href={loginUrl} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border text-sm font-semibold ${ui.line} ${ui.hover}`}>
                    <ExternalLink size={16} />Open preview
                  </a>
                </div>
              </Panel>
            )}
          </div>
        </div>
      )}

      {activeTab === 'subscription' && (
        <div className="space-y-6">
          <Panel ui={ui} title="Subscription Plans" about="Set pricing, features, and limits for each tier. Tenants see these plans on their Subscription page.">
            <div className="space-y-6">
              {plans.map((plan) => (
                <div key={plan.key} className={`rounded-lg border p-5 ${ui.card}`}>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Plan Name</label>
                      <input type="text" value={plan.name} onChange={(e) => updatePlan(plan.key, 'name', e.target.value)} className={ui.input} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Price (USD / month)</label>
                      <input type="number" value={plan.price} onChange={(e) => updatePlan(plan.key, 'price', parseFloat(e.target.value) || 0)} className={ui.input} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Max Users (-1 = unlimited)</label>
                      <input type="number" value={plan.max_users} onChange={(e) => updatePlan(plan.key, 'max_users', parseInt(e.target.value) || 0)} className={ui.input} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Max Integrations (-1 = unlimited)</label>
                      <input type="number" value={plan.max_integrations} onChange={(e) => updatePlan(plan.key, 'max_integrations', parseInt(e.target.value) || 0)} className={ui.input} />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium">Features</label>
                      <button onClick={() => addPlanFeature(plan.key)} className="text-xs px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1">
                        <Plus size={12} /> Add Feature
                      </button>
                    </div>
                    <div className="space-y-2">
                      {plan.features.map((feature, index) => (
                        <div key={index} className="flex gap-2 items-center">
                          <input type="text" value={feature} onChange={(e) => updatePlanFeature(plan.key, index, e.target.value)} className={`${ui.input} flex-1`} placeholder="Feature description" />
                          <button onClick={() => removePlanFeature(plan.key, index)} className="p-2 rounded text-red-500 hover:bg-red-500/10">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
          <div className="flex justify-end">
            <Button busy={savingPlans} onClick={handleSavePlans}><Save size={16} /> Save Subscription Plans</Button>
          </div>
          <div className={`p-4 rounded-lg border text-sm ${ui.soft} ${ui.line}`}>
            <strong>Note:</strong> Plans are currently saved to browser storage. To make them sync across all tenants, we'll need to add a backend endpoint to store them in the database. Let me know if you want that.
          </div>
        </div>
      )}

      {activeTab === 'related' && (
        <div className="space-y-6">
          <div className={`rounded-xl border p-5 flex items-center justify-between gap-4 ${maintenanceMode ? 'border-amber-500/40 bg-amber-500/10' : ui.card}`}>
            <div>
              <p className="font-semibold">Maintenance mode</p>
              <p className="text-sm text-slate-500 mt-0.5">
                Blocks all tenant logins and shows the maintenance page.
                {maintenanceMode !== liveMode && <strong className="text-amber-600"> Not applied until you save.</strong>}
              </p>
            </div>
            <button role="switch" aria-checked={maintenanceMode} aria-label="Maintenance mode" onClick={() => setMaintenanceMode(!maintenanceMode)} className={`relative w-12 h-7 shrink-0 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-400 ${maintenanceMode ? 'bg-amber-500' : 'bg-slate-400'}`}>
              <span className="absolute top-1 w-5 h-5 rounded-full bg-white transition-all" style={{ left: maintenanceMode ? 24 : 4 }} />
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <Panel ui={ui} className="xl:col-span-3" title="Template" about="Choosing one replaces the title and message.">
              <div role="radiogroup" className="space-y-2">
                {MAINTENANCE_TEMPLATES.map((t) => {
                  const on = template === t.id;
                  return (
                    <button key={t.id} role="radio" aria-checked={on} onClick={() => handleTemplateChange(t)} className={`w-full flex items-center gap-3 rounded-lg border p-3 text-left ${on ? 'border-indigo-500 ring-1 ring-indigo-500' : `${ui.line} ${ui.hover}`}`}>
                      <span className={`w-10 h-10 shrink-0 rounded-lg flex items-center justify-center ${t.tone}`}><t.Icon size={20} /></span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-semibold">{t.label}</span>
                        <span className="block text-xs text-slate-500">{t.hint}</span>
                      </span>
                      {on && <CheckCircle size={18} className="shrink-0 text-indigo-500" />}
                    </button>
                  );
                })}
              </div>
            </Panel>

            <Panel ui={ui} className="xl:col-span-4" title="Message" about="Edit the wording people will see.">
              <label className="block mb-5">
                <span className="block text-sm font-medium mb-1.5">Title</span>
                <input value={maintenanceTitle || ''} onChange={(e) => setMaintenanceTitle(e.target.value)} className={ui.input} />
              </label>
              <label className="block">
                <span className="block text-sm font-medium mb-1.5">Message</span>
                <textarea rows="7" value={maintenanceMessage || ''} onChange={(e) => setMaintenanceMessage(e.target.value)} className={ui.input} />
              </label>
            </Panel>

            <Panel ui={ui} className="xl:col-span-5" title="Live preview">
              <div className={`h-full flex flex-col rounded-lg border overflow-hidden ${ui.line}`}>
                <div className={`flex gap-1.5 px-3 py-2.5 ${ui.soft}`}>
                  {[0, 1, 2].map((i) => <span key={i} className="w-2.5 h-2.5 rounded-full bg-slate-400/50" />)}
                </div>
                <div className="flex-1 min-h-80 flex flex-col items-center justify-center text-center p-8 bg-white">
                  <span className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-5 ${current.tone}`}><current.Icon size={30} /></span>
                  <h3 className="text-2xl font-bold text-slate-900 mb-3">{maintenanceTitle}</h3>
                  <p className="text-sm leading-relaxed text-slate-600 max-w-sm">{maintenanceMessage}</p>
                </div>
              </div>
            </Panel>
          </div>

          <div className="flex justify-end">
            <Button busy={saving} onClick={handleSaveGlobal}>Save maintenance settings</Button>
          </div>
        </div>
      )}
    </div>
  );
}
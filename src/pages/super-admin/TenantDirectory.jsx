import { useState, useEffect, useRef, useMemo } from 'react';
import axios from 'axios';
import {
  Building2, Search, MapPin, X, Activity, Users, Shield, Edit,
  Download, Save, AlertTriangle, Info, CheckCircle, PowerOff, Power, Mail, Server, Trash2, ArrowLeft,
  ChevronRight, Globe, Phone, User, Layers, CreditCard, Gauge, Settings, LayoutDashboard, ImageIcon, Send,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const TIER_STYLES = {
  starter: 'bg-indigo-500/10 text-indigo-500 ring-indigo-500/20',
  growth: 'bg-emerald-500/10 text-emerald-500 ring-emerald-500/20',
  enterprise: 'bg-amber-500/10 text-amber-500 ring-amber-500/20',
};
const AVATAR_GRADIENTS = [
  'from-indigo-500 to-violet-600', 'from-sky-500 to-indigo-600', 'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600', 'from-pink-500 to-rose-600', 'from-fuchsia-500 to-purple-600',
];
const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'billing', label: 'Billing', icon: CreditCard },
  { id: 'utilization', label: 'Utilization', icon: Gauge },
];
const TIERS = [
  { key: 'starter', name: 'Starter', price: 199, color: 'text-indigo-500' },
  { key: 'growth', name: 'Growth', price: 499, color: 'text-emerald-500' },
  { key: 'enterprise', name: 'Enterprise', price: 999, color: 'text-amber-500' },
];

const surface = (isDark) => (isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200 shadow-sm');
const subtle = (isDark) => (isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200');
const muted = (isDark) => (isDark ? 'text-slate-400' : 'text-slate-500');
const heading = (isDark) => (isDark ? 'text-white' : 'text-slate-900');
const inputCls = (isDark) =>
  `w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 ${
    isDark ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
  }`;

function Avatar({ name = '?', size = 'w-10 h-10', text = 'text-sm' }) {
  const label = String(name).trim();
  const initials = label.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  const hash = [...label].reduce((h, c) => h + c.charCodeAt(0), 0);
  return (
    <div className={`${size} rounded-xl bg-gradient-to-br ${AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length]} flex items-center justify-center text-white font-bold shrink-0 shadow-sm ${text}`}>
      {initials}
    </div>
  );
}

function TenantLogo({ tenant, size = 'w-10 h-10', text = 'text-sm' }) {
  const imageUrl = tenant.login_hero_image_url;
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={tenant.company_name || tenant.name}
        className={`${size} rounded-xl object-cover shrink-0 shadow-sm border border-slate-300/40`}
      />
    );
  }
  return <Avatar name={tenant.company_name || tenant.name} size={size} text={text} />;
}

function TierBadge({ tier }) {
  const style = TIER_STYLES[String(tier).toLowerCase()] || 'bg-slate-500/10 text-slate-500 ring-slate-500/20';
  return <span className={`px-2 py-0.5 rounded-md text-xs font-bold capitalize ring-1 ring-inset ${style}`}>{tier || 'N/A'}</span>;
}

function StatusPill({ status }) {
  const active = status === 'active';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold uppercase ${active ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
      <i className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-red-500'}`} />
      {status}
    </span>
  );
}

function PublishPill({ isPublished }) {
  if (isPublished) return null;
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/40 uppercase">
      <i className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
      Unpublished
    </span>
  );
}

function Field({ isDark, label, hint, className = '', children }) {
  return (
    <div className={className}>
      <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{label}</label>
      {children}
      {hint && <p className="text-xs mt-1 text-slate-500">{hint}</p>}
    </div>
  );
}

function InfoRow({ isDark, icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <span className={`p-1.5 rounded-md mt-0.5 ${isDark ? 'bg-slate-900 text-slate-400' : 'bg-slate-100 text-slate-500'}`}><Icon size={14} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className={`text-sm font-semibold break-words ${heading(isDark)}`}>{children}</div>
      </div>
    </div>
  );
}

function Panel({ isDark, title, icon: Icon, right, className = '', children }) {
  return (
    <div className={`rounded-xl border p-4 ${surface(isDark)} ${className}`}>
      {(title || right) && (
        <div className="flex items-center justify-between mb-3">
          <h3 className={`font-bold flex items-center gap-2 ${heading(isDark)}`}>
            {Icon && <Icon size={15} className="text-indigo-500" />} {title}
          </h3>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

function ChartTooltip({ active, payload, label, isDark }) {
  if (!active || !payload?.length) return null;
  return (
    <div className={`rounded-lg border px-3 py-2 shadow-xl text-xs ${isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'}`}>
      <p className="font-bold mb-1 opacity-70">{label}</p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 font-semibold"><i className="w-2 h-2 rounded-full inline-block" style={{ background: p.color || p.stroke }} />{p.name}</span>
          <span className="font-bold tabular-nums">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function SummaryChip({ isDark, label, value, tone }) {
  return (
    <div className={`rounded-xl border px-3.5 py-2 ${surface(isDark)}`}>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`text-xl font-bold tabular-nums leading-tight ${tone || heading(isDark)}`}>{value}</p>
    </div>
  );
}

export default function TenantDirectory() {
  const { theme } = useSuperAdminTheme();
  const [tenants, setTenants] = useState([]);
  const [loadingTenants, setLoadingTenants] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [industries, setIndustries] = useState([]);

  const [selectedTenant, setSelectedTenant] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [activeAction, setActiveAction] = useState(null);

  const [admins, setAdmins] = useState([]);
  const [logs, setLogs] = useState([]);
  const [utilizationData, setUtilizationData] = useState([]);
  const [resourceData, setResourceData] = useState({ storage: 0, bandwidth: 0, compute: 0 });
  const [invoices, setInvoices] = useState([]);

  const [editForm, setEditForm] = useState({
    name: '', company_name: '', website: '', contact_name: '', contact_phone: '', country: '', region: '',
    industry_profile_id: '', login_hero_image_url: '', login_heading: '', login_subheading: '', login_features: [],
  });
  const [loadingAction, setLoadingAction] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [newTier, setNewTier] = useState('');

  const modalRef = useRef(null);
  const isDark = theme === 'dark';
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (modalRef.current && !modalRef.current.contains(event.target)) closeModal();
    };
    const handleEsc = (e) => { if (e.key === 'Escape') closeModal(); };
    if (isModalOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEsc);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isModalOpen]);

  const fetchTenants = async () => {
    try {
      const [tenantsRes, industriesRes] = await Promise.all([
        axios.get(`${API_URL}/super-admin/tenants`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/super-admin/industries`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setTenants(tenantsRes.data);
      setIndustries(industriesRes.data);
    } catch (err) {
      console.error('Failed to fetch tenants/industries:', err);
    } finally {
      setLoadingTenants(false);
    }
  };

  useEffect(() => { fetchTenants(); }, [token]);

  const openModal = (tenant) => {
    setSelectedTenant(tenant);
    setActiveTab('overview');
    setActiveAction(null);
    setUtilizationData([]);
    setResourceData({ storage: 0, bandwidth: 0, compute: 0 });
    setInvoices([]);
    setNewTier(tenant.subscription_tier?.toLowerCase() || '');
    setTimeout(() => setIsModalOpen(true), 10);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setTimeout(() => {
      setSelectedTenant(null);
      setActiveAction(null);
    }, 300);
  };

  const handleTabChange = async (tab) => {
    setActiveTab(tab);
    setActiveAction(null);

    if (tab === 'billing') {
      try {
        const res = await axios.get(`${API_URL}/super-admin/tenants/${selectedTenant.id}/invoices`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setInvoices(res.data || []);
      } catch (err) {
        console.error('Failed to load invoices', err);
        setInvoices([]);
      }
    }

    if (tab === 'utilization') {
      try {
        const res = await axios.get(`${API_URL}/super-admin/tenants/${selectedTenant.id}/utilization`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUtilizationData(res.data?.trend || []);
        setResourceData(res.data?.resources || { storage: 0, bandwidth: 0, compute: 0 });
      } catch (err) {
        console.error('Failed to load utilization', err);
        setUtilizationData([]);
        setResourceData({ storage: 0, bandwidth: 0, compute: 0 });
      }
    }
  };

  const handleToggleTenantStatus = async () => {
    if (!window.confirm(`Are you sure you want to change the status for ${selectedTenant.company_name}?`)) return;
    try {
      const res = await axios.put(
        `${API_URL}/super-admin/tenants/${selectedTenant.id}/status`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const newStatus = res.data.new_status;
      setSelectedTenant((prev) => ({ ...prev, subscription_status: newStatus }));
      setActionMessage(`Tenant successfully set to ${newStatus.toUpperCase()}`);
      fetchTenants();
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      setActionMessage('Failed to toggle tenant status.');
    }
  };

  const handlePublishTenant = async () => {
    if (!window.confirm(`Publish ${selectedTenant.company_name}?\n\nThis will send a welcome email to the tenant admin with a fresh temporary password.`)) return;

    setLoadingAction(true);
    try {
      await axios.post(
        `${API_URL}/super-admin/tenants/${selectedTenant.id}/publish`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setActionMessage('Tenant published — welcome email sent!');
      setSelectedTenant(prev => ({ ...prev, is_published: true }));
      fetchTenants();
      setTimeout(() => setActionMessage(''), 4000);
    } catch (err) {
      setActionMessage(err.response?.data?.detail || 'Failed to publish');
      setTimeout(() => setActionMessage(''), 4000);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleDeleteTenant = async () => {
    const confirmDelete = window.confirm(
      `WARNING: Are you absolutely sure you want to permanently delete ${selectedTenant.company_name}?\n\nThis will remove the tenant and all their data from the platform. This cannot be undone.`
    );
    if (!confirmDelete) return;

    try {
      await axios.delete(`${API_URL}/super-admin/tenants/${selectedTenant.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      closeModal();
      fetchTenants();
    } catch (err) {
      console.error('Delete failed:', err.response?.data || err.message);
      alert(`Failed to delete tenant:\n${err.response?.data?.detail || err.message}`);
    }
  };

  const handleActionClick = async (action) => {
    setActiveAction(action);
    setActionMessage('');
    setLoadingAction(true);

    if (action === 'edit') {
      setEditForm({
        name: selectedTenant.name || '',
        company_name: selectedTenant.company_name || '',
        website: selectedTenant.website || '',
        contact_name: selectedTenant.contact_name || '',
        contact_phone: selectedTenant.contact_phone || '',
        country: selectedTenant.country || '',
        region: selectedTenant.region || '',
        industry_profile_id: selectedTenant.industry_profile_id || '',
        login_hero_image_url: selectedTenant.login_hero_image_url || '',
        login_heading: selectedTenant.login_heading || '',
        login_subheading: selectedTenant.login_subheading || '',
        login_features: selectedTenant.login_features || [],
      });
    } else if (action === 'users') {
      try {
        const res = await axios.get(`${API_URL}/super-admin/tenants/${selectedTenant.id}/admins`, { headers: { Authorization: `Bearer ${token}` } });
        setAdmins(res.data);
      } catch (err) { console.error(err); }
    } else if (action === 'logs') {
      try {
        const res = await axios.get(`${API_URL}/super-admin/tenants/${selectedTenant.id}/logs`, { headers: { Authorization: `Bearer ${token}` } });
        setLogs(res.data);
      } catch (err) { console.error(err); }
    } else if (action === 'plan') {
      setNewTier(selectedTenant.subscription_tier?.toLowerCase() || 'starter');
    }
    setLoadingAction(false);
  };

  const handleSaveSettings = async () => {
    setLoadingAction(true);
    setActionMessage('');
    try {
      const payload = {
        name: editForm.name,
        company_name: editForm.company_name,
        website: editForm.website,
        contact_name: editForm.contact_name,
        contact_phone: editForm.contact_phone,
        country: editForm.country,
        region: editForm.region,
        industry_profile_id: editForm.industry_profile_id || null,
        login_hero_image_url: editForm.login_hero_image_url || null,
        login_heading: editForm.login_heading || null,
        login_subheading: editForm.login_subheading || null,
        login_features: editForm.login_features || [],
      };

      await axios.put(
        `${API_URL}/super-admin/tenants/${selectedTenant.id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setActionMessage('Settings saved successfully!');
      setSelectedTenant((prev) => ({ ...prev, ...payload }));
      fetchTenants();
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      console.error('Save failed:', err.response?.data || err.message);
      setActionMessage(`Failed: ${err.response?.data?.detail || err.message}`);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleChangePlan = async () => {
    if (!newTier || newTier === selectedTenant.subscription_tier?.toLowerCase()) {
      setActionMessage('No change — pick a different tier');
      setTimeout(() => setActionMessage(''), 3000);
      return;
    }

    if (!window.confirm(`Change ${selectedTenant.company_name} from ${selectedTenant.subscription_tier} to ${newTier}?`)) return;

    setLoadingAction(true);
    setActionMessage('');
    try {
      await axios.put(
        `${API_URL}/super-admin/tenants/${selectedTenant.id}`,
        { subscription_tier: newTier },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setActionMessage(`Plan changed to ${newTier.toUpperCase()}`);
      setSelectedTenant((prev) => ({ ...prev, subscription_tier: newTier.toUpperCase() }));
      fetchTenants();
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      setActionMessage(`Failed: ${err.response?.data?.detail || err.message}`);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleToggleAdmin = async (userId) => {
    try {
      await axios.put(`${API_URL}/super-admin/tenants/${selectedTenant.id}/admins/${userId}/status`, {}, { headers: { Authorization: `Bearer ${token}` } });
      const res = await axios.get(`${API_URL}/super-admin/tenants/${selectedTenant.id}/admins`, { headers: { Authorization: `Bearer ${token}` } });
      setAdmins(res.data);
    } catch (err) { alert('Failed to update user status'); }
  };

  const handleExportLogs = () => {
    const logData = logs.map((l) => ({
      'Timestamp': new Date(l.timestamp).toLocaleString(),
      'User Name': l.user_name,
      'User Email': l.user_email,
      'Role': l.user_role.toUpperCase(),
      'Action': l.action.replace(/_/g, ' ').toUpperCase(),
      'Entity': l.entity_type,
      'Details': JSON.stringify(l.details),
    }));

    const worksheet = XLSX.utils.json_to_sheet(logData);
    const header = [
      [`${selectedTenant.company_name || selectedTenant.name} - Security Audit Logs`],
      [`Generated by NOC Platform Super Admin on ${new Date().toLocaleString()}`],
      [],
    ];
    XLSX.utils.sheet_add_aoa(worksheet, header, { origin: 'A1' });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Audit Logs');
    XLSX.writeFile(workbook, `${selectedTenant.name}_Security_Logs_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const getIndustryName = (industryId) => {
    if (!industryId) return 'Not assigned';
    const industry = industries.find((i) => i.id === industryId);
    return industry ? industry.name : 'Unknown Industry';
  };

  const setField = (key) => (e) => setEditForm((f) => ({ ...f, [key]: e.target.value }));
  const setFeature = (i, key) => (e) => {
    const value = e.target.value;
    setEditForm((f) => {
      const updated = [...(f.login_features || [])];
      updated[i] = { ...updated[i], [key]: value };
      return { ...f, login_features: updated };
    });
  };

  const counts = useMemo(() => ({
    total: tenants.length,
    active: tenants.filter((t) => t.subscription_status === 'active').length,
    suspended: tenants.filter((t) => t.subscription_status !== 'active').length,
  }), [tenants]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      const matchesSearch = !q || t.name.toLowerCase().includes(q) || (t.company_name || '').toLowerCase().includes(q);
      const isActive = t.subscription_status === 'active';
      const matchesStatus = statusFilter === 'all' || (statusFilter === 'active' ? isActive : !isActive);
      return matchesSearch && matchesStatus;
    });
  }, [tenants, search, statusFilter]);

  const messageIsError = actionMessage.toLowerCase().startsWith('failed') || actionMessage.toLowerCase().startsWith('no change');
  const MessageBanner = actionMessage ? (
    <div className={`mb-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${messageIsError ? 'border-red-500/30 bg-red-500/10 text-red-500' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'}`}>
      {messageIsError ? <AlertTriangle size={15} /> : <CheckCircle size={15} />} {actionMessage}
    </div>
  ) : null;

  const settingsTiles = [
    { id: 'users', label: 'Manage Users', desc: 'Tenant admins, MFA and access', icon: Users, color: 'text-blue-500 bg-blue-500/10' },
    { id: 'plan', label: 'Change Plan', desc: 'Upgrade or downgrade subscription', icon: Layers, color: 'text-indigo-500 bg-indigo-500/10' },
    { id: 'logs', label: 'Security Logs', desc: 'Audit trail and export', icon: Shield, color: 'text-emerald-500 bg-emerald-500/10' },
    { id: 'edit', label: 'Edit Settings', desc: 'Company, location and branding', icon: Edit, color: 'text-orange-500 bg-orange-500/10' },
    { id: 'health', label: 'API Health', desc: 'Integration and database status', icon: Activity, color: 'text-purple-500 bg-purple-500/10' },
  ];

  return (
    <div className="flex flex-col gap-3 h-full min-h-0 lg:overflow-hidden">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className={`text-xl font-bold leading-tight ${heading(isDark)}`}>Tenant Directory</h2>
          <p className={`text-sm ${muted(isDark)}`}>Browse, manage and configure every organisation on the platform</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <SummaryChip isDark={isDark} label="Tenants" value={counts.total} />
          <SummaryChip isDark={isDark} label="Active" value={counts.active} tone="text-emerald-500" />
          <SummaryChip isDark={isDark} label="Suspended" value={counts.suspended} tone={counts.suspended ? 'text-red-500' : undefined} />
        </div>
      </div>

      <div className={`flex flex-col flex-1 min-h-[420px] lg:min-h-0 rounded-xl border overflow-hidden ${surface(isDark)}`}>
        <div className={`p-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 ${subtle(isDark)}`}>
          <div className="relative w-full sm:max-w-sm">
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} size={16} />
            <input
              type="text"
              placeholder="Search by tenant or company…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputCls(isDark)} pl-9`}
            />
          </div>
          <div className={`flex gap-0.5 p-1 rounded-lg border self-start ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
            {['all', 'active', 'suspended'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 text-xs font-bold uppercase rounded-md transition-colors ${
                  statusFilter === s ? 'bg-indigo-600 text-white shadow-sm' : isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className={`sticky top-0 z-10 uppercase text-xs border-b ${isDark ? 'bg-slate-900 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
              <tr>
                <th className="px-5 py-3 font-semibold">Company</th>
                <th className="px-5 py-3 font-semibold">Industry</th>
                <th className="px-5 py-3 font-semibold">Location</th>
                <th className="px-5 py-3 font-semibold">Tier</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 w-8" />
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800/70' : 'divide-slate-100'}`}>
              {loadingTenants && [0, 1, 2, 3, 4].map((i) => (
                <tr key={i}>
                  <td colSpan={6} className="px-5 py-3"><div className={`h-9 rounded-lg animate-pulse ${isDark ? 'bg-slate-900' : 'bg-slate-100'}`} /></td>
                </tr>
              ))}
              {!loadingTenants && filtered.map((tenant) => (
                <tr
                  key={tenant.id}
                  onClick={() => openModal(tenant)}
                  className={`group cursor-pointer transition-colors ${isDark ? 'hover:bg-slate-900/60' : 'hover:bg-indigo-50/40'}`}
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <TenantLogo tenant={tenant} />
                      <div className="min-w-0">
                        <div className={`font-bold truncate flex items-center gap-2 ${heading(isDark)}`}>
                          {tenant.name}
                          <PublishPill isPublished={tenant.is_published} />
                        </div>
                        <div className="text-xs text-slate-500 truncate">{tenant.company_name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-md ${tenant.industry_profile_id ? 'bg-indigo-500/10 text-indigo-500' : 'bg-slate-500/10 text-slate-500'}`}>
                      {getIndustryName(tenant.industry_profile_id)}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className={`text-xs flex items-center gap-1.5 ${muted(isDark)}`}><MapPin size={13} /> {tenant.region || 'N/A'}, {tenant.country || 'N/A'}</div>
                  </td>
                  <td className="px-5 py-3"><TierBadge tier={tenant.subscription_tier} /></td>
                  <td className="px-5 py-3"><StatusPill status={tenant.subscription_status} /></td>
                  <td className="px-3 py-3 text-slate-400 group-hover:text-indigo-500 transition-colors"><ChevronRight size={16} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          {!loadingTenants && filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className={`p-3 rounded-xl mb-3 ${isDark ? 'bg-slate-900 text-slate-500' : 'bg-slate-100 text-slate-400'}`}><Building2 size={22} /></div>
              <p className={`text-sm font-bold ${heading(isDark)}`}>No tenants found</p>
              <p className="text-xs text-slate-500 mt-1">Try a different search or status filter.</p>
            </div>
          )}
        </div>

        <div className={`px-5 py-2 border-t text-xs font-semibold shrink-0 ${subtle(isDark)} ${muted(isDark)}`}>
          Showing {filtered.length} of {counts.total} tenant{counts.total === 1 ? '' : 's'}
        </div>
      </div>

      {selectedTenant && (
        <div className={`fixed inset-0 bg-black/60 z-50 flex justify-end backdrop-blur-sm transition-opacity duration-300 ${isModalOpen ? 'opacity-100' : 'opacity-0'}`}>
          <div
            ref={modalRef}
            className={`w-full max-w-3xl h-full flex flex-col shadow-2xl transition-transform duration-300 transform ${isModalOpen ? 'translate-x-0' : 'translate-x-full'} ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}
          >
            <div className={`shrink-0 border-b ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div className="p-5 flex justify-between items-start gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <TenantLogo tenant={selectedTenant} size="w-14 h-14" text="text-lg" />
                  <div className="min-w-0">
                    <h2 className={`text-2xl font-bold truncate ${heading(isDark)}`}>{selectedTenant.company_name}</h2>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <StatusPill status={selectedTenant.subscription_status} />
                      <TierBadge tier={selectedTenant.subscription_tier} />
                      <PublishPill isPublished={selectedTenant.is_published} />
                      <span className="text-xs font-mono text-slate-500 truncate">ID: {selectedTenant.id}</span>
                    </div>
                  </div>
                </div>
                <button onClick={closeModal} aria-label="Close" className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}><X size={20} /></button>
              </div>

              <div className="flex px-5 gap-1">
                {TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => handleTabChange(id)}
                    className={`flex items-center gap-2 px-3 py-3 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === id ? 'border-indigo-500 text-indigo-500' : `border-transparent ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`
                    }`}
                  >
                    <Icon size={14} /> {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5">
              {activeTab === 'overview' && (
                <div className="space-y-4 animate-fade-in">
                  {MessageBanner}

                  <div className="grid grid-cols-3 gap-3">
                    <div className={`rounded-xl border p-3.5 ${surface(isDark)}`}>
                      <p className="text-sm font-medium text-slate-500">Plan</p>
                      <p className={`text-lg font-bold capitalize mt-1 ${heading(isDark)}`}>{selectedTenant.subscription_tier}</p>
                    </div>
                    <div className={`rounded-xl border p-3.5 ${surface(isDark)}`}>
                      <p className="text-sm font-medium text-slate-500">Max Users</p>
                      <p className={`text-lg font-bold mt-1 tabular-nums ${heading(isDark)}`}>{selectedTenant.max_users}</p>
                    </div>
                    <div className={`rounded-xl border p-3.5 ${surface(isDark)}`}>
                      <p className="text-sm font-medium text-slate-500">Industry</p>
                      <p className={`text-sm font-bold mt-1.5 truncate ${selectedTenant.industry_profile_id ? 'text-indigo-500' : 'text-slate-400'}`}>{getIndustryName(selectedTenant.industry_profile_id)}</p>
                    </div>
                  </div>

                  <Panel isDark={isDark} title="Company Details" icon={Building2}>
                    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y sm:divide-y-0 ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                      <InfoRow isDark={isDark} icon={Building2} label="Internal Name">{selectedTenant.name}</InfoRow>
                      <InfoRow isDark={isDark} icon={Building2} label="Company Name">{selectedTenant.company_name || 'N/A'}</InfoRow>
                      <InfoRow isDark={isDark} icon={Globe} label="Website">{selectedTenant.website || 'N/A'}</InfoRow>
                      <InfoRow isDark={isDark} icon={MapPin} label="Location">{selectedTenant.region || 'N/A'}, {selectedTenant.country || 'N/A'}</InfoRow>
                      <InfoRow isDark={isDark} icon={User} label="Contact Name">{selectedTenant.contact_name || 'N/A'}</InfoRow>
                      <InfoRow isDark={isDark} icon={Phone} label="Contact Phone">{selectedTenant.contact_phone || 'N/A'}</InfoRow>
                    </div>
                    <div className={`mt-2 pt-3 border-t flex items-center justify-between ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                      <span className="text-sm font-medium text-slate-500">Login Background</span>
                      {selectedTenant.login_hero_image_url ? (
                        <img src={selectedTenant.login_hero_image_url} alt="Login bg" className="w-24 h-14 rounded-lg object-cover border border-slate-300/30" />
                      ) : (
                        <span className="text-xs text-slate-400">Default gradient</span>
                      )}
                    </div>
                  </Panel>

                  <div className={`rounded-xl border p-4 ${isDark ? 'border-red-500/20 bg-red-500/5' : 'border-red-200 bg-red-50/60'}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-red-500 flex items-center gap-2"><AlertTriangle size={15} /> Account Controls</h3>
                        <p className={`text-xs mt-1 ${muted(isDark)}`}>
                          Currently <span className={`font-bold uppercase ${selectedTenant.subscription_status === 'active' ? 'text-emerald-500' : 'text-red-500'}`}>{selectedTenant.subscription_status}</span>. Deleting a tenant is permanent.
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0 flex-wrap">
                        {!selectedTenant.is_published && (
                          <button onClick={handlePublishTenant} disabled={loadingAction} className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors disabled:opacity-50">
                            <Send size={14} /> Publish
                          </button>
                        )}
                        <button onClick={handleToggleTenantStatus} className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold text-white transition-colors ${selectedTenant.subscription_status === 'active' ? 'bg-orange-600 hover:bg-orange-500' : 'bg-emerald-600 hover:bg-emerald-500'}`}>
                          {selectedTenant.subscription_status === 'active' ? <><PowerOff size={14} /> Suspend</> : <><Power size={14} /> Activate</>}
                        </button>
                        <button onClick={handleDeleteTenant} className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-500 transition-colors">
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="space-y-4 animate-fade-in">
                  {!activeAction ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {settingsTiles.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => handleActionClick(t.id)}
                          className={`group p-4 rounded-xl border flex items-center gap-3 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-500 ${surface(isDark)}`}
                        >
                          <span className={`p-2.5 rounded-lg ${t.color}`}><t.icon size={18} /></span>
                          <span className="flex-1 min-w-0">
                            <span className={`block text-sm font-bold ${heading(isDark)}`}>{t.label}</span>
                            <span className="block text-xs text-slate-500">{t.desc}</span>
                          </span>
                          <ChevronRight size={16} className="text-slate-400 group-hover:text-indigo-500" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <Panel isDark={isDark} className="animate-fade-in">
                      <button onClick={() => setActiveAction(null)} className={`flex items-center gap-2 text-xs font-bold mb-4 transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                        <ArrowLeft size={14} /> Back to Settings
                      </button>

                      <h3 className={`font-bold flex items-center gap-2 mb-4 ${heading(isDark)}`}>
                        {activeAction === 'logs' && <><Shield size={18} className="text-emerald-500" /> Security Logs</>}
                        {activeAction === 'users' && <><Users size={18} className="text-blue-500" /> Manage Users</>}
                        {activeAction === 'edit' && <><Edit size={18} className="text-orange-500" /> Edit Settings</>}
                        {activeAction === 'health' && <><Activity size={18} className="text-purple-500" /> API Health</>}
                        {activeAction === 'plan' && <><Layers size={18} className="text-indigo-500" /> Change Subscription Plan</>}
                      </h3>

                      {MessageBanner}
                      {loadingAction && <div className="text-sm text-slate-500 animate-pulse">Loading…</div>}

                      {!loadingAction && activeAction === 'plan' && (
                        <div className="space-y-5">
                          <div className={`p-4 rounded-xl border ${subtle(isDark)}`}>
                            <p className="text-sm font-medium text-slate-500 mb-1">Current Plan</p>
                            <p className={`text-2xl font-bold capitalize ${heading(isDark)}`}>{selectedTenant.subscription_tier}</p>
                            <p className={`text-xs mt-1 ${muted(isDark)}`}>
                              {TIERS.find(t => t.key === selectedTenant.subscription_tier?.toLowerCase())?.price
                                ? `$${TIERS.find(t => t.key === selectedTenant.subscription_tier?.toLowerCase()).price}/mo`
                                : 'Custom plan'}
                            </p>
                          </div>

                          <div>
                            <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Select New Plan</label>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              {TIERS.map((tier) => {
                                const isCurrent = selectedTenant.subscription_tier?.toLowerCase() === tier.key;
                                const isSelected = newTier === tier.key;
                                return (
                                  <button
                                    key={tier.key}
                                    onClick={() => setNewTier(tier.key)}
                                    disabled={isCurrent}
                                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                                      isSelected
                                        ? 'border-indigo-500 bg-indigo-500/10'
                                        : isCurrent
                                          ? `border-slate-300/40 ${isDark ? 'bg-slate-900/40 opacity-60 cursor-not-allowed' : 'bg-slate-50 opacity-60 cursor-not-allowed'}`
                                          : `${isDark ? 'border-slate-700 hover:border-slate-600' : 'border-slate-200 hover:border-slate-300'}`
                                    }`}
                                  >
                                    <div className="flex items-center justify-between mb-2">
                                      <span className={`font-bold capitalize ${isDark ? 'text-white' : 'text-slate-900'}`}>{tier.name}</span>
                                      {isCurrent && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-500/20 text-slate-500 uppercase">Current</span>}
                                    </div>
                                    <p className={`text-2xl font-bold ${tier.color}`}>${tier.price}<span className="text-xs font-normal text-slate-500">/mo</span></p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex gap-3 pt-2">
                            <button
                              onClick={handleChangePlan}
                              disabled={loadingAction || !newTier || newTier === selectedTenant.subscription_tier?.toLowerCase()}
                              className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                              <Save size={16} /> Apply Plan Change
                            </button>
                          </div>

                          <div className={`p-3 rounded-lg border text-xs ${isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' : 'bg-amber-50 border-amber-300 text-amber-700'}`}>
                            <strong>Note:</strong> Plan changes take effect immediately. The tenant's sidebar and module access will update on their next page refresh. Billing is not affected — use the Billing tab to manage invoices.
                          </div>
                        </div>
                      )}

                      {!loadingAction && activeAction === 'logs' && (
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-semibold text-slate-500">{logs.length} event{logs.length === 1 ? '' : 's'}</span>
                            <button onClick={handleExportLogs} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
                              <Download size={14} /> Export Detailed Logs
                            </button>
                          </div>
                          <div className="space-y-2 max-h-[28rem] overflow-y-auto pr-1">
                            {logs.length === 0 ? <p className="text-sm text-slate-500">No logs found.</p> : logs.map((log, i) => {
                              const isSuccess = log.action.toLowerCase().includes('success') || log.action.toLowerCase().includes('login');
                              const isFailed = log.action.toLowerCase().includes('fail') || log.action.toLowerCase().includes('error') || log.action.toLowerCase().includes('logout');
                              return (
                                <div key={i} className={`p-3 rounded-lg border text-sm flex items-start gap-3 ${subtle(isDark)}`}>
                                  {isSuccess ? <CheckCircle size={16} className="text-emerald-500 mt-0.5 shrink-0" /> : isFailed ? <PowerOff size={16} className="text-red-500 mt-0.5 shrink-0" /> : <Info size={16} className="text-blue-500 mt-0.5 shrink-0" />}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start gap-3">
                                      <p className={`text-xs font-bold ${isSuccess ? 'text-emerald-500' : isFailed ? 'text-red-500' : heading(isDark)}`}>{log.action.replace(/_/g, ' ').toUpperCase()}</p>
                                      <span className={`text-xs font-medium whitespace-nowrap ${muted(isDark)}`}>{new Date(log.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                    <p className={`text-xs mt-1 flex items-center gap-1.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}><Mail size={12} /> {log.user_email} <span className="opacity-60">({log.user_role})</span></p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {!loadingAction && activeAction === 'users' && (
                        <table className="w-full text-left text-sm">
                          <thead className={`text-xs uppercase border-b ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                            <tr><th className="pb-2 font-semibold">Admin</th><th className="pb-2 font-semibold">MFA</th><th className="pb-2 text-right font-semibold">Status</th></tr>
                          </thead>
                          <tbody>
                            {admins.map((u) => (
                              <tr key={u.id} className={`border-b last:border-0 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                                <td className="py-3">
                                  <div className="flex items-center gap-3">
                                    <Avatar name={u.full_name} size="w-8 h-8" text="text-xs" />
                                    <div><p className={`font-bold ${heading(isDark)}`}>{u.full_name}</p><p className={`text-xs ${muted(isDark)}`}>{u.email}</p></div>
                                  </div>
                                </td>
                                <td className="py-3">
                                  {u.mfa_enabled ? <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500"><CheckCircle size={12} /> Enabled</span> : <span className="text-xs text-slate-500">Disabled</span>}
                                </td>
                                <td className="py-3 text-right">
                                  <button onClick={() => handleToggleAdmin(u.id)} className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${u.is_active ? 'text-orange-500 border-orange-500/30 hover:bg-orange-500/10' : 'text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/10'}`}>
                                    {u.is_active ? <><PowerOff size={12} /> Suspend</> : <><Power size={12} /> Activate</>}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}

                      {!loadingAction && activeAction === 'edit' && (
                        <div className="space-y-5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field isDark={isDark} label="Internal Name"><input type="text" value={editForm.name} onChange={setField('name')} className={inputCls(isDark)} /></Field>
                            <Field isDark={isDark} label="Company Name"><input type="text" value={editForm.company_name} onChange={setField('company_name')} className={inputCls(isDark)} /></Field>
                            <Field isDark={isDark} label="Website"><input type="text" value={editForm.website} onChange={setField('website')} className={inputCls(isDark)} /></Field>
                            <Field isDark={isDark} label="Contact Name"><input type="text" value={editForm.contact_name} onChange={setField('contact_name')} className={inputCls(isDark)} /></Field>
                            <Field isDark={isDark} label="Contact Phone"><input type="text" value={editForm.contact_phone} onChange={setField('contact_phone')} className={inputCls(isDark)} /></Field>
                            <Field isDark={isDark} label="Industry Profile" hint="Changing the industry will NOT auto-apply new colors to this tenant's existing branding.">
                              <select value={editForm.industry_profile_id} onChange={setField('industry_profile_id')} className={inputCls(isDark)}>
                                <option value="">-- Not assigned --</option>
                                {industries.map((ind) => <option key={ind.id} value={ind.id}>{ind.name}</option>)}
                              </select>
                            </Field>
                            <Field isDark={isDark} label="Country"><input type="text" value={editForm.country} onChange={setField('country')} className={inputCls(isDark)} /></Field>
                            <Field isDark={isDark} label="Region / State"><input type="text" value={editForm.region} onChange={setField('region')} className={inputCls(isDark)} /></Field>
                          </div>

                          <div className={`pt-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                            <Field isDark={isDark} label="Login Page Background Image" hint="Displayed on the left panel of the tenant's login page. Recommended: 1200×1600, under 1MB.">
                              <div className="flex items-center gap-3">
                                {editForm.login_hero_image_url ? (
                                  <img src={editForm.login_hero_image_url} alt="Login background" className="w-20 h-20 rounded-lg object-cover border border-slate-300/40" />
                                ) : (
                                  <div className={`w-20 h-20 rounded-lg flex flex-col items-center justify-center gap-1 border border-dashed ${isDark ? 'bg-slate-900 border-slate-700 text-slate-500' : 'bg-slate-50 border-slate-300 text-slate-400'}`}>
                                    <ImageIcon size={18} /><span className="text-xs font-bold">None</span>
                                  </div>
                                )}
                                <label className={`cursor-pointer px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
                                  Upload Image
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files[0];
                                      if (!file) return;
                                      if (file.size > 1024 * 1024) { alert('Image must be smaller than 1MB'); return; }
                                      const reader = new FileReader();
                                      reader.onloadend = () => setEditForm((f) => ({ ...f, login_hero_image_url: reader.result }));
                                      reader.readAsDataURL(file);
                                    }}
                                  />
                                </label>
                                {editForm.login_hero_image_url && (
                                  <button type="button" onClick={() => setEditForm((f) => ({ ...f, login_hero_image_url: '' }))} className="text-xs font-bold text-red-500 hover:text-red-400">
                                    Remove
                                  </button>
                                )}
                              </div>
                            </Field>
                          </div>

                          <div className={`pt-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                            <h4 className={`text-sm font-bold ${heading(isDark)}`}>Login Page Text Content</h4>
                            <p className="text-xs text-slate-500 mb-3">Customize what appears over the login image. Leave blank to use the default NOC Platform copy.</p>
                            <div className="space-y-3">
                              <input type="text" placeholder="Heading (default: Welcome back.)" value={editForm.login_heading} onChange={setField('login_heading')} className={inputCls(isDark)} />
                              <textarea rows="2" placeholder="Subheading (default: Sign in to manage alerts...)" value={editForm.login_subheading} onChange={setField('login_subheading')} className={inputCls(isDark)} />
                              <div>
                                <p className="text-sm font-medium text-slate-500 mb-2">Feature Bullets (up to 3)</p>
                                {[0, 1, 2].map((i) => (
                                  <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                                    <input type="text" placeholder={`Feature ${i + 1} title`} value={editForm.login_features?.[i]?.title || ''} onChange={setFeature(i, 'title')} className={inputCls(isDark)} />
                                    <input type="text" placeholder="Short description" value={editForm.login_features?.[i]?.description || ''} onChange={setFeature(i, 'description')} className={inputCls(isDark)} />
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          <button onClick={handleSaveSettings} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg font-bold text-sm transition-colors">
                            <Save size={16} /> Save Changes
                          </button>
                        </div>
                      )}

                      {!loadingAction && activeAction === 'health' && (
                        <div className="space-y-3">
                          {[
                            { title: 'Zabbix Webhook', note: 'Last ping: 2 mins ago', badge: 'OPERATIONAL' },
                            { title: 'Database Connection', note: 'Latency: 14ms', badge: 'HEALTHY' },
                          ].map((s) => (
                            <div key={s.title} className={`p-4 rounded-xl border flex items-center justify-between ${subtle(isDark)}`}>
                              <div className="flex items-center gap-3">
                                <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500"><Server size={20} /></span>
                                <div><p className={`font-bold text-sm ${heading(isDark)}`}>{s.title}</p><p className={`text-xs ${muted(isDark)}`}>{s.note}</p></div>
                              </div>
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500">
                                <i className="w-1.5 h-1.5 rounded-full bg-emerald-500" />{s.badge}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </Panel>
                  )}
                </div>
              )}

              {activeTab === 'billing' && (
                <div className="animate-fade-in">
                  {invoices.length === 0 ? (
                    <div className={`rounded-xl border p-12 text-center ${surface(isDark)}`}>
                      <div className={`inline-flex p-3 rounded-xl mb-3 ${isDark ? 'bg-slate-900 text-slate-500' : 'bg-slate-100 text-slate-400'}`}><CreditCard size={22} /></div>
                      <h3 className={`text-base font-bold mb-1 ${heading(isDark)}`}>No Invoices Found</h3>
                      <p className={`text-sm ${muted(isDark)}`}>This tenant has not been billed yet.</p>
                    </div>
                  ) : (
                    <div className={`rounded-xl border overflow-hidden ${surface(isDark)}`}>
                      <table className="w-full text-left text-sm">
                        <thead className={`uppercase text-xs border-b ${isDark ? 'bg-slate-900 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                          <tr>
                            <th className="px-5 py-3 font-semibold">Invoice ID</th>
                            <th className="px-5 py-3 font-semibold">Amount</th>
                            <th className="px-5 py-3 font-semibold">Date Issued</th>
                            <th className="px-5 py-3 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                          {invoices.map((inv) => (
                            <tr key={inv.id} className={isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}>
                              <td className="px-5 py-3 font-mono text-xs">{inv.invoice_number}</td>
                              <td className={`px-5 py-3 font-bold tabular-nums ${heading(isDark)}`}>${inv.amount.toFixed(2)}</td>
                              <td className={`px-5 py-3 text-xs ${muted(isDark)}`}>
                                {new Date(inv.date).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </td>
                              <td className="px-5 py-3">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${inv.status === 'paid' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-orange-500/10 text-orange-500'}`}>{inv.status.toUpperCase()}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'utilization' && (
                <div className="space-y-4 animate-fade-in">
                  <Panel isDark={isDark} title="Platform Utilization (Last 6 Months)" icon={Layers}>
                    <div className="h-64">
                      {utilizationData.length === 0 ? (
                        <div className={`flex items-center justify-center h-full rounded-lg border border-dashed text-sm ${isDark ? 'border-slate-800 text-slate-500' : 'border-slate-300 text-slate-400'}`}>No utilization data available.</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={utilizationData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                            <defs>
                              <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                            <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: isDark ? '#94a3b8' : '#64748b' }} />
                            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: isDark ? '#94a3b8' : '#64748b' }} />
                            <Tooltip content={<ChartTooltip isDark={isDark} />} />
                            <Area type="monotone" dataKey="tickets" name="Tickets" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorTickets)" />
                            <Area type="monotone" dataKey="users" name="New Users" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorUsers)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </Panel>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
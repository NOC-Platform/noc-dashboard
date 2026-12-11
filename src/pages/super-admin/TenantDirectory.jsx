import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  Building2, Search, MapPin, X, Activity, Users, Shield, Edit,
  Download, Save, AlertTriangle, Info, CheckCircle, PowerOff, Power, Mail, Server, Trash2, ArrowLeft, LayoutGrid
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import TenantSidebarCustomizer from './TenantSidebarCustomizer';

export default function TenantDirectory() {
  const { theme } = useSuperAdminTheme();
  const [tenants, setTenants] = useState([]);
  const [search, setSearch] = useState('');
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
    industry_profile_id: '', login_hero_image_url: '', login_heading: '', login_subheading: '', login_features: []
  });
  const [loadingAction, setLoadingAction] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [showSidebarCustomizer, setShowSidebarCustomizer] = useState(false);

  const modalRef = useRef(null);
  const isDark = theme === 'dark';
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  // ── FIX 2: Don't close tenant modal while customizer is open
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showSidebarCustomizer) return;
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        closeModal();
      }
    };
    if (isModalOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isModalOpen, showSidebarCustomizer]);

  const fetchTenants = async () => {
    try {
      const [tenantsRes, industriesRes] = await Promise.all([
        axios.get(`${API_URL}/super-admin/tenants`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/super-admin/industries`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setTenants(tenantsRes.data);
      setIndustries(industriesRes.data);
    } catch (err) { console.error('Failed to fetch tenants/industries:', err); }
  };

  useEffect(() => { fetchTenants(); }, [token]);

  const openModal = (tenant) => {
    setSelectedTenant(tenant);
    setActiveTab('overview');
    setActiveAction(null);
    setUtilizationData([]);
    setResourceData({ storage: 0, bandwidth: 0, compute: 0 });
    setInvoices([]);
    setTimeout(() => setIsModalOpen(true), 10);
  };

  // ── FIX 3: Reset customizer flag on close
  const closeModal = () => {
    setIsModalOpen(false);
    setShowSidebarCustomizer(false);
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
          headers: { Authorization: `Bearer ${token}` }
        });
        setInvoices(res.data || []);
      } catch (err) {
        console.error("Failed to load invoices", err);
        setInvoices([]);
      }
    }

    if (tab === 'utilization') {
      try {
        const res = await axios.get(`${API_URL}/super-admin/tenants/${selectedTenant.id}/utilization`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUtilizationData(res.data?.trend || []);
        setResourceData(res.data?.resources || { storage: 0, bandwidth: 0, compute: 0 });
      } catch (err) {
        console.error("Failed to load utilization", err);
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
      setSelectedTenant(prev => ({ ...prev, subscription_status: newStatus }));
      setActionMessage(`Tenant successfully set to ${newStatus.toUpperCase()}`);
      fetchTenants();

      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      setActionMessage('Failed to toggle tenant status.');
    }
  };

  const handleDeleteTenant = async () => {
    const confirmDelete = window.confirm(
      `WARNING: Are you absolutely sure you want to permanently delete ${selectedTenant.company_name}?\n\nThis will remove the tenant and all their data from the platform. This cannot be undone.`
    );
    if (!confirmDelete) return;

    try {
      await axios.delete(`${API_URL}/super-admin/tenants/${selectedTenant.id}`, {
        headers: { Authorization: `Bearer ${token}` }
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
    }
    else if (action === 'users') {
      try {
        const res = await axios.get(`${API_URL}/super-admin/tenants/${selectedTenant.id}/admins`, { headers: { Authorization: `Bearer ${token}` } });
        setAdmins(res.data);
      } catch (err) { console.error(err); }
    }
    else if (action === 'logs') {
      try {
        const res = await axios.get(`${API_URL}/super-admin/tenants/${selectedTenant.id}/logs`, { headers: { Authorization: `Bearer ${token}` } });
        setLogs(res.data);
      } catch (err) { console.error(err); }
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
      setSelectedTenant(prev => ({ ...prev, ...payload }));
      fetchTenants();
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      console.error('Save failed:', err.response?.data || err.message);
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
    const logData = logs.map(l => ({
      'Timestamp': new Date(l.timestamp).toLocaleString(),
      'User Name': l.user_name,
      'User Email': l.user_email,
      'Role': l.user_role.toUpperCase(),
      'Action': l.action.replace(/_/g, ' ').toUpperCase(),
      'Entity': l.entity_type,
      'Details': JSON.stringify(l.details)
    }));

    const worksheet = XLSX.utils.json_to_sheet(logData);
    const header = [
      [`${selectedTenant.company_name || selectedTenant.name} - Security Audit Logs`],
      [`Generated by NOC Platform Super Admin on ${new Date().toLocaleString()}`],
      [],
    ];
    XLSX.utils.sheet_add_aoa(worksheet, header, { origin: "A1" });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Audit Logs");
    XLSX.writeFile(workbook, `${selectedTenant.name}_Security_Logs_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const getIndustryName = (industryId) => {
    if (!industryId) return 'Not assigned';
    const industry = industries.find(i => i.id === industryId);
    return industry ? industry.name : 'Unknown Industry';
  };

  const filtered = tenants.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className={`rounded-xl border shadow-sm overflow-hidden transition-colors duration-300 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`p-4 border-b flex items-center justify-between ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="relative w-full max-w-sm">
            <Search className={`absolute left-3 top-2.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} size={18} />
            <input type="text" placeholder="Search tenants..." value={search} onChange={(e) => setSearch(e.target.value)} className={`w-full pl-10 pr-4 py-2 rounded-lg border outline-none focus:border-indigo-500 transition-colors ${isDark ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`} />
          </div>
        </div>

        <table className="w-full text-left text-sm">
          <thead className={`uppercase text-xs border-b ${isDark ? 'bg-slate-900 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
            <tr>
              <th className="px-6 py-4 font-semibold">Company</th>
              <th className="px-6 py-4 font-semibold">Industry</th>
              <th className="px-6 py-4 font-semibold">Location</th>
              <th className="px-6 py-4 font-semibold">Tier</th>
              <th className="px-6 py-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
            {filtered.map((tenant) => (
              <tr key={tenant.id} onClick={() => openModal(tenant)} className={`cursor-pointer transition-colors ${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                      <Building2 size={20} />
                    </div>
                    <div>
                      <div className="font-bold">{tenant.name}</div>
                      <div className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{tenant.company_name}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`text-xs font-medium px-2 py-1 rounded-md ${tenant.industry_profile_id ? 'bg-indigo-500/10 text-indigo-500' : 'bg-slate-500/10 text-slate-500'}`}>
                    {getIndustryName(tenant.industry_profile_id)}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className={`text-sm flex items-center gap-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}><MapPin size={14} /> {tenant.region || 'N/A'}, {tenant.country || 'N/A'}</div>
                </td>
                <td className="px-6 py-4 capitalize font-medium">{tenant.subscription_tier}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${tenant.subscription_status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                    {tenant.subscription_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedTenant && (
        <div className={`fixed inset-0 bg-black/60 z-50 flex justify-end backdrop-blur-sm transition-opacity duration-300 ${isModalOpen ? 'opacity-100' : 'opacity-0'}`}>
          <div
            ref={modalRef}
            className={`w-full max-w-3xl h-full overflow-y-auto shadow-2xl transition-transform duration-300 transform ${isModalOpen ? 'translate-x-0' : 'translate-x-full'} ${isDark ? 'bg-slate-900' : 'bg-white'}`}
          >
            <div className={`sticky top-0 z-10 p-6 border-b flex justify-between items-center ${isDark ? 'bg-slate-900/90 border-slate-800 backdrop-blur-md' : 'bg-white/90 border-slate-200 backdrop-blur-md'}`}>
              <div>
                <h2 className="text-2xl font-bold flex items-center gap-3"><Building2 className="text-indigo-500" /> {selectedTenant.company_name}</h2>
                <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Tenant ID: {selectedTenant.id}</p>
              </div>
              <button onClick={closeModal} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}><X size={24} /></button>
            </div>

            <div className={`flex border-b px-6 gap-6 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              {['overview', 'settings', 'billing', 'utilization'].map(tab => (
                <button key={tab} onClick={() => handleTabChange(tab)} className={`py-4 text-sm font-medium capitalize border-b-2 transition-colors ${activeTab === tab ? 'border-indigo-500 text-indigo-500' : `border-transparent ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}`}>{tab}</button>
              ))}
            </div>

            <div className="p-6">
              {activeTab === 'overview' && (
                <div className="space-y-6 animate-fade-in">
                  <div className={`p-4 rounded-xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    <div>
                      <h3 className="font-bold">Account Status</h3>
                      <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Currently: <span className={selectedTenant.subscription_status === 'active' ? 'text-emerald-500 font-bold uppercase' : 'text-red-500 font-bold uppercase'}>{selectedTenant.subscription_status}</span>
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={handleToggleTenantStatus} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-white transition-colors ${selectedTenant.subscription_status === 'active' ? 'bg-orange-600 hover:bg-orange-500' : 'bg-emerald-600 hover:bg-emerald-500'}`}>
                        {selectedTenant.subscription_status === 'active' ? <><PowerOff size={16} /> Suspend</> : <><Power size={16} /> Activate</>}
                      </button>
                      <button onClick={handleDeleteTenant} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-white bg-red-600 hover:bg-red-500 transition-colors">
                        <Trash2 size={16} /> Delete Tenant
                      </button>
                    </div>
                  </div>

                  {actionMessage && <div className="text-sm text-emerald-500 font-medium">{actionMessage}</div>}

                  <div className="grid grid-cols-2 gap-4">
                    <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Subscription Plan</p>
                      <p className="text-xl font-bold mt-1 capitalize">{selectedTenant.subscription_tier}</p>
                    </div>
                    <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Max Users Allowed</p>
                      <p className="text-xl font-bold mt-1">{selectedTenant.max_users}</p>
                    </div>
                  </div>

                  <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <h3 className="font-bold mb-4">Company Details</h3>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between border-b pb-2 border-slate-700/50"><span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Internal Name</span> <span>{selectedTenant.name}</span></div>
                      <div className="flex justify-between border-b pb-2 border-slate-700/50"><span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Company Name</span> <span>{selectedTenant.company_name || 'N/A'}</span></div>
                      <div className="flex justify-between border-b pb-2 border-slate-700/50"><span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Website</span> <span>{selectedTenant.website || 'N/A'}</span></div>
                      <div className="flex justify-between border-b pb-2 border-slate-700/50"><span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Contact Name</span> <span>{selectedTenant.contact_name || 'N/A'}</span></div>
                      <div className="flex justify-between border-b pb-2 border-slate-700/50"><span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Contact Phone</span> <span>{selectedTenant.contact_phone || 'N/A'}</span></div>
                      <div className="flex justify-between border-b pb-2 border-slate-700/50"><span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Location</span> <span>{selectedTenant.region || 'N/A'}, {selectedTenant.country || 'N/A'}</span></div>
                      <div className="flex justify-between">
                        <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Industry</span>
                        <span className={`font-bold ${selectedTenant.industry_profile_id ? 'text-indigo-500' : 'text-slate-400'}`}>
                          {getIndustryName(selectedTenant.industry_profile_id)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t pt-2 mt-2">
                        <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Login Background</span>
                        <span>
                          {selectedTenant.login_hero_image_url ? (
                            <img src={selectedTenant.login_hero_image_url} alt="Login bg" className="w-20 h-12 rounded object-cover inline-block" />
                          ) : (
                            <span className="text-slate-400 text-xs">Default gradient</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="space-y-6 animate-fade-in">
                  {!activeAction ? (
                    <div className="grid grid-cols-2 gap-4 animate-fade-in">
                      <button onClick={() => handleActionClick('users')} className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium transition-all ${isDark ? 'bg-slate-950 border-slate-800 hover:border-indigo-500' : 'bg-white border-slate-200 hover:border-indigo-500'}`}><Users size={18} className="text-blue-500" /> Manage Users</button>
                      <button onClick={() => handleActionClick('logs')} className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium transition-all ${isDark ? 'bg-slate-950 border-slate-800 hover:border-indigo-500' : 'bg-white border-slate-200 hover:border-indigo-500'}`}><Shield size={18} className="text-emerald-500" /> Security Logs</button>
                      <button onClick={() => handleActionClick('edit')} className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium transition-all ${isDark ? 'bg-slate-950 border-slate-800 hover:border-indigo-500' : 'bg-white border-slate-200 hover:border-indigo-500'}`}><Edit size={18} className="text-orange-500" /> Edit Settings</button>
                      <button onClick={() => handleActionClick('health')} className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium transition-all ${isDark ? 'bg-slate-950 border-slate-800 hover:border-indigo-500' : 'bg-white border-slate-200 hover:border-indigo-500'}`}><Activity size={18} className="text-purple-500" /> API Health</button>
                      <button onClick={() => setShowSidebarCustomizer(true)} className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium transition-all ${isDark ? 'bg-slate-950 border-slate-800 hover:border-indigo-500' : 'bg-white border-slate-200 hover:border-indigo-500'}`}>
                        <LayoutGrid size={18} className="text-indigo-500" /> Customize Sidebar
                      </button>
                    </div>
                  ) : (
                    <div className={`p-6 rounded-xl border animate-fade-in ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>

                      {/* BREADCRUMB BACK BUTTON */}
                      <div className="flex justify-between items-center mb-6">
                        <button onClick={() => setActiveAction(null)} className={`flex items-center gap-2 text-sm font-medium transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                          <ArrowLeft size={16} /> Back to Settings
                        </button>
                      </div>

                      <h3 className="font-bold capitalize flex items-center gap-2 mb-4">
                        {activeAction === 'logs' && <><Shield size={18} className="text-emerald-500" /> Security Logs</>}
                        {activeAction === 'users' && <><Users size={18} className="text-blue-500" /> Manage Users</>}
                        {activeAction === 'edit' && <><Edit size={18} className="text-orange-500" /> Edit Settings</>}
                        {activeAction === 'health' && <><Activity size={18} className="text-purple-500" /> API Health</>}
                      </h3>

                      {actionMessage && <div className="mb-4 text-sm text-emerald-500 font-medium">{actionMessage}</div>}
                      {loadingAction && <div className="text-sm text-slate-500">Loading...</div>}

                      {!loadingAction && activeAction === 'logs' && (
                        <div>
                          <div className="flex justify-end mb-3">
                            <button onClick={handleExportLogs} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded text-xs font-bold transition-colors">
                              <Download size={14} /> Export Detailed Logs
                            </button>
                          </div>

                          {/* Fixed height h-96 (384px) to prevent it from growing indefinitely */}
                          <div className={`space-y-2 h-96 overflow-y-auto pr-2`}>
                            {logs.length === 0 ? <p className="text-sm text-slate-500">No logs found.</p> : logs.map((log, i) => {
                              const isSuccess = log.action.toLowerCase().includes('success') || log.action.toLowerCase().includes('login');
                              const isFailed = log.action.toLowerCase().includes('fail') || log.action.toLowerCase().includes('error') || log.action.toLowerCase().includes('logout');

                              return (
                                <div key={i} className={`p-3 rounded border text-sm flex items-start gap-3 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                                  {/* Icon Colors */}
                                  {isSuccess ? (
                                    <CheckCircle size={16} className="text-emerald-500 mt-0.5" />
                                  ) : isFailed ? (
                                    <PowerOff size={16} className="text-red-500 mt-0.5" />
                                  ) : (
                                    <Info size={16} className="text-blue-500 mt-0.5" />
                                  )}

                                  <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                      {/* Action Title Colors */}
                                      <p className={`font-medium ${isSuccess ? 'text-emerald-500' : isFailed ? 'text-red-500' : (isDark ? 'text-white' : 'text-slate-900')}`}>
                                        {log.action.replace(/_/g, ' ').toUpperCase()}
                                      </p>

                                      <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                        {new Date(log.timestamp).toLocaleString('en-US', {
                                          month: 'short', day: 'numeric', year: 'numeric',
                                          hour: '2-digit', minute: '2-digit'
                                        })}
                                      </span>
                                    </div>

                                    <p className={`text-xs mt-1 flex items-center gap-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                                      <Mail size={12} /> {log.user_email} ({log.user_role})
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {!loadingAction && activeAction === 'users' && (
                        <div className="space-y-3">
                          <table className="w-full text-left text-sm">
                            <thead className={`text-xs uppercase border-b ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                              <tr><th className="pb-2">Admin</th><th className="pb-2">MFA</th><th className="pb-2 text-right">Status</th></tr>
                            </thead>
                            <tbody>
                              {admins.map(u => (
                                <tr key={u.id} className={`border-b last:border-0 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                                  <td className="py-3">
                                    <p className="font-bold">{u.full_name}</p>
                                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{u.email}</p>
                                  </td>
                                  <td className="py-3">
                                    {u.mfa_enabled ? <span className="flex items-center gap-1 text-xs text-emerald-500"><CheckCircle size={12} /> Enabled</span> : <span className="text-xs text-slate-500">Disabled</span>}
                                  </td>
                                  <td className="py-3 text-right">
                                    <button onClick={() => handleToggleAdmin(u.id)} className={`p-1.5 rounded border text-xs flex items-center gap-1 ml-auto ${u.is_active ? 'text-orange-500 border-orange-500/30' : 'text-emerald-500 border-emerald-500/30'}`}>
                                      {u.is_active ? <><PowerOff size={12} /> Suspend</> : <><Power size={12} /> Activate</>}
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {!loadingAction && activeAction === 'edit' && (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium mb-1">Internal Name</label>
                              <input type="text" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">Company Name</label>
                              <input type="text" value={editForm.company_name} onChange={(e) => setEditForm({ ...editForm, company_name: e.target.value })} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">Website</label>
                              <input type="text" value={editForm.website} onChange={(e) => setEditForm({ ...editForm, website: e.target.value })} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">Contact Name</label>
                              <input type="text" value={editForm.contact_name} onChange={(e) => setEditForm({ ...editForm, contact_name: e.target.value })} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">Contact Phone</label>
                              <input type="text" value={editForm.contact_phone} onChange={(e) => setEditForm({ ...editForm, contact_phone: e.target.value })} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
                            </div>

                            <div>
                              <label className="block text-sm font-medium mb-1">Industry Profile</label>
                              <select
                                value={editForm.industry_profile_id}
                                onChange={(e) => setEditForm({ ...editForm, industry_profile_id: e.target.value })}
                                className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                              >
                                <option value="">-- Not assigned --</option>
                                {industries.map(ind => (
                                  <option key={ind.id} value={ind.id}>{ind.name}</option>
                                ))}
                              </select>
                              <p className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                Changing the industry will NOT auto-apply new colors to this tenant's existing branding.
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-sm font-medium mb-1">Country</label>
                                <input type="text" value={editForm.country} onChange={(e) => setEditForm({ ...editForm, country: e.target.value })} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
                              </div>
                              <div>
                                <label className="block text-sm font-medium mb-1">Region/State</label>
                                <input type="text" value={editForm.region} onChange={(e) => setEditForm({ ...editForm, region: e.target.value })} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
                              </div>
                            </div>

                            <div className="col-span-2">
                              <label className="block text-sm font-medium mb-1">Login Page Background Image</label>
                              <div className="flex items-center gap-3">
                                {editForm.login_hero_image_url ? (
                                  <img src={editForm.login_hero_image_url} alt="Login background" className="w-20 h-20 rounded-lg object-cover border border-slate-300" />
                                ) : (
                                  <div className={`w-20 h-20 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-900 border border-slate-700' : 'bg-slate-100 border border-slate-300'}`}>
                                    <span className="text-xs text-slate-400">None</span>
                                  </div>
                                )}
                                <label className={`cursor-pointer px-3 py-2 rounded-lg text-xs font-medium border flex items-center gap-2 ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
                                  Upload Image
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files[0];
                                      if (!file) return;
                                      if (file.size > 1024 * 1024) {
                                        alert('Image must be smaller than 1MB');
                                        return;
                                      }
                                      const reader = new FileReader();
                                      reader.onloadend = () => setEditForm({ ...editForm, login_hero_image_url: reader.result });
                                      reader.readAsDataURL(file);
                                    }}
                                  />
                                </label>
                                {editForm.login_hero_image_url && (
                                  <button
                                    type="button"
                                    onClick={() => setEditForm({ ...editForm, login_hero_image_url: '' })}
                                    className="text-xs text-red-500 hover:text-red-400"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                              <p className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                Displayed on the left panel of the tenant's login page. Recommended: 1200×1600, under 1MB.
                              </p>
                            </div>

                            <div className="col-span-2 mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                              <label className="block text-sm font-medium mb-1">Login Page Text Content</label>
                              <p className={`text-xs mb-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                Customize what appears over the login image. Leave blank to use the default NOC Platform copy.
                              </p>
                              <div className="space-y-3">
                                <input
                                  type="text"
                                  placeholder="Heading (default: Welcome back.)"
                                  value={editForm.login_heading}
                                  onChange={(e) => setEditForm({ ...editForm, login_heading: e.target.value })}
                                  className={`w-full border rounded-lg p-2 text-sm ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                                />
                                <textarea
                                  rows="2"
                                  placeholder="Subheading (default: Sign in to manage alerts...)"
                                  value={editForm.login_subheading}
                                  onChange={(e) => setEditForm({ ...editForm, login_subheading: e.target.value })}
                                  className={`w-full border rounded-lg p-2 text-sm ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                                />
                                <div>
                                  <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Feature Bullets (up to 3)</label>
                                  {[0, 1, 2].map((i) => (
                                    <div key={i} className="grid grid-cols-2 gap-2 mb-2">
                                      <input
                                        type="text"
                                        placeholder={`Feature ${i + 1} title`}
                                        value={editForm.login_features?.[i]?.title || ''}
                                        onChange={(e) => {
                                          const updated = [...(editForm.login_features || [])];
                                          updated[i] = { ...updated[i], title: e.target.value };
                                          setEditForm({ ...editForm, login_features: updated });
                                        }}
                                        className={`border rounded-lg p-2 text-xs ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                                      />
                                      <input
                                        type="text"
                                        placeholder="Short description"
                                        value={editForm.login_features?.[i]?.description || ''}
                                        onChange={(e) => {
                                          const updated = [...(editForm.login_features || [])];
                                          updated[i] = { ...updated[i], description: e.target.value };
                                          setEditForm({ ...editForm, login_features: updated });
                                        }}
                                        className={`border rounded-lg p-2 text-xs ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                                      />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>

                          </div>
                          <button onClick={handleSaveSettings} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors mt-2">
                            <Save size={16} /> Save Changes
                          </button>
                        </div>
                      )}

                      {!loadingAction && activeAction === 'health' && (
                        <div className="space-y-4">
                          <div className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                            <div className="flex items-center gap-3">
                              <Server size={24} className="text-emerald-500" />
                              <div>
                                <p className="font-bold">Zabbix Webhook</p>
                                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Last ping: 2 mins ago</p>
                              </div>
                            </div>
                            <span className="px-2 py-1 rounded text-xs font-bold bg-emerald-500/10 text-emerald-500">OPERATIONAL</span>
                          </div>
                          <div className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                            <div className="flex items-center gap-3">
                              <Server size={24} className="text-emerald-500" />
                              <div>
                                <p className="font-bold">Database Connection</p>
                                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Latency: 14ms</p>
                              </div>
                            </div>
                            <span className="px-2 py-1 rounded text-xs font-bold bg-emerald-500/10 text-emerald-500">HEALTHY</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'billing' && (
                <div className="animate-fade-in space-y-4">
                  {invoices.length === 0 ? (
                    <div className={`rounded-xl border p-12 text-center ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
                      <h3 className="text-lg font-bold mb-2">No Invoices Found</h3>
                      <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        This tenant has not been billed yet. Click "Generate Invoices" on the main billing page to create one.
                      </p>
                    </div>
                  ) : (
                    <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
                      <table className="w-full text-left text-sm">
                        <thead className={`uppercase text-xs border-b ${isDark ? 'bg-slate-900 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                          <tr>
                            <th className="px-6 py-4 font-semibold">Invoice ID</th>
                            <th className="px-6 py-4 font-semibold">Amount</th>
                            <th className="px-6 py-4 font-semibold">Date Issued</th>
                            <th className="px-6 py-4 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
                          {invoices.map((inv) => (
                            <tr key={inv.id} className={`${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
                              <td className="px-6 py-4 font-mono text-xs">{inv.invoice_number}</td>
                              <td className="px-6 py-4 font-bold">${inv.amount.toFixed(2)}</td>
                              <td className="px-6 py-4 text-xs">
                                {new Date(inv.date).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-2 py-1 rounded text-xs font-bold ${inv.status === 'paid' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-orange-500/10 text-orange-500'}`}>
                                  {inv.status.toUpperCase()}
                                </span>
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
                <div className="space-y-6 animate-fade-in">
                  <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="font-bold">Platform Utilization (Last 6 Months)</h3>
                      <div className="flex gap-4 text-xs">
                        <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-indigo-500"></div> Tickets</div>
                        <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-emerald-500"></div> New Users</div>
                      </div>
                    </div>
                    <div className="h-64">
                      {utilizationData.length === 0 ? (
                        <div className="flex items-center justify-center h-full text-slate-500 text-sm">No utilization data available.</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={utilizationData}>
                            <defs>
                              <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#334155" : "#e2e8f0"} />
                            <XAxis dataKey="month" stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} />
                            <YAxis stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} />
                            <Tooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', color: isDark ? '#fff' : '#000' }} />
                            <Area type="monotone" dataKey="tickets" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorTickets)" />
                            <Area type="monotone" dataKey="users" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorUsers)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>

                  <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <h3 className="font-bold mb-6">Resource Consumption (Live)</h3>
                    <div className="space-y-5">
                      {[
                        { label: 'Database Storage', percent: resourceData.storage, color: 'bg-orange-500' },
                        { label: 'Bandwidth Usage', percent: resourceData.bandwidth, color: 'bg-indigo-600' },
                        { label: 'Compute Power', percent: resourceData.compute, color: 'bg-purple-600' },
                      ].map(stat => (
                        <div key={stat.label}>
                          <div className="flex justify-between text-sm mb-1 font-medium">
                            <span>{stat.label}</span>
                            <span>{stat.percent}%</span>
                          </div>
                          <div className={`w-full h-2.5 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                            <div className={`h-2.5 rounded-full ${stat.color}`} style={{ width: `${stat.percent}%` }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── FIX 1: Customize Sidebar Drawer ─── */}
      {showSidebarCustomizer && selectedTenant && (
        <TenantSidebarCustomizer
          tenant={selectedTenant}
          onClose={() => setShowSidebarCustomizer(false)}
        />
      )}
    </div>
  );
}
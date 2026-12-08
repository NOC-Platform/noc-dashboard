import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { 
  LayoutDashboard, Building2, CreditCard, FileText, 
  LifeBuoy, Settings, Key, Sun, Moon, LogOut, Plus, X 
} from 'lucide-react';
import { useSuperAdminTheme } from './SuperAdminThemeContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

export default function SuperAdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useSuperAdminTheme();
  
  const [showOnboard, setShowOnboard] = useState(false);
  const [form, setForm] = useState({
    name: '', company_name: '', website: '', contact_name: '', contact_phone: '',
    admin_email: '', admin_password: '', admin_full_name: '',
    subscription_tier: 'starter', max_users: 5
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem('super_admin_token');
  const isDark = theme === 'dark';

  const handleLogout = () => {
    localStorage.removeItem('super_admin_token');
    navigate('/super-admin/login');
  };

  const handleOnboard = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await axios.post(`${API_URL}/super-admin/tenants`, form, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessage({ type: 'success', text: `Tenant created! Zabbix API Key: ${res.data.zabbix_api_key}` });
      setTimeout(() => { setShowOnboard(false); setMessage({ type: '', text: '' }); window.location.reload(); }, 5000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to create tenant' });
    } finally {
      setLoading(false);
    }
  };

  const navItems = [
    { name: 'Dashboard', path: '/super-admin/dashboard', icon: <LayoutDashboard size={20} /> },
    { name: 'Tenants', path: '/super-admin/tenants', icon: <Building2 size={20} /> },
    { name: 'Billing & Invoices', path: '/super-admin/billing', icon: <CreditCard size={20} /> },
    { name: 'Global Logs', path: '/super-admin/logs', icon: <FileText size={20} /> },
    { name: 'Support Tickets', path: '/super-admin/support', icon: <LifeBuoy size={20} /> },
    { name: 'API Keys', path: '/super-admin/keys', icon: <Key size={20} /> },
    { name: 'Platform Settings', path: '/super-admin/settings', icon: <Settings size={20} /> },
  ];

  return (
    <div className={`h-screen flex overflow-hidden font-sans transition-colors duration-300 ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
      <aside className={`w-64 border-r flex flex-col transition-colors duration-300 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`p-6 border-b flex items-center gap-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="font-bold text-white text-lg">SA</span>
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Super Admin</h1>
            <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>SaaS Control Panel</p>
          </div>
        </div>

        <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.name}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${
                location.pathname === item.path
                  ? 'bg-indigo-600 text-white shadow-md'
                  : isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.icon}
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className={`p-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <button
            onClick={toggleTheme}
            className={`w-full flex items-center gap-2 px-4 py-2 mb-3 rounded-lg transition-colors text-sm font-medium ${
              isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
            <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          <div className={`mb-4 px-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <p className="text-sm font-bold">Platform Owner</p>
            <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>owner@nocplatform.com</p>
          </div>
          
          <button
            onClick={handleLogout}
            className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg transition-colors font-medium text-sm ${
              isDark ? 'bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white' : 'bg-slate-100 hover:bg-red-500 text-slate-600 hover:text-white'
            }`}
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <main className={`flex-1 overflow-y-auto transition-colors duration-300 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
        <div className={`sticky top-0 z-10 flex justify-end p-6 border-b ${isDark ? 'bg-slate-900/80 border-slate-800 backdrop-blur-md' : 'bg-slate-50/80 border-slate-200 backdrop-blur-md'}`}>
           <button 
             onClick={() => setShowOnboard(true)}
             className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all"
           >
             <Plus size={18} /> Onboard New Tenant
           </button>
        </div>

        <div className="p-8">
          {children}
        </div>
      </main>

      {/* ONBOARD MODAL */}
      {showOnboard && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-xl border shadow-2xl overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <div className={`flex justify-between items-center p-5 border-b ${isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'}`}>
              <h2 className="text-lg font-bold">Onboard New Enterprise Tenant</h2>
              <button onClick={() => setShowOnboard(false)} className={isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}><X size={20} /></button>
            </div>
            <form onSubmit={handleOnboard} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              
              {message.text && (
                <div className={`p-3 rounded-lg text-sm border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
                  {message.text}
                </div>
              )}

              {/* Company Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Internal Name</label>
                  <input type="text" required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none focus:border-indigo-500 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. ecoband-gh" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Company Name</label>
                  <input type="text" required value={form.company_name} onChange={(e) => setForm({...form, company_name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none focus:border-indigo-500 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. Ecoband Networks" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Website</label>
                  <input type="url" value={form.website} onChange={(e) => setForm({...form, website: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="https://ecoband.net" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Subscription Tier</label>
                  <select value={form.subscription_tier} onChange={(e) => setForm({...form, subscription_tier: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
                    <option value="starter">Starter</option>
                    <option value="growth">Growth</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>
              </div>

              {/* Contact Info */}
              <div className={`p-4 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className="text-sm font-bold mb-3 text-indigo-500">Primary Representative</h3>
                <div className="grid grid-cols-2 gap-4">
                  <input type="text" value={form.contact_name} onChange={(e) => setForm({...form, contact_name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Contact Name" />
                  <input type="text" value={form.contact_phone} onChange={(e) => setForm({...form, contact_phone: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Contact Phone" />
                </div>
              </div>

              {/* Admin User */}
              <div className={`p-4 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className="text-sm font-bold mb-3 text-indigo-500">First Admin User</h3>
                <div className="grid grid-cols-2 gap-4">
                  <input type="text" required value={form.admin_full_name} onChange={(e) => setForm({...form, admin_full_name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Full Name" />
                  <input type="email" required value={form.admin_email} onChange={(e) => setForm({...form, admin_email: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Admin Email" />
                  <input type="password" required value={form.admin_password} onChange={(e) => setForm({...form, admin_password: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Temporary Password" />
                  <input type="number" required value={form.max_users} onChange={(e) => setForm({...form, max_users: parseInt(e.target.value)})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Max Users" />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowOnboard(false)} className={`px-4 py-2 rounded-lg font-medium ${isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}>Cancel</button>
                <button type="submit" disabled={loading} className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold disabled:opacity-50">
                  {loading ? 'Creating...' : 'Onboard Tenant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
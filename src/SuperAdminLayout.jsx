import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Building2, LogOut, BarChart3, CreditCard, ShieldAlert, Sun, Moon, Plus, X } from 'lucide-react';
import { useSuperAdminTheme } from './SuperAdminThemeContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

export default function SuperAdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useSuperAdminTheme();
  
  const [showOnboard, setShowOnboard] = useState(false);
  const [form, setForm] = useState({
    name: '', company_name: '', admin_email: '', admin_password: '', admin_full_name: '',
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
    { name: 'Tenants', path: '/super-admin/dashboard', icon: <Building2 size={20} /> },
    { name: 'Global Analytics', path: '/super-admin/analytics', icon: <BarChart3 size={20} /> },
    { name: 'Billing', path: '/super-admin/billing', icon: <CreditCard size={20} /> },
    { name: 'System Health', path: '/super-admin/health', icon: <ShieldAlert size={20} /> },
  ];

  return (
    <div className={`h-screen flex overflow-hidden font-sans transition-colors duration-300 ${isDark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <aside className={`w-64 border-r flex flex-col transition-colors duration-300 ${isDark ? 'bg-gray-950 border-gray-800' : 'bg-white border-gray-200'}`}>
        <div className={`p-6 border-b flex items-center gap-3 ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
          <div className="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
            <span className="font-bold text-white text-lg">SA</span>
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Super Admin</h1>
            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>SaaS Control Panel</p>
          </div>
        </div>

        <nav className="p-4 space-y-2 flex-1">
          {navItems.map((item) => (
            <button
              key={item.name}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors font-medium text-sm ${
                location.pathname === item.path
                  ? 'bg-purple-600 text-white shadow-md'
                  : isDark ? 'text-gray-400 hover:bg-gray-800 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              {item.icon}
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className={`p-4 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
          <button
            onClick={toggleTheme}
            className={`w-full flex items-center gap-2 px-4 py-2 mb-3 rounded-lg transition-colors text-sm font-medium ${
              isDark ? 'text-gray-400 hover:bg-gray-800 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
            <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          <div className={`mb-4 px-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            <p className="text-sm font-bold">Platform Owner</p>
            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>owner@nocplatform.com</p>
          </div>
          
          <button
            onClick={handleLogout}
            className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg transition-colors font-medium text-sm ${
              isDark ? 'bg-gray-800 hover:bg-red-600 text-gray-300 hover:text-white' : 'bg-gray-100 hover:bg-red-500 text-gray-600 hover:text-white'
            }`}
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <main className={`flex-1 overflow-y-auto transition-colors duration-300 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        {/* Global Header for Onboard Button */}
        <div className={`sticky top-0 z-10 flex justify-end p-6 border-b ${isDark ? 'bg-gray-900/80 border-gray-800 backdrop-blur-md' : 'bg-gray-50/80 border-gray-200 backdrop-blur-md'}`}>
           <button 
             onClick={() => setShowOnboard(true)}
             className="bg-purple-600 hover:bg-purple-500 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 shadow-lg shadow-purple-500/20 transition-all"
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
          <div className={`w-full max-w-lg rounded-xl border shadow-2xl overflow-hidden ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
            <div className={`flex justify-between items-center p-5 border-b ${isDark ? 'border-gray-800 bg-gray-950' : 'border-gray-200 bg-gray-50'}`}>
              <h2 className="text-lg font-bold">Onboard New Tenant</h2>
              <button onClick={() => setShowOnboard(false)} className={isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}><X size={20} /></button>
            </div>
            <form onSubmit={handleOnboard} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              
              {message.text && (
                <div className={`p-3 rounded-lg text-sm border ${message.type === 'success' ? 'bg-green-500/10 border-green-500/50 text-green-400' : 'bg-red-500/10 border-red-500/50 text-red-400'}`}>
                  {message.text}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Internal Name</label>
                  <input type="text" required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none focus:border-purple-500 ${isDark ? 'bg-gray-950 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} placeholder="e.g. ecoband-gh" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Company Name</label>
                  <input type="text" required value={form.company_name} onChange={(e) => setForm({...form, company_name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none focus:border-purple-500 ${isDark ? 'bg-gray-950 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} placeholder="e.g. Ecoband Networks" />
                </div>
              </div>

              <div className={`p-4 rounded-lg border ${isDark ? 'bg-gray-950 border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
                <h3 className="text-sm font-bold mb-3 text-purple-500">First Admin User</h3>
                <div className="space-y-3">
                  <input type="text" required value={form.admin_full_name} onChange={(e) => setForm({...form, admin_full_name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} placeholder="Full Name" />
                  <input type="email" required value={form.admin_email} onChange={(e) => setForm({...form, admin_email: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} placeholder="Admin Email" />
                  <input type="password" required value={form.admin_password} onChange={(e) => setForm({...form, admin_password: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} placeholder="Temporary Password" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Subscription Tier</label>
                  <select value={form.subscription_tier} onChange={(e) => setForm({...form, subscription_tier: e.target.value})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-gray-950 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}>
                    <option value="starter">Starter</option>
                    <option value="growth">Growth</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Max Users</label>
                  <input type="number" required value={form.max_users} onChange={(e) => setForm({...form, max_users: parseInt(e.target.value)})} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-gray-950 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowOnboard(false)} className={`px-4 py-2 rounded-lg font-medium ${isDark ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'}`}>Cancel</button>
                <button type="submit" disabled={loading} className="px-6 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold disabled:opacity-50">
                  {loading ? 'Creating...' : 'Create Tenant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
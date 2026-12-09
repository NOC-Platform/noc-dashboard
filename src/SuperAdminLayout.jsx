import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { 
  LayoutDashboard, Building2, CreditCard, FileText, 
  LifeBuoy, Settings, Key, Sun, Moon, LogOut, Plus, X, User, ChevronDown, ShieldAlert
} from 'lucide-react';
import { useSuperAdminTheme } from './SuperAdminThemeContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

export default function SuperAdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useSuperAdminTheme();
  
  const [showOnboard, setShowOnboard] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  
  // State for admin profile (fetched from API)
  const [profile, setProfile] = useState({ 
    full_name: 'Platform Owner', 
    email: 'owner@nocplatform.com', 
    avatar_url: null 
  });
  
  const [showTenantMenu, setShowTenantMenu] = useState(() => {
    return location.pathname.startsWith('/super-admin/tenants') || 
           location.pathname.startsWith('/super-admin/billing') || 
           location.pathname.startsWith('/super-admin/utilization');
  });

  const [showLogsMenu, setShowLogsMenu] = useState(() => {
    return location.pathname.startsWith('/super-admin/logs');
  });

  const [showSettingsMenu, setShowSettingsMenu] = useState(() => {
    return location.pathname.startsWith('/super-admin/settings');
  });
  
  const [form, setForm] = useState({
    name: '', company_name: '', website: '', contact_name: '', contact_phone: '',
    country: '', region: '',
    admin_email: '', admin_password: '', admin_full_name: '',
    subscription_tier: 'starter', max_users: 5
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem('super_admin_token');
  const isDark = theme === 'dark';

  // Fetch profile data so avatar shows in top right
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get(`${API_URL}/super-admin/profile`, { 
          headers: { Authorization: `Bearer ${token}` } 
        });
        setProfile({ 
          full_name: res.data.full_name || 'Platform Owner', 
          email: res.data.email || 'owner@nocplatform.com',
          avatar_url: res.data.avatar_url 
        });
      } catch (err) {
        console.error('Failed to load profile:', err);
      }
    };
    if (token) fetchProfile();
  }, [token, location.pathname]); // refetch on page change so avatar updates after upload

  const handleLogout = async () => {
    try {
      await axios.post(`${API_URL}/super-admin/logout`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.error("Failed to record logout event:", err);
    } finally {
      localStorage.removeItem('super_admin_token');
      navigate('/super-admin/login');
    }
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
    { 
      name: 'Tenants', 
      icon: <Building2 size={20} />, 
      isDropdown: true,
      isOpen: showTenantMenu,
      toggle: () => setShowTenantMenu(!showTenantMenu),
      isActive: location.pathname.startsWith('/super-admin/tenants') || location.pathname.startsWith('/super-admin/billing') || location.pathname.startsWith('/super-admin/utilization'),
      subItems: [
        { name: 'All Tenants', path: '/super-admin/tenants' },
        { name: 'Tenant Billing', path: '/super-admin/billing' },
        { name: 'Tenant Utilization', path: '/super-admin/utilization' },
      ]
    },
    { 
      name: 'Global Logs', 
      icon: <FileText size={20} />, 
      isDropdown: true,
      isOpen: showLogsMenu,
      toggle: () => setShowLogsMenu(!showLogsMenu),
      isActive: location.pathname.startsWith('/super-admin/logs'),
      subItems: [
        { name: 'System Logs', path: '/super-admin/logs' },
        { name: 'Tenant Logs', path: '/super-admin/logs?tab=tenant' },
      ]
    },
    { name: 'Support Tickets', path: '/super-admin/support', icon: <LifeBuoy size={20} /> },
    { name: 'API Keys', path: '/super-admin/keys', icon: <Key size={20} /> },
    { 
      name: 'Platform Settings', 
      icon: <Settings size={20} />, 
      isDropdown: true,
      isOpen: showSettingsMenu,
      toggle: () => setShowSettingsMenu(!showSettingsMenu),
      isActive: location.pathname.startsWith('/super-admin/settings'),
      subItems: [
        { name: 'Admin Profile', path: '/super-admin/settings/profile' },
        { name: 'Global Config', path: '/super-admin/settings/config' },
        { name: 'Platform Defaults', path: '/super-admin/settings/defaults' },
      ]
    },
  ];

  return (
    <div className={`h-screen flex overflow-hidden font-sans transition-colors duration-300 ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      <aside className={`w-64 border-r flex flex-col transition-colors duration-300 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`p-6 border-b flex items-center gap-3 transition-colors duration-300 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="font-bold text-white text-lg">SA</span>
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Super Admin</h1>
            <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>SaaS Control Panel</p>
          </div>
        </div>

        <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
          {navItems.map((item) => {
            if (item.isDropdown) {
              return (
                <div key={item.name} className="pt-1">
                  <button
                    onClick={item.toggle}
                    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${
                      item.isActive
                        ? 'bg-indigo-600 text-white shadow-md'
                        : isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.name}</span>
                    </div>
                    <ChevronDown 
                      size={16} 
                      className={`transition-transform duration-200 ${item.isOpen ? 'rotate-180' : ''}`} 
                      onClick={(e) => {
                        e.stopPropagation(); 
                        item.toggle();
                      }}
                    />
                  </button>
                  
                  {item.isOpen && (
                    <div className={`mt-1 ml-4 pl-4 border-l-2 space-y-1 ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                      {item.subItems.map(sub => (
                        <button
                          key={sub.name}
                          onClick={() => { navigate(sub.path); }}
                          className={`w-full text-left px-4 py-2 rounded-lg text-sm transition-colors ${
                            location.pathname + location.search === sub.path || (!location.search && location.pathname === sub.path)
                              ? isDark ? 'text-indigo-400 font-bold bg-indigo-900/20' : 'text-indigo-600 font-bold bg-indigo-50'
                              : isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                          }`}
                        >
                          {sub.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <button
                key={item.name}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 font-medium text-sm ${
                  location.pathname === item.path
                    ? 'bg-indigo-600 text-white shadow-md'
                    : isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <main className={`flex-1 overflow-y-auto transition-colors duration-300 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
        
        <div className={`sticky top-0 z-30 flex justify-end items-center gap-4 px-8 py-4 border-b transition-colors duration-300 ${isDark ? 'bg-slate-900/80 border-slate-800 backdrop-blur-md' : 'bg-slate-50/80 border-slate-200 backdrop-blur-md'}`}>
           <button
             onClick={toggleTheme}
             className={`p-2.5 rounded-full transition-all duration-300 border shadow-sm ${
               isDark ? 'bg-slate-800 border-slate-700 text-yellow-400 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
             }`}
           >
             {isDark ? <Sun size={20} /> : <Moon size={20} />}
           </button>

           <button 
             onClick={() => setShowOnboard(true)}
             className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all duration-200"
           >
             <Plus size={18} /> Onboard New Tenant
           </button>

           <div className="relative">
             {/* UPDATED: Profile button now shows the actual avatar image */}
             <button
               onClick={() => setShowProfileMenu(!showProfileMenu)}
               className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-300 overflow-hidden ${
                 isDark ? 'bg-indigo-900 border-indigo-500 text-indigo-300 hover:border-indigo-400' : 'bg-indigo-100 border-indigo-300 text-indigo-700 hover:border-indigo-500'
               }`}
             >
               {profile.avatar_url ? (
                 <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
               ) : (
                 <span className="font-bold text-sm">{profile.full_name?.charAt(0) || 'SA'}</span>
               )}
             </button>

             {showProfileMenu && (
               <div className={`absolute right-0 mt-2 w-56 rounded-xl shadow-xl overflow-hidden border z-50 transition-colors duration-300 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                 <div className={`px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                   {/* UPDATED: Dynamic name and email */}
                   <p className="text-sm font-bold">{profile.full_name}</p>
                   <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{profile.email}</p>
                 </div>
                 <div className="p-2">
                   <button onClick={() => { navigate('/super-admin/settings/profile'); setShowProfileMenu(false); }} className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors ${isDark ? 'text-slate-300 hover:bg-slate-700 hover:text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
                     <User size={16} /> My Profile
                   </button>
                   <button onClick={() => { navigate('/super-admin/settings/config'); setShowProfileMenu(false); }} className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors ${isDark ? 'text-slate-300 hover:bg-slate-700 hover:text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
                     <Settings size={16} /> Account Settings
                   </button>
                 </div>
                 <div className={`p-2 border-t ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                   <button onClick={handleLogout} className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors ${isDark ? 'text-red-400 hover:bg-red-500/10' : 'text-red-600 hover:bg-red-50'}`}>
                     <LogOut size={16} /> Logout
                   </button>
                 </div>
               </div>
             )}
           </div>
        </div>

        <div className="p-8">
          {children}
        </div>
      </main>

      {/* ONBOARD MODAL */}
      {showOnboard && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className={`w-full max-w-2xl rounded-xl border shadow-2xl overflow-hidden transition-colors duration-300 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Internal Name</label>
                  <input type="text" required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none focus:border-indigo-500 transition-colors ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. ecoband-gh" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Company Name</label>
                  <input type="text" required value={form.company_name} onChange={(e) => setForm({...form, company_name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none focus:border-indigo-500 transition-colors ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. Ecoband Networks" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Website</label>
                  <input type="url" value={form.website} onChange={(e) => setForm({...form, website: e.target.value})} className={`w-full border rounded-lg p-2 outline-none transition-colors ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="https://ecoband.net" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Subscription Tier</label>
                  <select value={form.subscription_tier} onChange={(e) => setForm({...form, subscription_tier: e.target.value})} className={`w-full border rounded-lg p-2 outline-none transition-colors ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
                    <option value="starter">Starter</option>
                    <option value="growth">Growth</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Country</label>
                  <input type="text" value={form.country} onChange={(e) => setForm({...form, country: e.target.value})} className={`w-full border rounded-lg p-2 outline-none transition-colors ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. Ghana" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Region / State</label>
                  <input type="text" value={form.region} onChange={(e) => setForm({...form, region: e.target.value})} className={`w-full border rounded-lg p-2 outline-none transition-colors ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. Greater Accra" />
                </div>
              </div>

              <div className={`p-4 rounded-lg border transition-colors ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className="text-sm font-bold mb-3 text-indigo-500">Primary Representative</h3>
                <div className="grid grid-cols-2 gap-4">
                  <input type="text" value={form.contact_name} onChange={(e) => setForm({...form, contact_name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Contact Name" />
                  <input type="text" value={form.contact_phone} onChange={(e) => setForm({...form, contact_phone: e.target.value})} className={`w-full border rounded-lg p-2 outline-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Contact Phone" />
                </div>
              </div>

              <div className={`p-4 rounded-lg border transition-colors ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className="text-sm font-bold mb-3 text-indigo-500">First Admin User</h3>
                <div className="grid grid-cols-2 gap-4">
                  <input type="text" required value={form.admin_full_name} onChange={(e) => setForm({...form, admin_full_name: e.target.value})} className={`w-full border rounded-lg p-2 outline-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Full Name" />
                  <input type="email" required value={form.admin_email} onChange={(e) => setForm({...form, admin_email: e.target.value})} className={`w-full border rounded-lg p-2 outline-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Admin Email" />
                  <input type="password" required value={form.admin_password} onChange={(e) => setForm({...form, admin_password: e.target.value})} className={`w-full border rounded-lg p-2 outline-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Temporary Password" />
                  <input type="number" required value={form.max_users} onChange={(e) => setForm({...form, max_users: parseInt(e.target.value)})} className={`w-full border rounded-lg p-2 outline-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Max Users" />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowOnboard(false)} className={`px-4 py-2 rounded-lg font-medium transition-colors ${isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}>Cancel</button>
                <button type="submit" disabled={loading} className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold disabled:opacity-50 transition-colors">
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
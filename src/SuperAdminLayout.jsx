import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  LayoutDashboard, Building2, CreditCard, FileText,
  LifeBuoy, Settings, Key, Sun, Moon, LogOut, Plus, X, User, ChevronDown, ShieldAlert, Upload,
  Eye, EyeOff, RefreshCw, Briefcase, Wifi, Radio, ShieldCheck, Server, Network, Zap, Flame,
  Camera, Building, Sun as SunIcon, BatteryCharging, HeartPulse, Landmark, Cpu, Truck, TrainFront,
  GraduationCap, Store, Factory, RadioTower, Search, Menu, Mail
} from 'lucide-react';
import { useSuperAdminTheme } from './SuperAdminThemeContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const ICON_MAP = {
  Wifi, Radio, ShieldCheck, Server, Network, Zap, Flame, Camera, Building,
  Sun: SunIcon, BatteryCharging, HeartPulse, Landmark, Cpu, Truck, TrainFront,
  GraduationCap, Store, Factory, RadioTower, Briefcase,
};

export default function SuperAdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useSuperAdminTheme();

  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);

  const [showOnboard, setShowOnboard] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [profile, setProfile] = useState({ full_name: 'Platform Owner', email: 'owner@nocplatform.com', avatar_url: null });

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchRef = useRef(null);

  const [showLogoutWarning, setShowLogoutWarning] = useState(false);
  const [countdown, setCountdown] = useState(15);
  const idleTimeoutRef = useRef(null);
  const countdownIntervalRef = useRef(null);

  const [showTenantMenu, setShowTenantMenu] = useState(location.pathname.startsWith('/super-admin/tenants') || location.pathname.startsWith('/super-admin/billing') || location.pathname.startsWith('/super-admin/utilization'));
  const [showLogsMenu, setShowLogsMenu] = useState(location.pathname.startsWith('/super-admin/logs'));
  const [showSettingsMenu, setShowSettingsMenu] = useState(location.pathname.startsWith('/super-admin/settings'));
  const [showIndustryMenu, setShowIndustryMenu] = useState(location.pathname.startsWith('/super-admin/industries') || location.pathname.startsWith('/super-admin/custom-industries'));
  const [showEmailMenu, setShowEmailMenu] = useState(location.pathname.startsWith('/super-admin/email'));

  const [showPassword, setShowPassword] = useState(false);
  const [industries, setIndustries] = useState([]);

  const [form, setForm] = useState({
    name: '', company_name: '', website: '', contact_name: '', contact_phone: '',
    country: '', region: '', admin_email: '', admin_password: '', admin_full_name: '',
    subscription_tier: 'starter', max_users: 5,
    logo_url: '',
    industry_profile_id: '',
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem('super_admin_token');
  const isDark = theme === 'dark';

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await axios.get(`${API_URL}/super-admin/profile`, { headers: { Authorization: `Bearer ${token}` } });
      setProfile({ full_name: res.data.full_name || 'Platform Owner', email: res.data.email || 'owner@nocplatform.com', avatar_url: res.data.avatar_url });
      if (res.data.session_timeout) localStorage.setItem('super_admin_timeout', String(res.data.session_timeout));
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    if (token) fetchProfile();
    window.addEventListener('profile-updated', fetchProfile);
    return () => window.removeEventListener('profile-updated', fetchProfile);
  }, [token]);

  useEffect(() => {
    if (!showOnboard) return;
    (async () => {
      try {
        const defRes = await axios.get(`${API_URL}/super-admin/defaults`, { headers: { Authorization: `Bearer ${token}` } });
        setForm(prev => ({
          ...prev,
          subscription_tier: defRes.data.default_tier || prev.subscription_tier,
          max_users: defRes.data.default_max_users || prev.max_users,
          country: defRes.data.default_country || prev.country,
          region: defRes.data.default_region || prev.region,
        }));

        const indRes = await axios.get(`${API_URL}/super-admin/industries`, { headers: { Authorization: `Bearer ${token}` } });
        setIndustries(indRes.data);
      } catch (err) {
        console.warn('Failed to load defaults/industries:', err.message);
      }
    })();
  }, [showOnboard, token]);

  const handleLogout = async () => {
    try {
      await axios.post(`${API_URL}/super-admin/logout`, {}, { headers: { Authorization: `Bearer ${token}` } });
    } catch (err) { console.error(err); }
    finally {
      localStorage.removeItem('super_admin_token');
      navigate('/super-admin/login');
    }
  };

  const resetIdleTimer = () => {
    if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    setShowLogoutWarning(false);

    const minutes = parseInt(localStorage.getItem('super_admin_timeout') || '60');
    const ms = minutes * 60 * 1000;

    idleTimeoutRef.current = setTimeout(() => {
      setShowLogoutWarning(true);
      setCountdown(15);
      let secondsLeft = 15;
      countdownIntervalRef.current = setInterval(() => {
        secondsLeft -= 1;
        setCountdown(secondsLeft);
        if (secondsLeft <= 0) {
          clearInterval(countdownIntervalRef.current);
          handleLogout();
        }
      }, 1000);
    }, ms);
  };

  useEffect(() => {
    if (!token) return;
    resetIdleTimer();
    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(e => window.addEventListener(e, resetIdleTimer));
    return () => {
      events.forEach(e => window.removeEventListener(e, resetIdleTimer));
      if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [token]);

  const handleStayLoggedIn = () => {
    setShowLogoutWarning(false);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    resetIdleTimer();
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      setMessage({ type: 'error', text: 'Logo must be smaller than 500KB.' });
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setForm({ ...form, logo_url: reader.result });
    reader.readAsDataURL(file);
  };

  const handleGeneratePassword = () => {
    const length = 14;
    const upper = 'ABCDEFGHIJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnpqrstuvwxyz';
    const digits = '23456789';
    const symbols = '!@#$%^&*';
    const all = upper + lower + digits + symbols;

    let password = '';
    password += upper[Math.floor(Math.random() * upper.length)];
    password += lower[Math.floor(Math.random() * lower.length)];
    password += digits[Math.floor(Math.random() * digits.length)];
    password += symbols[Math.floor(Math.random() * symbols.length)];

    for (let i = password.length; i < length; i++) {
      password += all[Math.floor(Math.random() * all.length)];
    }

    password = password.split('').sort(() => Math.random() - 0.5).join('');

    setForm({ ...form, admin_password: password });
    setShowPassword(true);
  };

  const selectedIndustry = industries.find(i => i.id === form.industry_profile_id);

  const handleOnboard = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });
    try {
      const payload = {
        ...form,
        industry_profile_id: form.industry_profile_id || null,
      };
      const res = await axios.post(`${API_URL}/super-admin/tenants`, payload, { headers: { Authorization: `Bearer ${token}` } });
      setMessage({ type: 'success', text: `Tenant created! Key: ${res.data.zabbix_api_key}` });
      setTimeout(() => { setShowOnboard(false); setMessage({ type: '', text: '' }); window.location.reload(); }, 5000);
        } catch (err) {
      let errorMsg = 'Failed to create tenant.';
      const detail = err.response?.data?.detail;
      
      // Handle Pydantic validation errors (which are arrays of objects)
      if (Array.isArray(detail) && detail.length > 0) {
        errorMsg = detail[0].msg || JSON.stringify(detail[0]);
      } else if (typeof detail === 'string') {
        errorMsg = detail;
      }
      
      setMessage({ type: 'error', text: errorMsg });
    }
    finally { setLoading(false); }
  };

  const navItems = [
    { name: 'Dashboard', path: '/super-admin/dashboard', icon: <LayoutDashboard size={20} />, title: 'Dashboard', description: 'Overview of platform health, metrics, and recent activity.' },
    {
      name: 'Tenants',
      icon: <Building2 size={20} />,
      isDropdown: true,
      isOpen: showTenantMenu,
      toggle: () => setShowTenantMenu(!showTenantMenu),
      isActive: location.pathname.startsWith('/super-admin/tenants') || location.pathname.startsWith('/super-admin/billing') || location.pathname.startsWith('/super-admin/utilization'),
      subItems: [
        { name: 'All Tenants', path: '/super-admin/tenants', title: 'Tenant Directory', description: 'Manage all ISPs and their subscriptions.' },
        { name: 'Tenant Billing', path: '/super-admin/billing', title: 'Global Tenant Billing', description: 'Manage subscriptions, invoices, and billing history across all tenants.' },
        { name: 'Tenant Utilization', path: '/super-admin/utilization', title: 'Global Tenant Utilization', description: 'Monitor platform-wide resource consumption and tenant activity.' }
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
        { name: 'System Logs', path: '/super-admin/logs', title: 'System Logs', description: 'Monitor platform-wide events, security alerts, and Super Admin activity.' },
        { name: 'Tenant Logs', path: '/super-admin/logs?tab=tenant', title: 'Tenant Logs', description: 'Monitor platform-wide errors, security alerts, and issues for all tenants.' }
      ]
    },
    { name: 'Support Tickets', path: '/super-admin/support', icon: <LifeBuoy size={20} />, title: 'Support Tickets', description: 'Manage incoming requests and help tickets from tenants.' },
    { name: 'API Keys', path: '/super-admin/keys', icon: <Key size={20} />, title: 'API Keys', description: 'Manage Zabbix webhook API keys for all tenants.' },
    {
      name: 'Industry Profiles',
      icon: <Briefcase size={20} />,
      isDropdown: true,
      isOpen: showIndustryMenu,
      toggle: () => setShowIndustryMenu(!showIndustryMenu),
      isActive: location.pathname.startsWith('/super-admin/industries') || location.pathname.startsWith('/super-admin/custom-industries'),
      subItems: [
        { name: 'Global Industry Profile', path: '/super-admin/industries', title: 'Global Industry Profile', description: 'Set the baseline modules, colors, and terminology for an industry.' },
        { name: 'Custom Industry Profile', path: '/super-admin/custom-industries', title: 'Custom Industry Profile', description: 'Select an industry to view its assigned tenants, then customize their specific sidebars, submenus, and layouts.' }
      ]
    },
    {
      name: 'Email Services',
      icon: <Mail size={20} />,
      isDropdown: true,
      isOpen: showEmailMenu,
      toggle: () => setShowEmailMenu(!showEmailMenu),
      isActive: location.pathname.startsWith('/super-admin/email'),
      subItems: [
        { name: 'Global Email', path: '/super-admin/email/global', title: 'Global Email Broadcasts', description: 'Send newsletters and platform-wide announcements to every tenant admin.' },
        { name: 'Tenants Email', path: '/super-admin/email/tenants', title: 'Tenant Email Campaigns', description: 'Create custom, targeted emails for specific tenants or industries.' }
      ]
    },
    {
      name: 'Platform Settings',
      icon: <Settings size={20} />,
      isDropdown: true,
      isOpen: showSettingsMenu,
      toggle: () => setShowSettingsMenu(!showSettingsMenu),
      isActive: location.pathname.startsWith('/super-admin/settings'),
      subItems: [
        { name: 'Admin Profile & Security', path: '/super-admin/settings/profile', title: 'Admin Profile & Security', description: 'Manage your personal details and security.' },
        { name: 'Global Config & Settings', path: '/super-admin/settings/config', title: 'Global Config & Settings', description: 'Site identity, contact details, brand colours and sign-in screens.' },
        { name: 'Platform Defaults', path: '/super-admin/settings/defaults', title: 'Platform Defaults', description: 'Configure what every new tenant automatically inherits when you onboard them.' }
      ]
    },
  ];

  const allSearchablePages = navItems.flatMap(item => {
    if (item.isDropdown) return item.subItems;
    return [{ name: item.name, path: item.path, title: item.title, description: item.description }];
  });

  const currentPageData = allSearchablePages.find(item => {
    if (item.path.includes('?')) {
      return (location.pathname + location.search) === item.path;
    }
    if (!item.path.includes('?')) {
      return location.pathname === item.path && !location.search;
    }
    return false;
  }) || { title: 'Super Admin', description: 'SaaS Control Panel' };

  const searchResults = searchQuery.trim() === '' ? [] : allSearchablePages.filter(page =>
    page.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    page.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={`h-screen flex overflow-hidden font-sans ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>

      <aside className={`border-r flex flex-col transition-all duration-300 ease-in-out relative z-40 shrink-0 ${isSidebarExpanded ? 'w-64' : 'w-20'
        } ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`h-16 border-b flex items-center px-4 overflow-hidden whitespace-nowrap ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
            <span className="font-bold text-white text-lg">SA</span>
          </div>
          <div className={`ml-3 transition-opacity duration-200 ${isSidebarExpanded ? 'opacity-100 block' : 'opacity-0 hidden'}`}>
            <h1 className="font-bold text-lg leading-tight">Super Admin</h1>
            <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>SaaS Control Panel</p>
          </div>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-y-auto overflow-x-hidden">
          {navItems.map((item) => {
            if (item.isDropdown) {
              return (
                <div key={item.name} className="pt-1">
                  <button
                    onClick={item.toggle}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors font-medium text-sm ${item.isActive
                        ? 'bg-indigo-600 text-white shadow-md'
                        : isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                  >
                    <div className="flex items-center gap-3 shrink-0">
                      {item.icon}
                      {isSidebarExpanded && <span className="whitespace-nowrap">{item.name}</span>}
                    </div>
                    {isSidebarExpanded && (
                      <ChevronDown size={16} className={`transition-transform duration-200 ${item.isOpen ? 'rotate-180' : ''}`} />
                    )}
                  </button>

                  {item.isOpen && isSidebarExpanded && (
                    <div className={`mt-1 ml-5 pl-4 border-l-2 space-y-1 ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                      {item.subItems.map(sub => (
                        <button
                          key={sub.name}
                          onClick={() => navigate(sub.path)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${location.pathname + location.search === sub.path || (!location.search && location.pathname === sub.path)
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
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 font-medium text-sm ${location.pathname === item.path
                    ? 'bg-indigo-600 text-white shadow-md'
                    : isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                title={!isSidebarExpanded ? item.name : ''}
              >
                <div className="shrink-0">{item.icon}</div>
                {isSidebarExpanded && <span className="whitespace-nowrap">{item.name}</span>}
              </button>
            );
          })}
        </nav>
      </aside>

      <main className={`flex-1 flex flex-col overflow-hidden transition-colors duration-300 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>

        <div className={`sticky top-0 z-30 flex justify-between items-center gap-6 px-8 py-4 border-b transition-colors duration-300 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
            >
              <Menu size={24} className={isDark ? 'text-slate-400' : 'text-slate-600'} />
            </button>
            <div>
              <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{currentPageData.title}</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{currentPageData.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">

            <div className="relative w-72 hidden md:block" ref={searchRef}>
              <Search className={`absolute left-3 top-2.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} size={16} />
              <input
                type="text"
                placeholder="Search the platform..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setShowSearchDropdown(true); }}
                onFocus={() => setShowSearchDropdown(true)}
                className={`w-full pl-9 pr-4 py-2 rounded-lg border text-sm outline-none transition-colors focus:border-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                  }`}
              />

              {showSearchDropdown && searchQuery.trim() !== '' && (
                <div className={`absolute top-full left-0 right-0 mt-2 rounded-xl shadow-xl border z-50 overflow-hidden ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                  {searchResults.length === 0 ? (
                    <div className="p-4 text-sm text-slate-500">No pages found.</div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto">
                      {searchResults.map((result, idx) => (
                        <button
                          key={idx}
                          onClick={() => { navigate(result.path); setSearchQuery(''); setShowSearchDropdown(false); }}
                          className={`w-full text-left px-4 py-3 border-b last:border-0 text-sm flex flex-col gap-1 transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-700' : 'border-slate-100 hover:bg-slate-50'}`}
                        >
                          <span className="font-bold">{result.name}</span>
                          <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{result.description}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button onClick={toggleTheme} className={`p-2.5 rounded-full transition-all duration-300 border shadow-sm ${isDark ? 'bg-slate-800 border-slate-700 text-yellow-400 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'}`}>
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <button onClick={() => setShowOnboard(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all duration-200">
              <Plus size={18} /> <span className="hidden md:inline">Onboard New Tenant</span>
            </button>

            <div className="relative">
              <button onClick={() => setShowProfileMenu(!showProfileMenu)} className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-300 overflow-hidden ${isDark ? 'bg-indigo-900 border-indigo-500 text-indigo-300 hover:border-indigo-400' : 'bg-indigo-100 border-indigo-300 text-indigo-700 hover:border-indigo-500'}`}>
                {profile.avatar_url ? <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" /> : <span className="font-bold text-sm">{profile.full_name?.charAt(0) || 'SA'}</span>}
              </button>
              {showProfileMenu && (
                <div className={`absolute right-0 mt-2 w-56 rounded-xl shadow-xl overflow-hidden border z-50 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <div className={`px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                    <p className="text-sm font-bold">{profile.full_name}</p>
                    <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{profile.email}</p>
                  </div>
                  <div className="p-2">
                    <button onClick={() => { navigate('/super-admin/settings/profile'); setShowProfileMenu(false); }} className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 ${isDark ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-700 hover:bg-slate-100'}`}><User size={16} /> My Profile</button>
                    <button onClick={() => { navigate('/super-admin/settings/config'); setShowProfileMenu(false); }} className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 ${isDark ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-700 hover:bg-slate-100'}`}><Settings size={16} /> Account Settings</button>
                  </div>
                  <div className={`p-2 border-t ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                    <button onClick={handleLogout} className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 ${isDark ? 'text-red-400 hover:bg-red-500/10' : 'text-red-600 hover:bg-red-50'}`}><LogOut size={16} /> Logout</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-8 flex-1 overflow-y-auto">{children}</div>
      </main>

      {showLogoutWarning && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4">
          <div className={`rounded-2xl shadow-2xl p-6 max-w-md w-full border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-8 h-8 text-orange-500" />
              </div>
              <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Session Expiring</h3>
              <p className={`mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                You will be logged out automatically in <span className="font-bold text-orange-500">{countdown}</span> seconds due to inactivity. Scroll or click to stay logged in.
              </p>
              <button onClick={handleStayLoggedIn} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-lg font-bold transition">
                Stay Logged In
              </button>
            </div>
          </div>
        </div>
      )}

      {showOnboard && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className={`w-full max-w-2xl rounded-xl border shadow-2xl overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <div className={`flex justify-between items-center p-5 border-b ${isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'}`}>
              <h2 className="text-lg font-bold">Onboard New Tenant</h2>
              <button onClick={() => setShowOnboard(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleOnboard} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {message.text && <div className={`p-3 rounded-lg text-sm border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>{message.text}</div>}

              <div>
                <label className="block text-sm font-medium mb-2">Select Industry</label>
                <div className="relative">
                  <select
                    value={form.industry_profile_id}
                    onChange={(e) => setForm({ ...form, industry_profile_id: e.target.value })}
                    className={`w-full border rounded-lg p-3 pl-10 appearance-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                  >
                    <option value="">-- Choose an industry (optional) --</option>
                    {industries.map(ind => (
                      <option key={ind.id} value={ind.id}>{ind.name}</option>
                    ))}
                  </select>
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    {selectedIndustry ? (
                      (() => {
                        const Icon = ICON_MAP[selectedIndustry.icon] || Briefcase;
                        return <Icon size={18} className="text-indigo-500" />;
                      })()
                    ) : (
                      <Briefcase size={18} className="text-slate-400" />
                    )}
                  </div>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                </div>
                {selectedIndustry && (
                  <p className="text-xs text-indigo-500 mt-1 flex items-center gap-1">
                    ✓ {selectedIndustry.description}
                  </p>
                )}
                <p className="text-xs text-slate-500 mt-1">
                  The tenant will inherit this industry's colors, terminology, and default modules.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <input type="text" required placeholder="Internal Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`} />
                <input type="text" required placeholder="Company Name" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`} />
                <input type="email" required placeholder="Admin Email" value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`} />

                <div>
                  <label className="block text-xs font-medium mb-1 text-slate-500">Temporary Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Min 8 characters"
                      value={form.admin_password}
                      onChange={(e) => setForm({ ...form, admin_password: e.target.value })}
                      className={`w-full border rounded-lg p-2 pr-20 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-12 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button type="button" onClick={handleGeneratePassword} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md bg-indigo-500 hover:bg-indigo-400 text-white transition-colors">
                      <RefreshCw size={14} />
                    </button>
                  </div>
                </div>
              </div>

              <div className={`p-4 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <label className="block text-sm font-medium mb-2">Company Logo (optional)</label>
                <div className="flex items-center gap-3">
                  {form.logo_url ? (
                    <img src={form.logo_url} alt="Logo" className="w-12 h-12 rounded-lg object-contain border border-slate-300 bg-white" />
                  ) : (
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-white'} border ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>
                      <Building2 size={20} className="text-slate-400" />
                    </div>
                  )}
                  <label className={`cursor-pointer px-3 py-2 rounded-lg text-xs font-medium border flex items-center gap-2 ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
                    <Upload size={14} /> Upload Logo
                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  </label>
                  {form.logo_url && (
                    <button type="button" onClick={() => setForm({ ...form, logo_url: '' })} className="text-xs text-red-500 hover:text-red-400">Remove</button>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-2">PNG or JPG, max 500KB. Tenant can change it later.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1 text-slate-500">Subscription Tier</label>
                  <select value={form.subscription_tier} onChange={(e) => setForm({ ...form, subscription_tier: e.target.value })} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}>
                    <option value="starter">Starter</option>
                    <option value="growth">Growth</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-slate-500">Max Users</label>
                  <input type="number" min="1" value={form.max_users} onChange={(e) => setForm({ ...form, max_users: parseInt(e.target.value) || 5 })} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-slate-500">Country</label>
                  <input type="text" placeholder="e.g. Ghana" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-slate-500">Region</label>
                  <input type="text" placeholder="e.g. Greater Accra" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`} />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowOnboard(false)} className={`px-4 py-2 rounded-lg font-medium ${isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}>Cancel</button>
                <button type="submit" disabled={loading} className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold disabled:opacity-50">{loading ? 'Creating...' : 'Onboard Tenant'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Wrench, LogOut, Moon, Sun, UserCircle, Menu, X, CheckCircle, BarChart2, Building, FileText, Settings, Clock, AlertTriangle, TrendingUp, Activity, UserCog, ChevronDown, LifeBuoy } from 'lucide-react';
import { ThemeContext } from './ThemeContext';
import { useAutoLogout } from './useAutoLogout';
import { getRoutesForModule, isKnownPath } from './config/knownRoutes';

const MODULE_META = {
  dashboard:    { name: 'Dashboard',       icon: <LayoutDashboard size={20} /> },
  jobs:         { name: 'Jobs',            icon: <Wrench size={20} /> },
  engineers:    { name: 'Engineers',       icon: <Users size={20} /> },
  dispatchers:  { name: 'Dispatcher Mgmt', icon: <UserCog size={20} /> },
  analytics:    { name: 'Analytics',       icon: <BarChart2 size={20} /> },
  performance:  { name: 'Performance',     icon: <TrendingUp size={20} /> },
  sla:          { name: 'SLA Reports',     icon: <AlertTriangle size={20} /> },
  customers:    { name: 'Customers',       icon: <Building size={20} /> },
  logs:         { name: 'System Logs',     icon: <FileText size={20} /> },
  support:      { name: 'Support',         icon: <LifeBuoy size={20} /> },
  settings:     { name: 'Settings',        icon: <Settings size={20} /> },
};

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openDropdowns, setOpenDropdowns] = useState({});
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [userInfo, setUserInfo] = useState({ name: 'Loading...', email: '' });
  const [modulesConfig, setModulesConfig] = useState([]);
  const [enabledModules, setEnabledModules] = useState([]);
  const [tenant, setTenant] = useState(() => {
    try { const c = localStorage.getItem('tenant_branding'); if (c) return JSON.parse(c); } catch (e) { }
    return { company_name: 'NOC Platform', logo_url: null, primary_color: '#2563EB', secondary_color: '#1E40AF' };
  });
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') !== 'light');
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/tenants/me`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          const newTenant = {
            company_name: data.company_name || 'NOC Platform', logo_url: data.logo_url || null,
            primary_color: data.primary_color || '#2563EB', secondary_color: data.secondary_color || '#1E40AF',
            accent_color: data.accent_color || '#EAB308', bg_color: data.bg_color || '#F9F9F9',
            alt_bg_color: data.alt_bg_color || '#FFFFFF', card_bg_color: data.card_bg_color || '#FFFFFF',
            heading_color: data.heading_color || '#1A1A2E', body_text_color: data.body_text_color || '#444444',
            muted_text_color: data.muted_text_color || '#687280'
          };
          setTenant(newTenant);
          localStorage.setItem('tenant_branding', JSON.stringify(newTenant));
          document.documentElement.style.setProperty('--tenant-primary', newTenant.primary_color);
          document.documentElement.style.setProperty('--tenant-secondary', newTenant.secondary_color);
          document.documentElement.style.setProperty('--tenant-accent', newTenant.accent_color);
          document.documentElement.style.setProperty('--tenant-bg', newTenant.bg_color);
          document.documentElement.style.setProperty('--tenant-alt-bg', newTenant.alt_bg_color);
          document.documentElement.style.setProperty('--tenant-card-bg', newTenant.card_bg_color);
          document.documentElement.style.setProperty('--tenant-heading', newTenant.heading_color);
          document.documentElement.style.setProperty('--tenant-body', newTenant.body_text_color);
          document.documentElement.style.setProperty('--tenant-muted', newTenant.muted_text_color);

          const customCfg = data.custom_profile?.modules_config;
          const industryModules = data.industry_profile?.enabled_modules;

          if (Array.isArray(customCfg) && customCfg.length > 0) {
            setModulesConfig(customCfg);
            setEnabledModules(customCfg.filter(m => m.enabled).map(m => m.key));
          } else if (Array.isArray(industryModules) && industryModules.length > 0) {
            setModulesConfig([]);
            setEnabledModules(industryModules);
          } else {
            setModulesConfig([]);
            setEnabledModules([]);
          }
        }
      } catch (err) { console.error('Failed tenant:', err); }
    })();
  }, [token]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          setUserInfo({ name: data.full_name || data.email || 'User', email: data.email || '' });
          if (data.avatar_url) { setAvatar(data.avatar_url); localStorage.setItem('avatar', data.avatar_url); }
          else { setAvatar(null); localStorage.removeItem('avatar'); }
        }
      } catch (err) { setUserInfo({ name: 'User', email: '' }); }
    })();
  }, [location.pathname, token]);

  useEffect(() => {
    const h = () => setAvatar(localStorage.getItem('avatar'));
    window.addEventListener('storage', h);
    const i = setInterval(() => setAvatar(localStorage.getItem('avatar')), 500);
    return () => { window.removeEventListener('storage', h); clearInterval(i); };
  }, []);

  useEffect(() => {
    if (isDark) { document.documentElement.classList.add('dark'); localStorage.setItem('theme', 'dark'); }
    else { document.documentElement.classList.remove('dark'); localStorage.setItem('theme', 'light'); }
  }, [isDark]);

  const handleLogout = useCallback(async () => {
    try { if (token) await fetch(`${API_URL}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }); }
    catch (err) { console.error(err); }
    finally {
      const lastTenant = localStorage.getItem('last_tenant_id');
      localStorage.removeItem('token');
      localStorage.removeItem('tenant_branding');
      localStorage.removeItem('avatar');
      navigate(lastTenant ? `/?tenant=${lastTenant}` : '/');
    }
  }, [navigate, token]);

  const { showWarning, countdown, abortLogout } = useAutoLogout(handleLogout);

  // ── STRICT NAVIGATION BUILDER ──
  const buildNav = () => {
    if (modulesConfig.length > 0) {
      // We strictly map over the modulesConfig array.
      return modulesConfig
        .filter(m => m.enabled) // Only render modules explicitly enabled
        .map(m => {
          const meta = MODULE_META[m.key] || { name: m.key, icon: <LayoutDashboard size={20} /> };
          
          // Extract ONLY the submenus that are enabled and have a valid route
          const submenu = (m.submenu || [])
            .filter(s => s.enabled !== false && isKnownPath(s.path))
            .map(s => ({ name: s.name, path: s.path }));

          // If a module has submenus, render as a dropdown
          if (submenu.length > 0) {
            return { name: meta.name, icon: meta.icon, module: m.key, subModules: submenu };
          }
          
          // If no submenus, render as a flat link. 
          // We fall back to the first available route for this module key.
          const fallback = getRoutesForModule(m.key)[0]?.path || '/dashboard';
          return { name: meta.name, path: fallback, icon: meta.icon, module: m.key };
        });
    }

    // Fallback for tenants without custom config
    return [
      { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={20} />, module: 'dashboard' },
      { name: 'Jobs', icon: <Wrench size={20} />, module: 'jobs', subModules: [
        { name: 'Active Jobs', path: '/jobs' },
        { name: 'Pending Jobs', path: '/pending-jobs' },
        { name: 'Closed Jobs', path: '/closed-jobs' },
      ]},
      { name: 'Engineers', path: '/admin', icon: <Users size={20} />, module: 'engineers' },
      { name: 'Dispatcher Mgmt', icon: <UserCog size={20} />, module: 'dispatchers', subModules: [
        { name: 'Dispatchers', path: '/dispatchers' },
        { name: 'Dispatcher Activity', path: '/dispatcher-activity' },
      ]},
      { name: 'Analytics', path: '/analytics', icon: <BarChart2 size={20} />, module: 'analytics' },
      { name: 'Performance', path: '/performance', icon: <TrendingUp size={20} />, module: 'performance' },
      { name: 'SLA Reports', path: '/sla', icon: <AlertTriangle size={20} />, module: 'sla' },
      { name: 'Customers', path: '/customers', icon: <Building size={20} />, module: 'customers' },
      { name: 'System Logs', path: '/logs', icon: <FileText size={20} />, module: 'logs' },
      { name: 'Support', path: '/support', icon: <LifeBuoy size={20} />, module: 'support' },
      { name: 'Settings', icon: <Settings size={20} />, module: 'settings', subModules: [
        { name: 'Profile & Branding', path: '/settings/profile' },
        { name: 'Subscription', path: '/settings/subscription' },
        { name: 'Security & MFA', path: '/settings/security' },
      ]},
    ];
  };

  const allAdminNav = buildNav();
  
  // Filter again just in case the fallback array is used
  const adminNav = enabledModules.length > 0
    ? allAdminNav.filter(item => enabledModules.includes(item.module))
    : allAdminNav;

  const toggleDropdown = (key) => {
    setOpenDropdowns(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const isDropdownOpen = (key) => {
    if (openDropdowns[key] !== undefined) return openDropdowns[key];
    const item = adminNav.find(x => x.module === key);
    return item?.subModules?.some(s => s.path === location.pathname) || false;
  };

  return (
    <ThemeContext.Provider value={{ isDark }}>
      <div className="h-screen flex overflow-hidden bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
        {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />}
        <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 border-r transform transition-transform duration-200 ease-in-out overflow-y-auto flex-shrink-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} bg-white border-gray-200 shadow-sm dark:bg-gray-800 dark:border-gray-700`}>
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <div className="flex items-center gap-3 min-w-0">
              {tenant.logo_url ? <img src={tenant.logo_url} alt={tenant.company_name} className="w-9 h-9 rounded-lg object-contain flex-shrink-0" /> :
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'var(--tenant-primary)' }}><span className="text-white font-bold text-sm">{(tenant.company_name || 'N').charAt(0).toUpperCase()}</span></div>}
              <h1 className="text-sm font-black tracking-wider truncate" style={{ color: 'var(--tenant-primary)' }}>{(tenant.company_name || 'NOC PLATFORM').toUpperCase()}</h1>
            </div>
            <button className="md:hidden flex-shrink-0" onClick={() => setSidebarOpen(false)}><X size={20} /></button>
          </div>
          <nav className="p-4 space-y-1">
            {adminNav.map((item) => {
              if (item.subModules) {
                const isOpen = isDropdownOpen(item.module);
                const isActive = item.subModules.some(s => s.path === location.pathname);
                return (
                  <div key={item.module || item.name} className="pt-1">
                    <button
                      onClick={() => toggleDropdown(item.module)}
                      className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${isActive ? 'text-white shadow-md' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'}`}
                      style={isActive ? { backgroundColor: 'var(--tenant-primary)' } : {}}
                    >
                      <div className="flex items-center gap-3">{item.icon}<span>{item.name}</span></div>
                      <ChevronDown size={16} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="mt-1 ml-4 pl-4 border-l-2 border-gray-200 dark:border-gray-700 space-y-1">
                        {item.subModules.map(sub => (
                          <button
                            key={sub.path}
                            onClick={() => { navigate(sub.path); setSidebarOpen(false); }}
                            className={`w-full text-left px-4 py-2 rounded-lg text-sm transition-colors ${location.pathname === sub.path ? 'font-bold' : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                            style={location.pathname === sub.path ? { color: 'var(--tenant-primary)' } : {}}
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
                <button key={item.path || item.name} onClick={() => { navigate(item.path); setSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${location.pathname === item.path ? 'text-white shadow-md' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'}`}
                  style={location.pathname === item.path ? { backgroundColor: 'var(--tenant-primary)' } : {}}>
                  {item.icon}<span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </aside>
        <div className="flex-1 flex flex-col min-w-0 h-full">
          <header className="h-16 border-b flex items-center justify-between px-4 md:px-8 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shrink-0">
            <div className="flex items-center gap-4">
              <button className="md:hidden" onClick={() => setSidebarOpen(true)}><Menu size={24} /></button>
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400 hidden md:block">Network Operations Platform</div>
              <div className="text-sm font-bold text-gray-900 dark:text-white md:hidden">Admin</div>
            </div>
            <div className="flex items-center gap-2 md:gap-4">
              <button onClick={() => setIsDark(!isDark)} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-700 text-yellow-400' : 'hover:bg-gray-200'}`} style={!isDark ? { color: 'var(--tenant-primary)' } : {}}>
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <div className="relative">
                <button onClick={() => setShowProfileMenu(!showProfileMenu)} className="flex items-center gap-2 focus:outline-none">
                  {avatar ? <img src={avatar} alt="Profile" className="w-9 h-9 md:w-10 md:h-10 rounded-full object-cover shadow-lg border-2" style={{ borderColor: 'var(--tenant-primary)' }} /> :
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-white font-bold shadow-lg" style={{ backgroundColor: 'var(--tenant-primary)' }}>A</div>}
                </button>
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-56 rounded-lg shadow-xl z-50 overflow-hidden border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
                    <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700"><p className="text-sm font-bold text-gray-900 dark:text-white truncate">{userInfo.name}</p><p className="text-xs text-gray-500 truncate">{userInfo.email}</p></div>
                    <button onClick={() => navigate('/settings/profile')} className="w-full text-left px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"><UserCircle size={16} /> Profile</button>
                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2"><LogOut size={16} /> Logout</button>
                  </div>
                )}
              </div>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6 overflow-y-auto bg-gray-100 dark:bg-gray-900">{children}</main>
        </div>
      </div>
      {showWarning && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center mx-auto mb-4"><AlertTriangle className="w-8 h-8 text-orange-500" /></div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Session Expiring</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">You'll be logged out automatically in <span className="font-bold text-orange-500">{countdown}</span> {countdown === 1 ? 'second' : 'seconds'} due to inactivity.</p>
              <div className="flex gap-3">
                <button onClick={abortLogout} className="flex-1 text-white py-2.5 rounded-lg font-bold transition" style={{ backgroundColor: 'var(--tenant-primary)' }}>Stay Logged In</button>
                <button onClick={handleLogout} className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white py-2.5 rounded-lg font-bold transition">Log Out Now</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ThemeContext.Provider>
  );
}
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Users2, Wrench, LogOut, Moon, Sun, UserCircle, Menu, X, CheckCircle, BarChart2, Building, FileText, Settings, Clock, AlertTriangle, TrendingUp, Activity, UserCog, ChevronDown, LifeBuoy, Boxes } from 'lucide-react';
import { ThemeContext } from './ThemeContext';
import { useAutoLogout } from './useAutoLogout';
import { getRoutesForModule, isKnownPath } from './config/knownRoutes';
import { useTerminology } from './TerminologyContext';

// Paths that require Enterprise tier
const ENTERPRISE_PATHS = new Set(['/performance/engineers', '/performance/teams']);

const getModuleMeta = (t) => ({
  dashboard: { name: t('dashboard', 'Dashboard'), icon: <LayoutDashboard size={20} />, defaultDesc: 'Real-time snapshot of your network operations.' },
  jobs: { name: t('jobs', 'Jobs'), icon: <Wrench size={20} />, defaultDesc: `Manage ${t('tickets', 'tickets')}, alerts, and assignments.` },
  engineers: { name: t('engineers', 'Engineers'), icon: <Users size={20} />, defaultDesc: `Manage ${t('engineers', 'engineers')} and assignments.` },
  dispatchers: { name: t('dispatcher', 'Dispatcher'), icon: <UserCog size={20} />, defaultDesc: `Manage ${t('dispatcher', 'dispatcher')} activity.` },
  teams: { name: 'Teams', icon: <Users2 size={20} />, defaultDesc: 'Group Field Technicians into teams for dispatch.' },
  analytics: { name: 'Analytics', icon: <BarChart2 size={20} />, defaultDesc: 'View platform analytics and metrics.' },
  performance: { name: 'Performance', icon: <TrendingUp size={20} />, defaultDesc: `Track ${t('engineers', 'engineer')} and platform performance.` },
  sla: { name: 'SLA Reports', icon: <AlertTriangle size={20} />, defaultDesc: 'View SLA breaches and reports.' },
  customers: { name: t('customers', 'Customers'), icon: <Building size={20} />, defaultDesc: `Manage ${t('customers', 'customer')} accounts and billing.` },
  logs: { name: 'System Logs', icon: <FileText size={20} />, defaultDesc: 'View system audit logs and events.' },
  support: { name: 'Support', icon: <LifeBuoy size={20} />, defaultDesc: 'Manage support requests.' },
  settings: { name: 'Settings', icon: <Settings size={20} />, defaultDesc: 'Configure account and platform settings.' },
});

const getRouteMeta = (t) => ({
  '/dashboard': { title: t('dashboard', 'Dashboard'), desc: 'Overview of platform health, metrics, and recent activity.' },
  '/jobs': { title: `Active ${t('jobs', 'Jobs')}`, desc: `Manage open ${t('tickets', 'tickets')}, alerts, and assignments.` },
  '/pending-jobs': { title: `Pending ${t('jobs', 'Jobs')}`, desc: `${t('jobs', 'Jobs')} waiting to be dispatched.` },
  '/closed-jobs': { title: `Closed ${t('jobs', 'Jobs')}`, desc: `Resolved and archived ${t('jobs', 'jobs')}.` },
  '/admin': { title: t('engineers', 'Engineers'), desc: `Manage field ${t('engineers', 'engineers')}.` },
  '/dispatchers': { title: t('dispatcher', 'Dispatchers'), desc: `Manage ${t('dispatcher', 'dispatcher')} accounts.` },
  '/dispatcher-activity': { title: `${t('dispatcher', 'Dispatcher')} Activity`, desc: `Monitor ${t('dispatcher', 'dispatcher')} actions.` },
  '/teams': { title: 'Teams', desc: 'Group Field Technicians into teams for dispatch.' },
  '/analytics': { title: 'Analytics', desc: 'View platform analytics.' },
  '/performance': { title: 'Performance', desc: `Track ${t('engineers', 'engineer')} performance.` },
  '/performance/general': { title: 'Performance — General', desc: 'Platform analytics at a glance.' },
  '/performance/engineers': { title: 'Engineers KPI', desc: 'Individual engineer performance metrics.' },
  '/performance/teams': { title: 'Team KPI', desc: 'Team performance metrics.' },
  '/sla': { title: 'SLA Reports', desc: 'View SLA breaches.' },
  '/customers': { title: t('customers', 'Customers'), desc: `Manage ${t('customers', 'customer')} accounts.` },
  '/logs': { title: 'System Logs', desc: 'View audit logs.' },
  '/support': { title: 'Support', desc: 'Manage support tickets.' },
  '/settings/profile': { title: 'Profile & Branding', desc: 'Manage your personal details.' },
  '/settings/subscription': { title: 'Subscription', desc: 'Manage subscription plans.' },
  '/settings/security': { title: 'Security & MFA', desc: 'Manage security settings.' },
});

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
  const [customModules, setCustomModules] = useState([]);
  const [tenant, setTenant] = useState(() => {
    try { const c = localStorage.getItem('tenant_branding'); if (c) return JSON.parse(c); } catch (e) { }
    return { company_name: 'NOC Platform', logo_url: null, primary_color: '#2563EB', secondary_color: '#1E40AF' };
  });
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') !== 'light');
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');
  const { t } = useTerminology();
  const [planModules, setPlanModules] = useState(null);
  const [planInfo, setPlanInfo] = useState(null);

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

          setCustomModules(data.custom_modules || []);

          const customCfg = data.custom_profile?.modules_config;
          const industryModules = data.industry_profile?.enabled_modules;
          const finalEnabled = [];

          if (Array.isArray(customCfg) && customCfg.length > 0) {
            setModulesConfig(customCfg);
            customCfg.filter(m => m.enabled).forEach(m => finalEnabled.push(m.key));
          } else if (Array.isArray(industryModules) && industryModules.length > 0) {
            setModulesConfig([]);
            industryModules.forEach(m => finalEnabled.push(m));
          }

          if (industryModules?.includes('teams') && !finalEnabled.includes('teams')) {
            finalEnabled.push('teams');
          }

          setEnabledModules(finalEnabled);

          const plan = data.subscription_plan;
          if (plan) {
            setPlanInfo(plan);
            setPlanModules(plan.allowed_modules || null);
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

  const buildNav = () => {
    const MODULE_META = getModuleMeta(t);
    const ROUTE_META = getRouteMeta(t);

    const customMeta = {};
    customModules.forEach(cm => {
      customMeta[cm.key] = {
        name: cm.label,
        icon: <Boxes size={20} />,
        defaultDesc: `${cm.label} module`,
        custom: true
      };
    });

    const allMeta = { ...MODULE_META, ...customMeta };
    let navItems = [];

    if (modulesConfig.length > 0) {
      navItems = modulesConfig
        .filter(m => m.enabled)
        .map(m => {
          const meta = allMeta[m.key];
          if (!meta) return null;

          const customName = m.custom_name || meta.name;
          let finalPath = meta.custom ? `/custom/${m.key}` : (getRoutesForModule(m.key)[0]?.path || '/dashboard');

          if (m.key === 'teams' || m.custom_name?.toLowerCase() === 'teams') {
            finalPath = '/teams';
          }

          const submenu = (m.submenu || [])
            .filter(s => s.enabled !== false && isKnownPath(s.path))
            .map(s => {
              const routeMeta = ROUTE_META[s.path] || { title: '', desc: '' };
              return {
                name: s.title || s.name || routeMeta.title || 'Untitled',
                path: s.path,
                description: s.description || routeMeta.desc || meta.defaultDesc,
              };
            });

          if (submenu.length > 0) {
            return { name: customName, icon: meta.icon, module: m.key, subModules: submenu };
          }

          return {
            name: customName,
            path: finalPath,
            icon: meta.icon,
            module: m.key,
            title: customName,
            description: meta.defaultDesc
          };
        })
        .filter(Boolean);
    } else {
      navItems = [
        { name: t('dashboard', 'Dashboard'), path: '/dashboard', icon: <LayoutDashboard size={20} />, module: 'dashboard', title: t('dashboard', 'Dashboard'), description: 'Overview of platform health, metrics, and recent activity.' },
        {
          name: t('jobs', 'Jobs'), icon: <Wrench size={20} />, module: 'jobs', subModules: [
            { name: `Active ${t('jobs', 'Jobs')}`, path: '/jobs', description: `Manage open ${t('tickets', 'tickets')}, alerts, and assignments.` },
            { name: `Pending ${t('jobs', 'Jobs')}`, path: '/pending-jobs', description: `${t('jobs', 'Jobs')} waiting to be dispatched.` },
            { name: `Closed ${t('jobs', 'Jobs')}`, path: '/closed-jobs', description: `Resolved and archived ${t('jobs', 'jobs')}.` },
          ]
        },
        { name: t('engineers', 'Engineers'), path: '/admin', icon: <Users size={20} />, module: 'engineers', title: t('engineers', 'Engineers'), description: `Manage field ${t('engineers', 'engineers')} and assignments.` },
        {
          name: `${t('dispatcher', 'Dispatcher')} Mgmt`, icon: <UserCog size={20} />, module: 'dispatchers', subModules: [
            { name: t('dispatcher', 'Dispatchers'), path: '/dispatchers', description: `Manage ${t('dispatcher', 'dispatcher')} accounts.` },
            { name: `${t('dispatcher', 'Dispatcher')} Activity`, path: '/dispatcher-activity', description: `Monitor ${t('dispatcher', 'dispatcher')} actions.` },
          ]
        },
        { name: 'Analytics', path: '/analytics', icon: <BarChart2 size={20} />, module: 'analytics', title: 'Analytics', description: 'View platform analytics and metrics.' },
        {
          name: 'Performance', icon: <TrendingUp size={20} />, module: 'performance', subModules: [
            { name: 'General', path: '/performance/general', description: 'Platform analytics at a glance.' },
            { name: 'Engineers KPI', path: '/performance/engineers', description: 'Individual engineer performance metrics.' },
            { name: 'Team KPI', path: '/performance/teams', description: 'Team performance metrics.' },
          ]
        },
        { name: 'SLA Reports', path: '/sla', icon: <AlertTriangle size={20} />, module: 'sla', title: 'SLA Reports', description: 'View SLA breaches and reports.' },
        { name: t('customers', 'Customers'), path: '/customers', icon: <Building size={20} />, module: 'customers', title: t('customers', 'Customers'), description: `Manage ${t('customers', 'customer')} accounts and billing.` },
        { name: 'System Logs', path: '/logs', icon: <FileText size={20} />, module: 'logs', title: 'System Logs', description: 'View system audit logs and events.' },
        { name: 'Support', path: '/support', icon: <LifeBuoy size={20} />, module: 'support', title: 'Support', description: 'Manage support tickets and requests.' },
        {
          name: 'Settings', icon: <Settings size={20} />, module: 'settings', subModules: [
            { name: 'Profile & Branding', path: '/settings/profile', description: 'Manage your personal details.' },
            { name: 'Subscription', path: '/settings/subscription', description: 'Manage subscription plans.' },
            { name: 'Security & MFA', path: '/settings/security', description: 'Manage security settings.' },
          ]
        },
      ];
    }

    // Nest Teams under Engineers if enabled
    if (enabledModules.includes('teams')) {
      navItems = navItems.filter(item => item.module !== 'teams');
      const engIndex = navItems.findIndex(item => item.module === 'engineers');
      if (engIndex !== -1) {
        const engItem = navItems[engIndex];
        if (!engItem.subModules) {
          const basePath = engItem.path;
          const baseDesc = engItem.description;
          engItem.subModules = [
            { name: engItem.name, path: basePath, description: baseDesc }
          ];
          delete engItem.path;
          delete engItem.description;
        }
        engItem.subModules.push({
          name: 'Teams',
          path: '/teams',
          description: 'Group Field Technicians into teams for dispatch.'
        });
      }
    }

    // Hide Enterprise-only submenus for non-Enterprise tenants
    const currentTier = (planInfo?.key || 'starter').toLowerCase();
    const isEnterprise = currentTier === 'enterprise';

    if (!isEnterprise) {
      navItems = navItems
        .map(item => {
          if (!item.subModules) return item;
          const filtered = item.subModules.filter(sub => !ENTERPRISE_PATHS.has(sub.path));
          if (filtered.length === 0) return null;
          return { ...item, subModules: filtered };
        })
        .filter(Boolean);
    }

    return navItems;
  };

  const allAdminNav = buildNav();

  const adminNav = allAdminNav
    .filter(item => enabledModules.length === 0 || enabledModules.includes(item.module))
    .filter(item => !planModules || planModules.includes(item.module));

  // ─── Compute current page title & description from active nav ───
  const currentPage = useMemo(() => {
    const path = location.pathname;

    for (const item of adminNav) {
      if (item.path === path) {
        return {
          title: item.title || item.name || 'Dashboard',
          description: item.description || item.subModules?.[0]?.description || '',
        };
      }
      if (item.subModules) {
        const sub = item.subModules.find(s => s.path === path);
        if (sub) {
          return {
            title: sub.title || sub.name || 'Page',
            description: sub.description || '',
          };
        }
      }
    }

    const routeMeta = getRouteMeta(t)[path];
    if (routeMeta) {
      return { title: routeMeta.title, description: routeMeta.desc };
    }

    return { title: 'Dashboard', description: 'Network Operations Platform' };
  }, [location.pathname, adminNav, t]);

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
            <div className="flex items-center gap-4 min-w-0">
              <button className="md:hidden flex-shrink-0" onClick={() => setSidebarOpen(true)}><Menu size={24} /></button>
              <div className="min-w-0 hidden md:block">
                <h1 className="text-base md:text-lg font-bold text-gray-900 dark:text-white leading-tight truncate">
                  {currentPage.title}
                </h1>
                {currentPage.description && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                    {currentPage.description}
                  </p>
                )}
              </div>
              <div className="text-sm font-bold text-gray-900 dark:text-white md:hidden truncate">
                {currentPage.title}
              </div>
            </div>
            <div className="flex items-center gap-2 md:gap-4 shrink-0">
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
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Wrench, Users, LogOut, Moon, Sun,
  UserCircle, Menu, X, BarChart2, Building,
  FileText, Clock, AlertTriangle, TrendingUp, Settings, ChevronDown, Archive, ShieldOff, MapPin,
} from 'lucide-react';
import { useTheme } from '../ThemeContext';
import { useAutoLogout } from '../useAutoLogout';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const ACCESS_CACHE_KEY = 'nav_access_v2';

const ROUTE_META = {
  '/dispatcher': { title: 'Dashboard', description: 'Live overview of dispatch workload, engineer availability, and SLA risk.' },
  '/dispatcher/jobs': { title: 'Active Jobs', description: 'Open tickets across all regions, ready to assign or track.' },
  '/dispatcher/updated-jobs': { title: 'Updated Jobs', description: 'Jobs actively being worked by engineers, with live timestamps.' },
  '/dispatcher/pending-jobs': { title: 'Pending Site Jobs', description: 'Incidents awaiting parts, vendor response, or customer action.' },
  '/dispatcher/engineers': { title: 'Engineers', description: 'Manage field engineers, availability, and assignments.' },
  '/dispatcher/closed-jobs': { title: 'Closed Jobs', description: 'Resolved and archived tickets.' },
  '/dispatcher/analytics': { title: 'Analytics', description: 'Dispatch performance and ticket trends.' },
  '/dispatcher/performance': { title: 'Performance', description: 'Engineer and team performance metrics.' },
  '/dispatcher/sla-breaches': { title: 'SLA Breaches', description: 'Tickets that have breached or are at risk of breaching SLA.' },
  '/dispatcher/customers': { title: 'Customers', description: 'Customer accounts and contact details.' },
  '/dispatcher/logs': { title: 'System Logs', description: 'Audit trail of dispatcher and system activity.' },
  '/dispatcher/profile': { title: 'Profile', description: 'Your personal details and account preferences.' },
  '/dispatcher/map': { title: 'Live Map', description: 'See engineers in real time on the map.' },
  '/dispatcher/settings/profile': { title: 'Profile & Branding', description: 'Manage your personal details.' },
  '/dispatcher/settings/security': { title: 'Security & MFA', description: 'Manage security settings and multi-factor authentication.' },
};

export default function DispatcherLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(location.pathname.startsWith('/dispatcher/settings'));
  const [jobsMenuOpen, setJobsMenuOpen] = useState(
    location.pathname.startsWith('/dispatcher/jobs') || location.pathname.startsWith('/dispatcher/updated-jobs')
  );
  const [jobArchiveOpen, setJobArchiveOpen] = useState(
    location.pathname.startsWith('/dispatcher/pending-jobs') || location.pathname.startsWith('/dispatcher/closed-jobs')
  );
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [userInfo, setUserInfo] = useState({ name: 'Loading...', email: '', role: '' });

  const [modulesConfig, setModulesConfig] = useState([]);
  const [enabledModules, setEnabledModules] = useState([]);
  const [planModules, setPlanModules] = useState(null);

  const [tenant, setTenant] = useState(() => {
    try {
      const cached = localStorage.getItem('tenant_branding');
      if (cached) return JSON.parse(cached);
    } catch (e) { }
    return { company_name: 'NOC Platform', logo_url: null };
  });

  const { isDark, toggleTheme } = useTheme();
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchTenant = async () => {
      try {
        const res = await fetch(`${API_URL}/tenants/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const newTenant = {
            company_name: data.company_name || 'NOC Platform',
            logo_url: data.logo_url || null,
            primary_color: data.primary_color || '#2563EB',
            secondary_color: data.secondary_color || '#1E40AF',
            accent_color: data.accent_color || '#EAB308',
            bg_color: data.bg_color || '#F9F9F9',
            alt_bg_color: data.alt_bg_color || '#FFFFFF',
            card_bg_color: data.card_bg_color || '#FFFFFF',
            heading_color: data.heading_color || '#1A1A2E',
            body_text_color: data.body_text_color || '#444444',
            muted_text_color: data.muted_text_color || '#687280',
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

          let nextModulesConfig = [];
          let nextEnabled = [];

          if (Array.isArray(customCfg) && customCfg.length > 0) {
            nextModulesConfig = customCfg;
            nextEnabled = customCfg.filter((m) => m.enabled).map((m) => m.key);
          } else if (Array.isArray(industryModules) && industryModules.length > 0) {
            nextEnabled = industryModules;
          }

          setModulesConfig(nextModulesConfig);
          setEnabledModules(nextEnabled);

          const plan = data.subscription_plan;
          setPlanModules(plan?.allowed_modules || null);

          try {
            localStorage.setItem(
              ACCESS_CACHE_KEY,
              JSON.stringify({
                modulesConfig: nextModulesConfig,
                enabledModules: nextEnabled,
                customModules: data.custom_modules || [],
                planTier: plan?.key || null,
                planModules: plan?.allowed_modules || null,
              })
            );
          } catch { /* ignore */ }
        }
      } catch (err) { }
    };
    if (token) fetchTenant();
  }, [token]);

  // 5-second poll for suspension / deactivation lockout
  // 5-second poll for suspension / deactivation lockout
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return undefined;

    const forceLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('tenant_branding');
      localStorage.removeItem('avatar');
      localStorage.removeItem('nav_access_v2');
      localStorage.removeItem('user_info_cache');
      window.location.href = '/';
    };

    const fetchProfile = async () => {
      try {
        const res = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.status === 401 || res.status === 403) {
          forceLogout();
          return;
        }
        if (res.ok) {
          const data = await res.json();
          if (data.is_active === false) {
            forceLogout();
            return;
          }
          const normalizedRole = (data.role || '').toLowerCase();
          const next = {
            name: data.name || data.full_name || 'User',
            email: data.email || '',
            role: normalizedRole,
          };
          setUserInfo(next);
          try {
            const prev = JSON.parse(localStorage.getItem('user_info_cache') || '{}');
            localStorage.setItem('user_info_cache', JSON.stringify({ ...prev, ...next }));
          } catch { /* ignore */ }
          if (data.avatar_url) {
            setAvatar(data.avatar_url);
            localStorage.setItem('avatar', data.avatar_url);
          } else {
            setAvatar(null);
            localStorage.removeItem('avatar');
          }
        }
      } catch { /* ignore */ }
    };
    fetchProfile();
    const interval = setInterval(fetchProfile, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = () => setAvatar(localStorage.getItem('avatar'));
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const wasInSettingsRef = useRef(location.pathname.startsWith('/dispatcher/settings'));
  const wasInArchiveRef = useRef(
    location.pathname.startsWith('/dispatcher/pending-jobs') ||
    location.pathname.startsWith('/dispatcher/closed-jobs')
  );
  const wasInJobsRef = useRef(
    location.pathname.startsWith('/dispatcher/jobs') ||
    location.pathname.startsWith('/dispatcher/updated-jobs')
  );

  useEffect(() => {
    const inSettings = location.pathname.startsWith('/dispatcher/settings');
    if (inSettings && !wasInSettingsRef.current) {
      setSettingsMenuOpen(true);
    }
    wasInSettingsRef.current = inSettings;

    const inArchive =
      location.pathname.startsWith('/dispatcher/pending-jobs') ||
      location.pathname.startsWith('/dispatcher/closed-jobs');
    if (inArchive && !wasInArchiveRef.current) {
      setJobArchiveOpen(true);
    }
    wasInArchiveRef.current = inArchive;

    const inJobs =
      location.pathname.startsWith('/dispatcher/jobs') ||
      location.pathname.startsWith('/dispatcher/updated-jobs');
    if (inJobs && !wasInJobsRef.current) {
      setJobsMenuOpen(true);
    }
    wasInJobsRef.current = inJobs;
  }, [location.pathname]);

  const handleLogout = useCallback(async () => {
    try {
      if (token) {
        await fetch(`${API_URL}/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch (err) {
      console.error('Logout audit failed:', err);
    } finally {
      const lastTenant = localStorage.getItem('last_tenant_id');
      localStorage.removeItem('token');
      localStorage.removeItem('tenant_branding');
      localStorage.removeItem('avatar');
      localStorage.removeItem('nav_access_v2');
      localStorage.removeItem('user_info_cache');
      try { sessionStorage.removeItem('nav_open_groups_v2'); } catch { /* ignore */ }
      navigate(lastTenant ? `/?tenant=${lastTenant}` : '/');
    }
  }, [navigate, token]);

  const { showWarning, countdown, abortLogout } = useAutoLogout(handleLogout);

  const allDispatcherNav = useMemo(() => [
    { name: 'Dashboard', path: '/dispatcher', icon: <LayoutDashboard size={20} />, module: 'dashboard' },
    {
      name: 'Active Jobs',
      icon: <Wrench size={20} />,
      module: 'jobs',
      isCollapsible: true,
      isOpen: jobsMenuOpen,
      toggle: () => setJobsMenuOpen(v => !v),
      subItems: [
        { name: 'Active Jobs', path: '/dispatcher/jobs' },
        { name: 'Updated Jobs', path: '/dispatcher/updated-jobs' },
      ],
    },
    {
      name: 'Job Archive',
      icon: <Archive size={20} />,
      module: 'job-archive',
      isCollapsible: true,
      isOpen: jobArchiveOpen,
      toggle: () => setJobArchiveOpen(v => !v),
      subItems: [
        { name: 'Pending Jobs', path: '/dispatcher/pending-jobs' },
        { name: 'Closed Jobs', path: '/dispatcher/closed-jobs' },
      ],
    },
    { name: 'Engineers', path: '/dispatcher/engineers', icon: <Users size={20} />, module: 'engineers' },
    { name: 'Analytics', path: '/dispatcher/analytics', icon: <BarChart2 size={20} />, module: 'analytics' },
    { name: 'Performance', path: '/dispatcher/performance', icon: <TrendingUp size={20} />, module: 'performance' },
    { name: 'SLA Breaches', path: '/dispatcher/sla-breaches', icon: <Clock size={20} />, module: 'sla' },
    { name: 'Live Map', path: '/dispatcher/map', icon: <MapPin size={20} />, module: 'map' },
    { name: 'Customers', path: '/dispatcher/customers', icon: <Building size={20} />, module: 'customers' },
    { name: 'System Logs', path: '/dispatcher/logs', icon: <FileText size={20} />, module: 'logs' },
    {
      name: 'Settings',
      icon: <Settings size={20} />,
      isSettingsDropdown: true,
      isOpen: settingsMenuOpen,
      toggle: () => setSettingsMenuOpen(v => !v),
      module: 'settings',
      subItems: [
        { name: 'Profile', path: '/dispatcher/settings/profile' },
        { name: 'Security & MFA', path: '/dispatcher/settings/security' },
      ],
    },
  ], [jobsMenuOpen, jobArchiveOpen, settingsMenuOpen]);

  const dispatcherNav = useMemo(() => {
    const hasConfig = modulesConfig.length > 0;

    let planTier = null;
    try {
      const cached = JSON.parse(localStorage.getItem(ACCESS_CACHE_KEY) || '{}');
      planTier = cached.planTier;
    } catch { /* ignore */ }

    const isEnterprise = (planTier || '').toLowerCase() === 'enterprise';

    return allDispatcherNav
      .filter((item) => {
        if (item.module === 'map' && isEnterprise) return true;
        if (!hasConfig) return true;
        return enabledModules.includes(item.module);
      })
      .filter((item) => {
        if (item.module === 'map') return true;
        return !planModules || planModules.length === 0 || planModules.includes(item.module);
      });
  }, [allDispatcherNav, modulesConfig, enabledModules, planModules]);

  const settingsAllowed = useMemo(() => {
    const hasConfig = modulesConfig.length > 0;
    if (!hasConfig) return true;
    return enabledModules.includes('settings');
  }, [modulesConfig, enabledModules]);

  const currentPage = useMemo(() => {
    const meta = ROUTE_META[location.pathname];
    if (meta) return meta;
    for (const item of dispatcherNav) {
      if (item.path === location.pathname) return { title: item.name, description: '' };
      const subs = item.subItems || item.subModules;
      if (subs) {
        const sub = subs.find(s => s.path === location.pathname);
        if (sub) return { title: sub.name, description: '' };
      }
    }
    return { title: 'Dispatcher Workspace', description: 'Network Operations Platform' };
  }, [location.pathname, dispatcherNav]);

  return (
    <div className="h-screen flex overflow-hidden bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 border-r transform transition-transform duration-200 ease-in-out overflow-y-auto flex-shrink-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} bg-white border-gray-200 shadow-sm dark:bg-gray-800 dark:border-gray-700`}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <div className="flex items-center gap-3 min-w-0">
            {tenant.logo_url ? (
              <img src={tenant.logo_url} alt={tenant.company_name} className="w-9 h-9 rounded-lg object-contain flex-shrink-0" />
            ) : (
              <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'var(--tenant-primary)' }}>
                <span className="text-white font-bold text-sm">
                  {(tenant.company_name || 'N').charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <h1 className="text-sm font-black tracking-wider truncate" style={{ color: 'var(--tenant-primary)' }}>
              {(tenant.company_name || 'NOC PLATFORM').toUpperCase()}
            </h1>
          </div>
          <button className="md:hidden flex-shrink-0" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {dispatcherNav.length === 0 && modulesConfig.length > 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 p-4 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <ShieldOff size={20} className="mx-auto mb-2 text-gray-400" />
              No modules are enabled for your workspace. Contact your administrator.
            </div>
          ) : (
            dispatcherNav.map((item) => {
              const isSettingsActive = item.isSettingsDropdown && location.pathname.startsWith('/dispatcher/settings');
              const isArchiveActive =
                item.module === 'job-archive' &&
                (location.pathname.startsWith('/dispatcher/pending-jobs') ||
                  location.pathname.startsWith('/dispatcher/closed-jobs'));
              const isJobsActive =
                item.module === 'jobs' && item.isCollapsible &&
                (location.pathname.startsWith('/dispatcher/jobs') ||
                  location.pathname.startsWith('/dispatcher/updated-jobs'));
              const isGroup = item.isSettingsDropdown || item.isCollapsible;
              const subItems = item.subItems || [];
              const isGroupActive =
                isSettingsActive ||
                isArchiveActive ||
                isJobsActive ||
                subItems.some(s => location.pathname === s.path);

              if (isGroup) {
                const showSub = !!item.isOpen;

                return (
                  <div key={item.name} className="pt-1">
                    <button
                      onClick={() => item.toggle ? item.toggle() : null}
                      aria-expanded={showSub}
                      className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${isGroupActive ? 'text-white shadow-md' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'}`}
                      style={isGroupActive ? { backgroundColor: 'var(--tenant-primary)' } : {}}
                    >
                      <div className="flex items-center gap-3">{item.icon}<span>{item.name}</span></div>
                      <ChevronDown size={16} className={`transition-transform duration-200 ${showSub ? 'rotate-180' : ''}`} />
                    </button>
                    {showSub && (
                      <div className="mt-1 ml-4 pl-4 border-l-2 border-gray-200 dark:border-gray-700 space-y-1">
                        {subItems.map(sub => (
                          <button
                            key={sub.name}
                            onClick={() => { navigate(sub.path); setSidebarOpen(false); }}
                            className={`w-full text-left px-4 py-2 rounded-lg transition-colors text-sm ${location.pathname === sub.path ? 'font-bold' : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                            style={location.pathname === sub.path ? { color: 'var(--tenant-primary)' } : {}}
                          >
                            <span>{sub.name}</span>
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
                  onClick={() => { navigate(item.path); setSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${location.pathname === item.path ? 'text-white shadow-md' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'}`}
                  style={location.pathname === item.path ? { backgroundColor: 'var(--tenant-primary)' } : {}}
                >
                  {item.icon}
                  <span>{item.name}</span>
                </button>
              );
            })
          )}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-full">
        <header className="h-16 border-b flex items-center justify-between px-4 md:px-8 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <button className="md:hidden flex-shrink-0" onClick={() => setSidebarOpen(true)}>
              <Menu size={24} />
            </button>

            <div className="hidden md:block min-w-0">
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
            <button
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-700 text-yellow-400' : 'hover:bg-gray-200'}`}
              style={!isDark ? { color: 'var(--tenant-primary)' } : {}}
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 focus:outline-none"
              >
                {avatar ? (
                  <img src={avatar} alt="Profile" className="w-9 h-9 md:w-10 md:h-10 rounded-full object-cover shadow-lg border-2" style={{ borderColor: 'var(--tenant-primary)' }} />
                ) : (
                  <div className="w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-white font-bold shadow-lg" style={{ backgroundColor: 'var(--tenant-primary)' }}>
                    D
                  </div>
                )}
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-56 rounded-lg shadow-xl z-50 overflow-hidden border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
                  <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                    <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{userInfo.name}</p>
                    <p className="text-xs text-gray-500 truncate">{userInfo.email}</p>
                  </div>
                  {settingsAllowed && (
                    <button onClick={() => navigate('/dispatcher/settings/profile')} className="w-full text-left px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2">
                      <UserCircle size={16} /> Profile
                    </button>
                  )}
                  <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2">
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-y-auto bg-gray-100 dark:bg-gray-900">
          {children}
        </main>
      </div>

      {showWarning && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-8 h-8 text-orange-500" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Session Expiring</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                You'll be logged out automatically in{' '}
                <span className="font-bold text-orange-500">{countdown}</span>{' '}
                {countdown === 1 ? 'second' : 'seconds'} due to inactivity.
              </p>
              <div className="flex gap-3">
                <button onClick={abortLogout} className="flex-1 text-white py-2.5 rounded-lg font-bold transition" style={{ backgroundColor: 'var(--tenant-primary)' }}>
                  Stay Logged In
                </button>
                <button onClick={handleLogout} className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white py-2.5 rounded-lg font-bold transition">
                  Log Out Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
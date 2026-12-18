import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LogOut, Moon, Sun, UserCircle, Menu, X,
  History, TrendingUp, Home, ListTodo, AlertTriangle, Settings, ChevronDown, ShieldOff,
  Search, ClipboardList, Leaf, FileText,
} from 'lucide-react';
import { useTheme } from '../ThemeContext';
import { useAutoLogout } from '../useAutoLogout';
import {
  isAfterCutoff, endShift, broadcastShiftEnded,
  cacheShiftActive,
} from '../utils/workday';
import { useOffline } from '../hooks/useOffline';
import OfflineBanner from '../components/OfflineBanner';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const ACCESS_CACHE_KEY = 'nav_access_v2';

const ROUTE_META = {
  '/engineer': { title: 'Dashboard', description: 'Overview of your active jobs, SLA deadlines, and recent performance.' },
  '/engineer/jobs': { title: 'My Jobs', description: 'Jobs currently assigned to you.' },
  '/engineer/history': { title: 'Job History', description: 'Resolved and closed tickets assigned to you.' },
  '/engineer/performance': { title: 'Performance', description: 'Your personal KPIs and SLA compliance.' },
  '/engineer/profile': { title: 'Profile', description: 'Your personal details and account preferences.' },
  '/engineer/settings/profile': { title: 'Profile & Branding', description: 'Manage your personal details.' },
  '/engineer/settings/security': { title: 'Security & MFA', description: 'Manage security settings and multi-factor authentication.' },
  '/engineer/sdfa': { title: 'SDFA Access', description: 'Search and manage subscribers.' },
  '/engineer/data-capture': { title: 'Data Capture', description: 'Capture new customer details.' },
  '/engineer/green': { title: 'Project Green', description: 'Customer prospect leads.' },
  '/engineer/today-report': { title: "Today's Report", description: 'Jobs resolved today, materials summary, and distance.' },
};

export default function EngineerLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(location.pathname.startsWith('/engineer/settings'));
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [userInfo, setUserInfo] = useState({ name: 'Loading...', email: '', role: 'engineer' });
  const [modulesConfig, setModulesConfig] = useState([]);
  const [enabledModules, setEnabledModules] = useState([]);
  const [planModules, setPlanModules] = useState(null);
  const [tenant, setTenant] = useState(() => {
    try {
      const cached = localStorage.getItem('tenant_branding');
      if (cached) return JSON.parse(cached);
    } catch (e) { /* ignore */ }
    return { company_name: 'NOC Platform', logo_url: null };
  });

  const { isDark, toggleTheme } = useTheme();
  const token = localStorage.getItem('token');
  const { isOffline, browserOffline, retryCheck } = useOffline();

  const [forceShiftDate, setForceShiftDate] = useState(null);

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;

    const forceLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('tenant_branding');
      localStorage.removeItem('avatar');
      localStorage.removeItem('nav_access_v2');
      localStorage.removeItem('user_info_cache');
      cacheShiftActive(false);
      window.location.href = '/';
    };

    const stopTracking = () => {
      try { sessionStorage.removeItem('loc_tracking'); } catch { /* ignore */ }
      if (window.__engWatchId && navigator.geolocation) {
        navigator.geolocation.clearWatch(window.__engWatchId);
        window.__engWatchId = null;
      }
      fetch(`${API_URL}/engineer/location/stop`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => { });
    };

    const startTracking = () => {
      if (window.__engWatchId) return;
      if (!navigator.geolocation) return;
      try { sessionStorage.setItem('loc_tracking', '1'); } catch { /* ignore */ }

      const send = (pos) => {
        fetch(`${API_URL}/engineer/location`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy_m: pos.coords.accuracy,
            is_tracking: true,
          }),
        }).catch(() => { });
      };

      navigator.geolocation.getCurrentPosition(
        send, () => { }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 5000 }
      );
      window.__engWatchId = navigator.geolocation.watchPosition(
        send, () => { }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      );
    };

    const fetchProfile = async () => {
      try {
        const res = await fetch(`${API_URL}/engineer/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cancelled) return;

        if (res.status === 401 || res.status === 403) {
          forceLogout();
          return;
        }
        if (res.ok) {
          const data = await res.json();
          const locked = data.force_shift_locked === true;
          const techStatus = (data.status || '').toLowerCase();
          const shiftActive = data.shift_active === true;

          cacheShiftActive(shiftActive && !locked);

          if (techStatus === 'offline') {
            stopTracking();
            forceLogout();
            return;
          }

          setForceShiftDate(data.force_shift_date || null);

          if (locked) {
            stopTracking();
          } else if (shiftActive) {
            startTracking();
          } else {
            stopTracking();
          }
        }
      } catch { /* network error — ignore */ }
    };

    fetchProfile();
    const interval = setInterval(fetchProfile, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [token]);

  useEffect(() => {
    const check = () => {
      const now = new Date();
      if (isAfterCutoff(now, forceShiftDate)) {
        endShift();
        broadcastShiftEnded();
        cacheShiftActive(false);
        const token = localStorage.getItem('token');
        if (token) {
          fetch(`${API_URL}/engineer/location/stop`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => { });
        }
      }
    };
    check();
    const interval = setInterval(check, 60_000);
    return () => clearInterval(interval);
  }, [forceShiftDate]);

  useEffect(() => {
    const fetchTenant = async () => {
      try {
        const res = await fetch(`${API_URL}/tenants/me`, {
          headers: { Authorization: `Bearer ${token}` },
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
      } catch (err) { /* ignore */ }
    };
    if (token) fetchTenant();
  }, [token]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch(`${API_URL}/engineer/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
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
      } catch (err) { /* ignore */ }
    };
    if (token) fetchProfile();
  }, [token]);

  useEffect(() => {
    const handler = () => setAvatar(localStorage.getItem('avatar'));
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const wasInSettingsRef = useRef(location.pathname.startsWith('/engineer/settings'));
  useEffect(() => {
    const inSettings = location.pathname.startsWith('/engineer/settings');
    if (inSettings && !wasInSettingsRef.current) setSettingsMenuOpen(true);
    wasInSettingsRef.current = inSettings;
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
      cacheShiftActive(false);
      try { sessionStorage.removeItem('nav_open_groups_v2'); } catch { /* ignore */ }
      navigate(lastTenant ? `/?tenant=${lastTenant}` : '/');
    }
  }, [navigate, token]);

  const { showWarning, countdown, abortLogout } = useAutoLogout(handleLogout);

  const allEngineerNav = useMemo(() => [
    { name: 'Dashboard', path: '/engineer', icon: <Home size={20} />, module: 'dashboard' },
    { name: 'My Jobs', path: '/engineer/jobs', icon: <ListTodo size={20} />, module: 'jobs' },
    { name: 'History', path: '/engineer/history', icon: <History size={20} />, module: 'job-archive' },
    { name: "Today's Report", path: '/engineer/today-report', icon: <FileText size={20} />, module: 'job-archive' },
    { name: 'Performance', path: '/engineer/performance', icon: <TrendingUp size={20} />, module: 'performance' },
    { name: 'SDFA Access', path: '/engineer/sdfa', icon: <Search size={20} />, module: 'sdfa' },
    { name: 'Data Capture', path: '/engineer/data-capture', icon: <ClipboardList size={20} />, module: 'data-capture' },
    { name: 'Project Green', path: '/engineer/green', icon: <Leaf size={20} />, module: 'green' },
    {
      name: 'Settings',
      icon: <Settings size={20} />,
      isSettingsDropdown: true,
      isOpen: settingsMenuOpen,
      toggle: () => setSettingsMenuOpen(v => !v),
      module: 'settings',
      subItems: [
        { name: 'Profile', path: '/engineer/settings/profile' },
        { name: 'Security & MFA', path: '/engineer/settings/security' },
      ],
    },
  ], [settingsMenuOpen]);

  const engineerNav = useMemo(() => {
    const hasConfig = modulesConfig.length > 0;
    return allEngineerNav
      .filter((item) => {
        if (!hasConfig) return true;
        return enabledModules.includes(item.module);
      })
      .filter((item) => !planModules || planModules.length === 0 || planModules.includes(item.module));
  }, [allEngineerNav, modulesConfig, enabledModules, planModules]);

  const settingsAllowed = useMemo(() => {
    const hasConfig = modulesConfig.length > 0;
    if (!hasConfig) return true;
    return enabledModules.includes('settings');
  }, [modulesConfig, enabledModules]);

  const sdfaEnabled = useMemo(() => {
    const hasConfig = modulesConfig.length > 0;
    if (!hasConfig) return true;
    const enabled = enabledModules.includes('sdfa');
    const planOk = !planModules || planModules.length === 0 || planModules.includes('sdfa');
    return enabled && planOk;
  }, [modulesConfig, enabledModules, planModules]);

  const engineerMobileNav = useMemo(() => {
    const base = [
      { name: 'Home', path: '/engineer', icon: <Home size={22} /> },
      { name: 'Jobs', path: '/engineer/jobs', icon: <ListTodo size={22} /> },
      { name: 'History', path: '/engineer/history', icon: <History size={22} /> },
    ];
    if (sdfaEnabled) {
      base.push({ name: 'SDFA', path: '/engineer/sdfa', icon: <Search size={22} /> });
    } else {
      base.push({ name: 'Profile', path: '/engineer/settings/profile', icon: <UserCircle size={22} /> });
    }
    return base;
  }, [sdfaEnabled]);

  const currentPage = useMemo(() => {
    const meta = ROUTE_META[location.pathname];
    if (meta) return meta;
    for (const item of engineerNav) {
      if (item.path === location.pathname) return { title: item.name, description: '' };
      if (item.subItems) {
        const sub = item.subItems.find(s => s.path === location.pathname);
        if (sub) return { title: sub.name, description: '' };
      }
    }
    return { title: 'Field Engineer Workspace', description: 'Manage your jobs and performance.' };
  }, [location.pathname, engineerNav]);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-white">
      {/* Offline banner in normal document flow — pushes header down instead of covering it */}
      <OfflineBanner isOffline={isOffline} browserOffline={browserOffline} onRetry={retryCheck} />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 border-r transform transition-transform duration-200 ease-in-out overflow-y-auto flex-shrink-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} bg-white border-slate-200 shadow-sm dark:bg-slate-800 dark:border-slate-700`}>
          <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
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
            {engineerNav.length === 0 && modulesConfig.length > 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <ShieldOff size={20} className="mx-auto mb-2 text-slate-400" />
                No modules are enabled for your workspace.
              </div>
            ) : (
              engineerNav.map((item) => {
                if (item.isSettingsDropdown) {
                  return (
                    <div key={item.name} className="pt-1">
                      <button
                        onClick={item.toggle}
                        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${location.pathname.startsWith('/engineer/settings') ? 'text-white shadow-md' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700'}`}
                        style={location.pathname.startsWith('/engineer/settings') ? { backgroundColor: 'var(--tenant-primary)' } : {}}
                      >
                        <div className="flex items-center gap-3">{item.icon}<span>{item.name}</span></div>
                        <ChevronDown size={16} className={`transition-transform duration-200 ${item.isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {item.isOpen && (
                        <div className="mt-1 ml-4 pl-4 border-l-2 border-slate-200 dark:border-slate-700 space-y-1">
                          {item.subItems.map(sub => (
                            <button
                              key={sub.name}
                              onClick={() => { navigate(sub.path); setSidebarOpen(false); }}
                              className={`w-full text-left px-4 py-2 rounded-lg transition-colors text-sm ${location.pathname === sub.path ? 'font-bold' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700'}`}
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
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${location.pathname === item.path ? 'text-white shadow-md' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700'}`}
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
          <header className="h-16 border-b flex items-center justify-between px-4 md:px-8 bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700 shrink-0">
            <div className="flex items-center gap-4 min-w-0">
              <button className="md:hidden flex-shrink-0" onClick={() => setSidebarOpen(true)}>
                <Menu size={24} />
              </button>
              <div className="hidden md:block min-w-0">
                <h1 className="text-base md:text-lg font-bold text-slate-900 dark:text-white leading-tight truncate">
                  {currentPage.title}
                </h1>
                {currentPage.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {currentPage.description}
                  </p>
                )}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white md:hidden truncate">
                {currentPage.title}
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-4 shrink-0">
              <button
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-700 text-yellow-400' : 'hover:bg-slate-200'}`}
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
                      E
                    </div>
                  )}
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl shadow-xl z-50 overflow-hidden border bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700">
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{userInfo.name}</p>
                      <p className="text-xs text-slate-500 truncate">{userInfo.email}</p>
                    </div>
                    {settingsAllowed && (
                      <button onClick={() => navigate('/engineer/settings/profile')}
                        className="w-full text-left px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2">
                        <UserCircle size={16} /> Profile
                      </button>
                    )}
                    <button onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2">
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 md:p-6 overflow-y-auto bg-slate-100 dark:bg-slate-900 pb-24 md:pb-6">
            {children}
          </main>

          <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 dark:bg-slate-800 dark:border-slate-700 flex justify-around items-center h-16 z-30">
            {engineerMobileNav.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <button
                  key={item.name}
                  onClick={() => navigate(item.path)}
                  className="flex flex-col items-center justify-center gap-1 flex-1 h-full"
                  style={isActive ? { color: 'var(--tenant-primary)' } : { color: '#9CA3AF' }}
                >
                  {item.icon}
                  <span className="text-[10px] font-medium">{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {showWarning && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-700">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-8 h-8 text-orange-500" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Session Expiring</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                You'll be logged out automatically in{' '}
                <span className="font-bold text-orange-500">{countdown}</span>{' '}
                {countdown === 1 ? 'second' : 'seconds'} due to inactivity.
              </p>
              <div className="flex gap-3">
                <button onClick={abortLogout}
                  className="flex-1 text-white py-2.5 rounded-xl font-bold transition"
                  style={{ backgroundColor: 'var(--tenant-primary)' }}>
                  Stay Logged In
                </button>
                <button onClick={handleLogout}
                  className="flex-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-900 dark:text-white py-2.5 rounded-xl font-bold transition">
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
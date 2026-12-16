import { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Users2, Wrench, LogOut, Moon, Sun, UserCircle, Menu, X, BarChart2, Building,
  FileText, Settings, AlertTriangle, TrendingUp, UserCog, ChevronDown, LifeBuoy, Boxes,
} from 'lucide-react';
import { ThemeContext } from './ThemeContext';
import { useAutoLogout } from './useAutoLogout';
import { getRoutesForModule, isKnownPath } from './config/knownRoutes';
import { useTerminology } from './TerminologyContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const NAV_CACHE_KEY = 'nav_access';

// Paths that require Enterprise tier
const ENTERPRISE_PATHS = new Set(['/performance/engineers', '/performance/teams']);

// Colour variables always carry a fallback, so nothing renders unstyled before the tenant theme loads
const PRIMARY = 'var(--tenant-primary, #2563EB)';

const DEFAULT_TENANT = {
  company_name: 'NOC Platform', logo_url: null,
  primary_color: '#2563EB', secondary_color: '#1E40AF', accent_color: '#EAB308',
  bg_color: '#F9F9F9', alt_bg_color: '#FFFFFF', card_bg_color: '#FFFFFF',
  heading_color: '#1A1A2E', body_text_color: '#444444', muted_text_color: '#687280',
};

const TENANT_CSS_VARS = {
  '--tenant-primary': 'primary_color',
  '--tenant-secondary': 'secondary_color',
  '--tenant-accent': 'accent_color',
  '--tenant-bg': 'bg_color',
  '--tenant-alt-bg': 'alt_bg_color',
  '--tenant-card-bg': 'card_bg_color',
  '--tenant-heading': 'heading_color',
  '--tenant-body': 'body_text_color',
  '--tenant-muted': 'muted_text_color',
};

// Nothing loaded (or the request failed): show the default menu
const EMPTY_ACCESS = { modulesConfig: [], enabledModules: [], customModules: [], planTier: null, planModules: null };

/* ---------- static metadata ---------- */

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

/* ---------- helpers ---------- */

const readJSON = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || null;
  } catch (e) {
    return null;
  }
};

const normalizeTenant = (data = {}) =>
  Object.fromEntries(Object.keys(DEFAULT_TENANT).map((k) => [k, data[k] || DEFAULT_TENANT[k]]));

const applyTenantTheme = (tenant) => {
  const root = document.documentElement;
  Object.entries(TENANT_CSS_VARS).forEach(([cssVar, key]) => root.style.setProperty(cssVar, tenant[key]));
};

// Turns the tenant response into the small object that decides which menu items exist
const parseAccess = (data) => {
  const customCfg = data.custom_profile?.modules_config;
  const industryModules = data.industry_profile?.enabled_modules;
  let modulesConfig = [];
  const enabledModules = [];

  if (Array.isArray(customCfg) && customCfg.length > 0) {
    modulesConfig = customCfg;
    customCfg.filter((m) => m.enabled).forEach((m) => enabledModules.push(m.key));
  } else if (Array.isArray(industryModules) && industryModules.length > 0) {
    industryModules.forEach((m) => enabledModules.push(m));
  }
  if (industryModules?.includes('teams') && !enabledModules.includes('teams')) enabledModules.push('teams');

  return {
    modulesConfig,
    enabledModules,
    customModules: data.custom_modules || [],
    planTier: data.subscription_plan?.key || null,
    planModules: data.subscription_plan?.allowed_modules || null,
  };
};

const isPathActive = (pathname, path) => !!path && (pathname === path || pathname.startsWith(`${path}/`));

const buildNav = (t, access) => {
  const { modulesConfig, enabledModules, customModules, planTier } = access;
  const MODULE_META = getModuleMeta(t);
  const ROUTE_META = getRouteMeta(t);

  const customMeta = {};
  customModules.forEach((cm) => {
    customMeta[cm.key] = { name: cm.label, icon: <Boxes size={20} />, defaultDesc: `${cm.label} module`, custom: true };
  });
  const allMeta = { ...MODULE_META, ...customMeta };

  let navItems;

  if (modulesConfig.length > 0) {
    navItems = modulesConfig
      .filter((m) => m.enabled)
      .map((m) => {
        const meta = allMeta[m.key];
        if (!meta) return null;

        const customName = m.custom_name || meta.name;
        let finalPath = meta.custom ? `/custom/${m.key}` : getRoutesForModule(m.key)[0]?.path || '/dashboard';
        if (m.key === 'teams' || m.custom_name?.toLowerCase() === 'teams') finalPath = '/teams';

        const submenu = (m.submenu || [])
          .filter((s) => s.enabled !== false && isKnownPath(s.path))
          .map((s) => {
            const routeMeta = ROUTE_META[s.path] || { title: '', desc: '' };
            return {
              name: s.title || s.name || routeMeta.title || 'Untitled',
              path: s.path,
              description: s.description || routeMeta.desc || meta.defaultDesc,
            };
          });

        if (submenu.length > 0) return { name: customName, icon: meta.icon, module: m.key, subModules: submenu };
        return { name: customName, path: finalPath, icon: meta.icon, module: m.key, title: customName, description: meta.defaultDesc };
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
        ],
      },
      { name: t('engineers', 'Engineers'), path: '/admin', icon: <Users size={20} />, module: 'engineers', title: t('engineers', 'Engineers'), description: `Manage field ${t('engineers', 'engineers')} and assignments.` },
      {
        name: `${t('dispatcher', 'Dispatcher')} Mgmt`, icon: <UserCog size={20} />, module: 'dispatchers', subModules: [
          { name: t('dispatcher', 'Dispatchers'), path: '/dispatchers', description: `Manage ${t('dispatcher', 'dispatcher')} accounts.` },
          { name: `${t('dispatcher', 'Dispatcher')} Activity`, path: '/dispatcher-activity', description: `Monitor ${t('dispatcher', 'dispatcher')} actions.` },
        ],
      },
      { name: 'Analytics', path: '/analytics', icon: <BarChart2 size={20} />, module: 'analytics', title: 'Analytics', description: 'View platform analytics and metrics.' },
      {
        name: 'Performance', icon: <TrendingUp size={20} />, module: 'performance', subModules: [
          { name: 'General', path: '/performance/general', description: 'Platform analytics at a glance.' },
          { name: 'Engineers KPI', path: '/performance/engineers', description: 'Individual engineer performance metrics.' },
          { name: 'Team KPI', path: '/performance/teams', description: 'Team performance metrics.' },
        ],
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
        ],
      },
    ];
  }

  // Nest Teams under Engineers when the module is on
  if (enabledModules.includes('teams')) {
    navItems = navItems
      .filter((item) => item.module !== 'teams')
      .map((item) => {
        if (item.module !== 'engineers') return item;
        const { path, description, ...rest } = item;
        const subModules = item.subModules ? [...item.subModules] : [{ name: item.name, path, description }];
        if (!subModules.some((s) => s.path === '/teams')) {
          subModules.push({ name: 'Teams', path: '/teams', description: 'Group Field Technicians into teams for dispatch.' });
        }
        return { ...rest, subModules };
      });
  }

  // Hide Enterprise-only submenus for other tiers
  if ((planTier || 'starter').toLowerCase() !== 'enterprise') {
    navItems = navItems
      .map((item) => {
        if (!item.subModules) return item;
        const filtered = item.subModules.filter((sub) => !ENTERPRISE_PATHS.has(sub.path));
        return filtered.length === 0 ? null : { ...item, subModules: filtered };
      })
      .filter(Boolean);
  }

  return navItems;
};

/* ---------- component ---------- */

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useTerminology();
  const token = localStorage.getItem('token');

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [userInfo, setUserInfo] = useState({ name: '', email: '' });
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') !== 'light');

  // Cached tenant branding and menu access, so a refresh paints the right sidebar immediately.
  // Other pages save partial branding, so it is merged over the defaults.
  const [tenant, setTenant] = useState(() => normalizeTenant(readJSON('tenant_branding') || {}));
  const [access, setAccess] = useState(() => readJSON(NAV_CACHE_KEY));

  const profileMenuRef = useRef(null);

  /* Theme: applied before paint, so there is no light-to-dark flash */
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  /* Tenant colours: applied before paint, from the cache first and then from the server */
  useLayoutEffect(() => {
    applyTenantTheme(tenant);
  }, [tenant]);

  const toggleTheme = useCallback(() => setIsDark((v) => !v), []);
  const themeValue = useMemo(() => ({ isDark, toggleTheme }), [isDark, toggleTheme]);

  const handleLogout = useCallback(async () => {
    try {
      if (token) await fetch(`${API_URL}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    } catch (err) {
      console.error(err);
    } finally {
      const lastTenant = localStorage.getItem('last_tenant_id');
      localStorage.removeItem('token');
      localStorage.removeItem('tenant_branding');
      localStorage.removeItem('avatar');
      localStorage.removeItem(NAV_CACHE_KEY);
      navigate(lastTenant ? `/?tenant=${lastTenant}` : '/');
    }
  }, [navigate, token]);

  const { showWarning, countdown, abortLogout } = useAutoLogout(handleLogout);

  /* Tenant + menu access */
  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/tenants/me`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (cancelled) return;

        const nextTenant = normalizeTenant(data);
        setTenant(nextTenant);
        localStorage.setItem('tenant_branding', JSON.stringify(nextTenant));

        const nextAccess = parseAccess(data);
        setAccess(nextAccess);
        localStorage.setItem(NAV_CACHE_KEY, JSON.stringify(nextAccess));
      } catch (err) {
        console.error('Failed to load tenant:', err);
        // Never leave the sidebar waiting forever: fall back to the cached or default menu
        if (!cancelled) setAccess((prev) => prev ?? EMPTY_ACCESS);
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  /* Current user */
  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.status === 401) return handleLogout(); // expired session: go back to sign-in
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;

        const name = data.full_name || data.email || 'User';
        const email = data.email || '';
        setUserInfo((prev) => (prev.name === name && prev.email === email ? prev : { name, email }));

        if (data.avatar_url) {
          setAvatar(data.avatar_url);
          localStorage.setItem('avatar', data.avatar_url);
        } else {
          setAvatar(null);
          localStorage.removeItem('avatar');
        }
      } catch (err) {
        console.error('Failed to load user:', err);
      }
    })();
    return () => { cancelled = true; };
  }, [pathname, token, handleLogout]);

  /* The profile page announces a new picture with a storage event, so no polling is needed */
  useEffect(() => {
    const sync = () => setAvatar(localStorage.getItem('avatar'));
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  /* The menu: built once per change instead of on every render */
  const nav = useMemo(() => {
    if (!access) return [];
    const { enabledModules, planModules } = access;
    return buildNav(t, access)
      .filter((item) => enabledModules.length === 0 || enabledModules.includes(item.module))
      .filter((item) => !planModules || planModules.includes(item.module));
  }, [access, t]);

  const currentPage = useMemo(() => {
    for (const item of nav) {
      if (isPathActive(pathname, item.path)) {
        return { title: item.title || item.name || 'Dashboard', description: item.description || '' };
      }
      const sub = item.subModules?.find((s) => isPathActive(pathname, s.path));
      if (sub) return { title: sub.title || sub.name || 'Page', description: sub.description || '' };
    }
    const routeMeta = getRouteMeta(t)[pathname];
    if (routeMeta) return { title: routeMeta.title, description: routeMeta.desc };
    return { title: 'Dashboard', description: 'Network Operations Platform' };
  }, [pathname, nav, t]);

  /* Navigating: close the mobile drawer and the profile menu, and re-open the group you landed in */
  useEffect(() => {
    setSidebarOpen(false);
    setShowProfileMenu(false);
    const group = nav.find((item) => item.subModules?.some((s) => isPathActive(pathname, s.path)));
    if (group) {
      const key = group.module || group.name;
      setOpenGroups((prev) => {
        if (prev[key] === undefined) return prev;
        const { [key]: _removed, ...rest } = prev;
        return rest;
      });
    }
  }, [pathname, nav]);

  /* Close the profile menu on outside click or Escape */
  useEffect(() => {
    if (!showProfileMenu) return undefined;
    const onDown = (e) => profileMenuRef.current && !profileMenuRef.current.contains(e.target) && setShowProfileMenu(false);
    const onKey = (e) => e.key === 'Escape' && setShowProfileMenu(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showProfileMenu]);

  /* Stop the page scrolling behind the mobile drawer */
  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [sidebarOpen]);

  const toggleGroup = useCallback((key, currentlyOpen) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !currentlyOpen }));
  }, []);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  return (
    <ThemeContext.Provider value={themeValue}>
      <div className="flex h-screen overflow-hidden bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
        {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={closeSidebar} aria-hidden="true" />}

        <aside
          aria-label="Main navigation"
          className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 transform flex-col border-r border-gray-200 bg-white shadow-sm transition-transform duration-200 ease-in-out dark:border-gray-700 dark:bg-gray-800 md:static ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          }`}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700">
            <div className="flex min-w-0 items-center gap-3">
              {tenant.logo_url ? (
                <img src={tenant.logo_url} alt={tenant.company_name} className="h-9 w-9 shrink-0 rounded-lg object-contain" />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: PRIMARY }}>
                  <span className="text-sm font-bold text-white">{(tenant.company_name || 'N').charAt(0).toUpperCase()}</span>
                </div>
              )}
              <h1 className="truncate text-sm font-black tracking-wider" style={{ color: PRIMARY }}>
                {(tenant.company_name || 'NOC PLATFORM').toUpperCase()}
              </h1>
            </div>
            <button className="shrink-0 rounded-lg p-1 hover:bg-gray-100 dark:hover:bg-gray-700 md:hidden" onClick={closeSidebar} aria-label="Close menu">
              <X size={20} />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-4">
            {!access ? (
              <SidebarSkeleton />
            ) : (
              nav.map((item) => {
                if (item.subModules) {
                  const key = item.module || item.name;
                  const hasActiveChild = item.subModules.some((s) => isPathActive(pathname, s.path));
                  const isOpen = openGroups[key] ?? hasActiveChild;
                  return (
                    <NavGroup
                      key={key}
                      groupKey={key}
                      item={item}
                      pathname={pathname}
                      isOpen={isOpen}
                      isActive={hasActiveChild}
                      onToggle={toggleGroup}
                    />
                  );
                }
                return <NavLeaf key={item.path || item.name} item={item} active={isPathActive(pathname, item.path)} />;
              })
            )}
          </nav>
        </aside>

        <div className="flex h-full min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 dark:border-gray-700 dark:bg-gray-800 md:px-8">
            <div className="flex min-w-0 items-center gap-4">
              <button className="shrink-0 rounded-lg p-1 hover:bg-gray-100 dark:hover:bg-gray-700 md:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
                <Menu size={24} />
              </button>
              <div className="hidden min-w-0 md:block">
                <h1 className="truncate text-base font-bold leading-tight text-gray-900 dark:text-white md:text-lg">{currentPage.title}</h1>
                {currentPage.description && <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">{currentPage.description}</p>}
              </div>
              <div className="truncate text-sm font-bold text-gray-900 dark:text-white md:hidden">{currentPage.title}</div>
            </div>

            <div className="flex shrink-0 items-center gap-2 md:gap-4">
              <button
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className={`rounded-full p-2 transition-colors ${isDark ? 'text-yellow-400 hover:bg-gray-700' : 'hover:bg-gray-200'}`}
                style={!isDark ? { color: PRIMARY } : undefined}
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>

              <div className="relative" ref={profileMenuRef}>
                <button
                  onClick={() => setShowProfileMenu((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={showProfileMenu}
                  aria-label="Account menu"
                  className="flex items-center gap-2 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  {avatar ? (
                    <img src={avatar} alt="Profile" className="h-9 w-9 rounded-full border-2 object-cover shadow-lg md:h-10 md:w-10" style={{ borderColor: PRIMARY }} />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full font-bold text-white shadow-lg md:h-10 md:w-10" style={{ backgroundColor: PRIMARY }}>
                      {(userInfo.name || 'A').charAt(0).toUpperCase()}
                    </div>
                  )}
                </button>

                {showProfileMenu && (
                  <div role="menu" className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800">
                    <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-700">
                      <p className="truncate text-sm font-bold text-gray-900 dark:text-white">{userInfo.name || 'Account'}</p>
                      <p className="truncate text-xs text-gray-500">{userInfo.email}</p>
                    </div>
                    <Link to="/settings/profile" role="menuitem" className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">
                      <UserCircle size={16} /> Profile
                    </Link>
                    <button role="menuitem" onClick={handleLogout} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto bg-gray-100 p-4 dark:bg-gray-900 md:p-6">{children}</main>
        </div>
      </div>

      {showWarning && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
          <div role="alertdialog" aria-modal="true" aria-labelledby="session-title" className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-800">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900/30">
                <AlertTriangle className="h-8 w-8 text-orange-500" />
              </div>
              <h3 id="session-title" className="mb-2 text-xl font-bold text-gray-900 dark:text-white">Session expiring</h3>
              <p className="mb-6 text-gray-600 dark:text-gray-400">
                You’ll be logged out automatically in <span className="font-bold text-orange-500">{countdown}</span> {countdown === 1 ? 'second' : 'seconds'} due to inactivity.
              </p>
              <div className="flex gap-3">
                <button onClick={abortLogout} className="flex-1 rounded-lg py-2.5 font-bold text-white transition hover:opacity-90" style={{ backgroundColor: PRIMARY }}>Stay logged in</button>
                <button onClick={handleLogout} className="flex-1 rounded-lg bg-gray-200 py-2.5 font-bold text-gray-900 transition hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600">Log out now</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ThemeContext.Provider>
  );
}

/* ---------- sidebar pieces (defined outside the layout so they never remount) ---------- */

const ITEM_BASE = 'flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';
const ITEM_ACTIVE = 'text-white shadow-md';
const ITEM_IDLE = 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700';

function NavLeaf({ item, active }) {
  return (
    <Link
      to={item.path}
      aria-current={active ? 'page' : undefined}
      className={`${ITEM_BASE} ${active ? ITEM_ACTIVE : ITEM_IDLE}`}
      style={active ? { backgroundColor: PRIMARY } : undefined}
    >
      {item.icon}
      <span className="truncate">{item.name}</span>
    </Link>
  );
}

function NavGroup({ groupKey, item, pathname, isOpen, isActive, onToggle }) {
  const panelId = `nav-group-${groupKey}`;
  return (
    <div className="pt-1">
      <button
        onClick={() => onToggle(groupKey, isOpen)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className={`${ITEM_BASE} justify-between ${isActive ? ITEM_ACTIVE : ITEM_IDLE}`}
        style={isActive ? { backgroundColor: PRIMARY } : undefined}
      >
        <span className="flex min-w-0 items-center gap-3">
          {item.icon}
          <span className="truncate">{item.name}</span>
        </span>
        <ChevronDown size={16} className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div id={panelId} className="ml-4 mt-1 space-y-1 border-l-2 border-gray-200 pl-4 dark:border-gray-700">
          {item.subModules.map((sub) => {
            const active = isPathActive(pathname, sub.path);
            return (
              <Link
                key={sub.path}
                to={sub.path}
                aria-current={active ? 'page' : undefined}
                className={`block rounded-lg px-4 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  active ? 'font-bold' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white'
                }`}
                style={active ? { color: PRIMARY } : undefined}
              >
                {sub.name}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SidebarSkeleton() {
  return (
    <div className="animate-pulse space-y-2" aria-busy="true" aria-label="Loading menu">
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-2.5">
          <div className="h-5 w-5 rounded bg-gray-200 dark:bg-gray-700" />
          <div className="h-3.5 flex-1 rounded bg-gray-200 dark:bg-gray-700" style={{ maxWidth: `${55 + ((i * 17) % 35)}%` }} />
        </div>
      ))}
    </div>
  );
}

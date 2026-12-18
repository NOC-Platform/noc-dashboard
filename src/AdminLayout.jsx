import { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Users2, Wrench, LogOut, Moon, Sun, UserCircle, Menu, X,
  BarChart2, Building, FileText, Settings, AlertTriangle, TrendingUp, UserCog,
  ChevronDown, LifeBuoy, Boxes, Archive, MapPin,
} from 'lucide-react';
import { useTheme } from './ThemeContext';
import { useAutoLogout } from './useAutoLogout';
import { getRoutesForModule, isKnownPath } from './config/knownRoutes';
import { useTerminology } from './TerminologyContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const ACCESS_CACHE_KEY = 'nav_access_v2';
const OPEN_GROUPS_KEY = 'nav_open_groups_v2';
const TENANT_CACHE_KEY = 'tenant_branding';

const ENTERPRISE_PATHS = new Set(['/performance/engineers', '/performance/teams']);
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

const EMPTY_ACCESS = {
  modulesConfig: [], enabledModules: [], customModules: [],
  planTier: null, planModules: null,
};

/* ---------- static metadata ---------- */

const getModuleMeta = (t) => ({
  dashboard: { name: t('dashboard', 'Dashboard'), icon: <LayoutDashboard size={20} />, defaultDesc: 'Real-time snapshot of your network operations.' },
  jobs: { name: 'Site Jobs', icon: <Wrench size={20} />, defaultDesc: `Manage ${t('tickets', 'tickets')}, alerts, and assignments.` },
  'job-archive': { name: 'Job Archive', icon: <Archive size={20} />, defaultDesc: 'Pending holds and closed jobs.' },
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
  map: { name: 'Live Map', icon: <MapPin size={20} />, defaultDesc: 'See engineers in real time on the map.' },
});

const getRouteMeta = (t) => ({
  '/dashboard': { title: t('dashboard', 'Dashboard'), desc: 'Overview of platform health, metrics, and recent activity.' },
  '/jobs': { title: `Active ${t('jobs', 'Site Jobs')}`, desc: `Manage open ${t('tickets', 'tickets')}, alerts, and assignments.` },
  '/updated-jobs': { title: 'Updated Jobs', desc: 'Jobs actively being worked by engineers, with live timestamps.' },
  '/pending-jobs': { title: `Pending ${t('jobs', 'Site Jobs')}`, desc: `${t('jobs', 'Jobs')} waiting to be dispatched.` },
  '/closed-jobs': { title: `Closed ${t('jobs', 'Site Jobs')}`, desc: `Resolved and archived ${t('jobs', 'jobs')}.` },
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
  '/map': { title: 'Live Map', desc: 'See engineers in real time on the map.' },
  '/logs': { title: 'System Logs', desc: 'View audit logs.' },
  '/support': { title: 'Support', desc: 'Manage support tickets.' },
  '/settings/profile': { title: 'Profile & Branding', desc: 'Manage your personal details.' },
  '/settings/subscription': { title: 'Subscription', desc: 'Manage subscription plans.' },
  '/settings/security': { title: 'Security & MFA', desc: 'Manage security settings.' },
});

/* ---------- storage helpers ---------- */

const readJSON = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJSON = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
};

const normalizeTenant = (data = {}) =>
  Object.fromEntries(Object.keys(DEFAULT_TENANT).map((k) => [k, data?.[k] || DEFAULT_TENANT[k]]));

const applyTenantTheme = (tenant) => {
  const root = document.documentElement;
  for (const [cssVar, key] of Object.entries(TENANT_CSS_VARS)) {
    root.style.setProperty(cssVar, tenant[key]);
  }
};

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

  return {
    modulesConfig,
    enabledModules,
    customModules: data.custom_modules || [],
    planTier: data.subscription_plan?.key || null,
    planModules: data.subscription_plan?.allowed_modules || null,
  };
};

const accessSignature = (a) => {
  if (!a) return 'null';
  return JSON.stringify({
    m: a.modulesConfig, e: a.enabledModules, c: a.customModules,
    pt: a.planTier, pm: a.planModules,
  });
};

/* ---------- path matching ---------- */

const isPathActive = (pathname, path) => {
  if (!path) return false;
  if (pathname === path) return true;
  return pathname.startsWith(path.endsWith('/') ? path : `${path}/`);
};

const findBestActivePath = (pathname, candidates) => {
  let best = null;
  for (const c of candidates) {
    if (isPathActive(pathname, c) && (!best || c.length > best.length)) {
      best = c;
    }
  }
  return best;
};

/* ---------- nav builder ---------- */

const buildNav = (t, access) => {
  const { modulesConfig, enabledModules, customModules, planTier } = access;
  const MODULE_META = getModuleMeta(t);
  const ROUTE_META = getRouteMeta(t);

  const customMeta = {};
  customModules.forEach((cm) => {
    customMeta[cm.key] = {
      name: cm.label, icon: <Boxes size={20} />,
      defaultDesc: `${cm.label} module`, custom: true,
    };
  });
  const allMeta = { ...MODULE_META, ...customMeta };

  let navItems;

  if (modulesConfig.length > 0) {
    navItems = modulesConfig
      .filter((m) => m.enabled)
      .map((m) => {
        const meta = allMeta[m.key];
        if (!meta) return null;

        // Force Admin's "jobs" label to "Site Jobs"
        let customName = m.custom_name || meta.name;
        if (m.key === 'jobs') {
          customName = 'Site Jobs';
        }

        let finalPath = meta.custom ? `/custom/${m.key}` : getRoutesForModule(m.key)[0]?.path || '/dashboard';
        if (m.key === 'teams' || m.custom_name?.toLowerCase() === 'teams') finalPath = '/teams';

        const seen = new Set();
        let submenu = (m.submenu || [])
          .filter((s) => s.enabled !== false && isKnownPath(s.path))
          .filter((s) => {
            if (seen.has(s.path)) return false;
            seen.add(s.path);
            return true;
          })
          .map((s) => {
            const routeMeta = ROUTE_META[s.path] || { title: '', desc: '' };
            return {
              name: s.title || s.name || routeMeta.title || 'Untitled',
              path: s.path,
              description: s.description || routeMeta.desc || meta.defaultDesc,
            };
          });

        // ── FIX: Auto-inject Active Jobs + Updated Jobs under Site Jobs
        //    if the tenant has the jobs module enabled but no explicit submenus
        if (m.key === 'jobs' && submenu.length === 0) {
          submenu = [
            {
              name: 'Active Site Jobs',
              path: '/jobs',
              description: `Manage open ${t('tickets', 'tickets')}, alerts, and assignments.`,
            },
            {
              name: 'Updated Jobs',
              path: '/updated-jobs',
              description: 'Jobs actively being worked by engineers, with live timestamps.',
            },
          ];
        }

        if (submenu.length > 0) {
          return { name: customName, icon: meta.icon, module: m.key, subModules: submenu };
        }
        return {
          name: customName, path: finalPath, icon: meta.icon, module: m.key,
          title: customName, description: meta.defaultDesc,
        };
      })
      .filter(Boolean);
      
  } else {
    navItems = [
      { name: t('dashboard', 'Dashboard'), path: '/dashboard', icon: <LayoutDashboard size={20} />, module: 'dashboard', title: t('dashboard', 'Dashboard'), description: 'Overview of platform health, metrics, and recent activity.' },
      {
        name: 'Site Jobs', icon: <Wrench size={20} />, module: 'jobs', subModules: [
          { name: `Active Site Jobs`, path: '/jobs', description: `Manage open ${t('tickets', 'tickets')}, alerts, and assignments.` },
          { name: 'Updated Jobs', path: '/updated-jobs', description: 'Jobs actively being worked by engineers, with live timestamps.' },
        ]
      },
      {
        name: 'Job Archive', icon: <Archive size={20} />, module: 'job-archive', subModules: [
          { name: `Pending Site Jobs`, path: '/pending-jobs', description: `${t('jobs', 'Jobs')} waiting to be dispatched.` },
          { name: `Closed Site Jobs`, path: '/closed-jobs', description: `Resolved and archived ${t('jobs', 'jobs')}.` },
        ]
      },
      { name: t('engineers', 'Field Engineers'), path: '/admin', icon: <Users size={20} />, module: 'engineers', title: t('engineers', 'Field Engineers'), description: `Manage field ${t('engineers', 'engineers')} and assignments.` },
      {
        name: `NOC Dispatcher`, icon: <UserCog size={20} />, module: 'dispatchers', subModules: [
          { name: t('dispatcher', 'NOC Dispatcher'), path: '/dispatchers', description: `Manage ${t('dispatcher', 'dispatcher')} accounts.` },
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
      { name: t('customers', 'Subscribers'), path: '/customers', icon: <Building size={20} />, module: 'customers', title: t('customers', 'Subscribers'), description: `Manage ${t('customers', 'customer')} accounts and billing.` },
      { name: 'Live Map', path: '/map', icon: <MapPin size={20} />, module: 'map', title: 'Live Map', description: 'See engineers in real time on the map.' },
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

  if (enabledModules.includes('teams')) {
    navItems = navItems
      .filter((item) => item.module !== 'teams')
      .map((item) => {
        if (item.module !== 'engineers') return item;
        const { path, description, ...rest } = item;
        const subModules = item.subModules
          ? [...item.subModules]
          : [{ name: item.name, path, description }];
        if (!subModules.some((s) => s.path === '/teams')) {
          subModules.push({ name: 'Teams', path: '/teams', description: 'Group Field Technicians into teams for dispatch.' });
        }
        return { ...rest, subModules };
      });
  }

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

  const { isDark, toggleTheme } = useTheme();
  const token = localStorage.getItem('token');

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const cachedAccess = useMemo(() => readJSON(ACCESS_CACHE_KEY, null), []);
  const [access, setAccess] = useState(() => cachedAccess || EMPTY_ACCESS);
  const [accessLoaded, setAccessLoaded] = useState(() => !!cachedAccess);
  const [tenant, setTenant] = useState(() => normalizeTenant(readJSON(TENANT_CACHE_KEY) || {}));
  const [userInfo, setUserInfo] = useState(() => readJSON('user_info_cache', { name: '', email: '', role: '' }) || { name: '', email: '', role: '' });
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [openGroups, setOpenGroups] = useState(() => readJSON(OPEN_GROUPS_KEY, {}) || {});

  const profileMenuRef = useRef(null);
  const previousPathnameRef = useRef(pathname);
  const lastAccessSigRef = useRef(accessSignature(cachedAccess));

  useLayoutEffect(() => {
    applyTenantTheme(tenant);
  }, [tenant]);

  useEffect(() => {
    writeJSON(OPEN_GROUPS_KEY, openGroups);
  }, [openGroups]);

  const handleLogout = useCallback(async () => {
    try {
      if (token) {
        await fetch(`${API_URL}/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      const lastTenant = localStorage.getItem('last_tenant_id');
      localStorage.removeItem('token');
      localStorage.removeItem(TENANT_CACHE_KEY);
      localStorage.removeItem('avatar');
      localStorage.removeItem('user_info_cache');
      localStorage.removeItem(ACCESS_CACHE_KEY);
      try { sessionStorage.removeItem(OPEN_GROUPS_KEY); } catch { /* ignore */ }
      navigate(lastTenant ? `/?tenant=${lastTenant}` : '/');
    }
  }, [navigate, token]);

  const { showWarning, countdown, abortLogout } = useAutoLogout(handleLogout);

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(`${API_URL}/tenants/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (cancelled) return;

        const nextTenant = normalizeTenant(data);
        setTenant((prev) => (JSON.stringify(prev) === JSON.stringify(nextTenant) ? prev : nextTenant));
        writeJSON(TENANT_CACHE_KEY, nextTenant);

        const nextAccess = parseAccess(data);
        const sig = accessSignature(nextAccess);
        if (sig !== lastAccessSigRef.current) {
          lastAccessSigRef.current = sig;
          setAccess(nextAccess);
          writeJSON(ACCESS_CACHE_KEY, nextAccess);
        }
        setAccessLoaded(true);
      } catch (err) {
        console.error('Failed to load tenant:', err);
        if (!cancelled) setAccessLoaded(true);
      }
    })();

    return () => { cancelled = true; };
  }, [token]);

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;

    const loadUser = async () => {
      try {
        const res = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 403 || res.status === 401) {
          if (!cancelled) handleLogout();
          return;
        }
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;
        if (data.is_active === false) {
          handleLogout();
          return;
        }

        const next = {
          name: data.full_name || data.email || 'User',
          email: data.email || '',
          role: data.role || '',
        };
        setUserInfo((prev) =>
          prev.name === next.name && prev.email === next.email ? prev : next
        );
        writeJSON('user_info_cache', next);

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
    };

    loadUser();
    const interval = setInterval(() => { if (!document.hidden) loadUser(); }, 5000);
    const onProfileUpdated = () => loadUser();
    window.addEventListener('profile-updated', onProfileUpdated);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener('profile-updated', onProfileUpdated);
    };
  }, [token, handleLogout]);

  useEffect(() => {
    const sync = () => setAvatar(localStorage.getItem('avatar'));
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const nav = useMemo(() => {
    const { modulesConfig, enabledModules, planModules, planTier } = access;
    const hasConfig = modulesConfig.length > 0;
    const isEnterprise = (planTier || '').toLowerCase() === 'enterprise';

    return buildNav(t, access)
      .filter((item) => {
        if (item.module === 'map' && isEnterprise) return true;
        if (!hasConfig) return true;
        return enabledModules.includes(item.module);
      })
      .filter((item) => {
        if (item.module === 'map') return true;
        return !planModules || planModules.length === 0 || planModules.includes(item.module);
      });
  }, [access, t]);

  const settingsAllowed = useMemo(() => {
    const hasConfig = (access?.modulesConfig?.length ?? 0) > 0;
    if (!hasConfig) return true;
    return access.enabledModules.includes('settings');
  }, [access]);

  const allPaths = useMemo(() => {
    const paths = [];
    for (const item of nav) {
      if (item.path) paths.push(item.path);
      if (item.subModules) item.subModules.forEach((s) => paths.push(s.path));
    }
    return paths;
  }, [nav]);

  const activePath = useMemo(
    () => findBestActivePath(pathname, allPaths),
    [pathname, allPaths]
  );

  const currentPage = useMemo(() => {
    for (const item of nav) {
      if (item.path && item.path === activePath) {
        return { title: item.title || item.name || 'Dashboard', description: item.description || '' };
      }
      const sub = item.subModules?.find((s) => s.path === activePath);
      if (sub) return { title: sub.title || sub.name || 'Page', description: sub.description || '' };
    }
    const routeMeta = getRouteMeta(t)[pathname];
    if (routeMeta) return { title: routeMeta.title, description: routeMeta.desc };
    return { title: 'Dashboard', description: 'Network Operations Platform' };
  }, [activePath, pathname, nav, t]);

  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;
    setSidebarOpen(false);
    setShowProfileMenu(false);

    const group = nav.find((item) =>
      item.subModules?.some((s) => s.path === activePath)
    );
    if (group) {
      const key = group.module || group.name;
      setOpenGroups((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
    }
  }, [pathname, activePath, nav]);

  const lastActiveGroupRef = useRef(null);
  useEffect(() => {
    const group = nav.find((item) =>
      item.subModules?.some((s) => s.path === activePath)
    );
    const key = group?.module || group?.name || null;
    if (key !== lastActiveGroupRef.current) {
      const previous = lastActiveGroupRef.current;
      if (previous) {
        setOpenGroups((prev) => (prev[`__auto_${previous}`] === true
          ? { ...prev, [`__auto_${previous}`]: false }
          : prev));
      }
      lastActiveGroupRef.current = key;
    }
  }, [activePath, nav]);

  useEffect(() => {
    if (!showProfileMenu) return undefined;
    const onDown = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    const onKey = (e) => { if (e.key === 'Escape') setShowProfileMenu(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showProfileMenu]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [sidebarOpen]);

  const toggleGroup = useCallback((key, currentlyOpen) => {
    setOpenGroups((prev) => ({
      ...prev,
      [`__auto_${key}`]: false,
      [key]: !currentlyOpen,
    }));
  }, []);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const showSkeleton = !accessLoaded && !cachedAccess;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={closeSidebar} aria-hidden="true" />
      )}

      <aside
        aria-label="Main navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 transform flex-col border-r border-gray-200 bg-white shadow-sm transition-transform duration-200 ease-in-out dark:border-gray-700 dark:bg-gray-800 md:static ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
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
          <button
            className="shrink-0 rounded-lg p-1 hover:bg-gray-100 dark:hover:bg-gray-700 md:hidden"
            onClick={closeSidebar}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {showSkeleton ? (
            <SidebarSkeleton />
          ) : (
            nav.map((item) => {
              if (item.subModules) {
                const key = item.module || item.name;
                const isActive = item.subModules.some((s) => s.path === activePath);
                const seenActive = openGroups[`__auto_${key}`];

                if (isActive && seenActive === undefined) {
                  setOpenGroups((prev) =>
                    prev[`__auto_${key}`] !== undefined
                      ? prev
                      : { ...prev, [`__auto_${key}`]: true, [key]: true }
                  );
                }

                const isOpen =
                  openGroups[key] !== undefined
                    ? openGroups[key]
                    : isActive;

                return (
                  <NavGroup
                    key={key}
                    groupKey={key}
                    item={item}
                    activePath={activePath}
                    isOpen={isOpen}
                    isActive={isActive}
                    onToggle={toggleGroup}
                  />
                );
              }
              return (
                <NavLeaf
                  key={item.path || item.name}
                  item={item}
                  active={item.path === activePath}
                />
              );
            })
          )}
        </nav>
      </aside>

      <div className="flex h-full min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 dark:border-gray-700 dark:bg-gray-800 md:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <button
              className="shrink-0 rounded-lg p-1 hover:bg-gray-100 dark:hover:bg-gray-700 md:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={24} />
            </button>
            <div className="hidden min-w-0 md:block">
              <h1 className="truncate text-base font-bold leading-tight text-gray-900 dark:text-white md:text-lg">
                {currentPage.title}
              </h1>
              {currentPage.description && (
                <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
                  {currentPage.description}
                </p>
              )}
            </div>
            <div className="truncate text-sm font-bold text-gray-900 dark:text-white md:hidden">
              {currentPage.title}
            </div>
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
                  <img
                    src={avatar}
                    alt="Profile"
                    className="h-9 w-9 rounded-full border-2 object-cover shadow-lg md:h-10 md:w-10"
                    style={{ borderColor: PRIMARY }}
                  />
                ) : (
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-full font-bold text-white shadow-lg md:h-10 md:w-10"
                    style={{ backgroundColor: PRIMARY }}
                  >
                    {(userInfo.name || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
              </button>

              {showProfileMenu && (
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-700">
                    <p className="truncate text-sm font-bold text-gray-900 dark:text-white">
                      {userInfo.name || 'Account'}
                    </p>
                    <p className="truncate text-xs text-gray-500">{userInfo.email}</p>
                  </div>
                  {settingsAllowed && (
                    <Link
                      to="/settings/profile"
                      role="menuitem"
                      className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                      <UserCircle size={16} /> Profile
                    </Link>
                  )}
                  <button
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-gray-100 p-4 dark:bg-gray-900 md:p-6">
          {children}
        </main>
      </div>

      {showWarning && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="session-title"
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-800"
          >
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900/30">
                <AlertTriangle className="h-8 w-8 text-orange-500" />
              </div>
              <h3 id="session-title" className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
                Session expiring
              </h3>
              <p className="mb-6 text-gray-600 dark:text-gray-400">
                You'll be logged out automatically in{' '}
                <span className="font-bold text-orange-500">{countdown}</span>{' '}
                {countdown === 1 ? 'second' : 'seconds'} due to inactivity.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={abortLogout}
                  className="flex-1 rounded-lg py-2.5 font-bold text-white transition hover:opacity-90"
                  style={{ backgroundColor: PRIMARY }}
                >
                  Stay logged in
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 rounded-lg bg-gray-200 py-2.5 font-bold text-gray-900 transition hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                >
                  Log out now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- sidebar pieces ---------- */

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

function NavGroup({ groupKey, item, activePath, isOpen, isActive, onToggle }) {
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
        <div
          id={panelId}
          className="ml-4 mt-1 space-y-1 border-l-2 border-gray-200 pl-4 dark:border-gray-700"
        >
          {item.subModules.map((sub) => {
            const active = sub.path === activePath;
            return (
              <Link
                key={sub.path}
                to={sub.path}
                aria-current={active ? 'page' : undefined}
                className={`block rounded-lg px-4 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${active
                  ? 'font-bold'
                  : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white'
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
          <div
            className="h-3.5 flex-1 rounded bg-gray-200 dark:bg-gray-700"
            style={{ maxWidth: `${55 + ((i * 17) % 35)}%` }}
          />
        </div>
      ))}
    </div>
  );
}
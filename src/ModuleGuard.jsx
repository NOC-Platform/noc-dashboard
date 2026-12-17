import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import NotAuthorized from './pages/NotAuthorized';
import { KNOWN_ROUTES } from './config/knownRoutes';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const ACCESS_CACHE_KEY = 'nav_access_v2';

const readAccess = () => {
  try {
    const raw = localStorage.getItem(ACCESS_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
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

// Longest-prefix match so /dispatcher/jobs → jobs, /dispatcher → dashboard, /engineer → dashboard
const moduleForPath = (pathname) => {
  const exact = KNOWN_ROUTES.find((r) => r.path === pathname);
  if (exact) return exact.module;
  const matches = KNOWN_ROUTES
    .filter((r) => r.path !== '/' && pathname.startsWith(r.path))
    .sort((a, b) => b.path.length - a.path.length);
  return matches[0]?.module || null;
};

export default function ModuleGuard({ children }) {
  const { pathname } = useLocation();
  const [access, setAccess] = useState(() => readAccess());
  const [loading, setLoading] = useState(() => !readAccess());

  useEffect(() => {
    if (access) return;
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    axios
      .get(`${API_URL}/tenants/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (cancelled) return;
        const parsed = parseAccess(res.data || {});
        try { localStorage.setItem(ACCESS_CACHE_KEY, JSON.stringify(parsed)); } catch { /* ignore */ }
        setAccess(parsed);
      })
      .catch(() => {
        if (!cancelled) setAccess(null);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [access]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-500">
        Checking access…
      </div>
    );
  }

  if (!access) return children;

  const { modulesConfig, enabledModules, planModules } = access;
  const hasConfig = Array.isArray(modulesConfig) && modulesConfig.length > 0;
  const moduleKey = moduleForPath(pathname);

  if (!moduleKey) return children;

  if (hasConfig && !enabledModules.includes(moduleKey)) {
    return (
      <NotAuthorized
        reason="disabled"
        title="Module not available"
        description={`The "${moduleKey}" module is disabled for your workspace. Contact your administrator to enable it.`}
      />
    );
  }

  if (planModules && planModules.length > 0 && !planModules.includes(moduleKey)) {
    return (
      <NotAuthorized
        reason="disabled"
        title="Upgrade required"
        description={`The "${moduleKey}" module is not part of your current plan. Upgrade to access it.`}
      />
    );
  }

  return children;
}
import { useLocation } from 'react-router-dom';
import NotAuthorized from './pages/NotAuthorized';
import { KNOWN_ROUTES } from './config/knownRoutes';

const readAccess = () => {
  try {
    const raw = localStorage.getItem('nav_access_v2');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const moduleForPath = (pathname) => {
  const exact = KNOWN_ROUTES.find((r) => r.path === pathname);
  if (exact) return exact.module;
  const prefix = KNOWN_ROUTES.find((r) => pathname.startsWith(r.path) && r.path !== '/');
  return prefix?.module || null;
};

export default function ModuleGuard({ children }) {
  const { pathname } = useLocation();
  const access = readAccess();

  if (!access) return children;

  const { modulesConfig, enabledModules, planModules } = access;
  const hasConfig = Array.isArray(modulesConfig) && modulesConfig.length > 0;
  const moduleKey = moduleForPath(pathname);
  if (!moduleKey) return children;

  // Settings is always allowed (profile / password / MFA must be reachable)
  if (moduleKey === 'settings') return children;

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
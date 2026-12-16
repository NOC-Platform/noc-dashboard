import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

// Map of route paths → the module that owns them
const ROUTE_TO_MODULE = {
  '/jobs': 'jobs',
  '/pending-jobs': 'jobs',
  '/closed-jobs': 'jobs',
  '/admin': 'engineers',
  '/teams': 'engineers',
  '/dispatchers': 'dispatchers',
  '/dispatcher-activity': 'dispatchers',
  '/analytics': 'analytics',
  '/performance': 'performance',
  '/performance/general': 'performance',
  '/performance/engineers': 'performance',
  '/performance/teams': 'performance',
  '/sla': 'sla',
  '/customers': 'customers',
  '/logs': 'logs',
  '/support': 'support',
  '/settings/profile': 'settings',
  '/settings/security': 'settings',
  '/settings/subscription': 'settings',
};

// Routes that require the Enterprise tier (even if the module is enabled)
const ENTERPRISE_ONLY_ROUTES = [
  '/performance/engineers',
  '/performance/teams',
];

export default function PlanGuard({ children }) {
  const location = useLocation();
  const [allowed, setAllowed] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setAllowed(false);
      return;
    }

    axios.get(`${API_URL}/tenants/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        const planModules = res.data.subscription_plan?.allowed_modules;
        const tier = (res.data.subscription_plan?.key || '').toLowerCase();
        const currentPath = location.pathname;

        // 1. Enterprise-only routes — block everyone else
        if (ENTERPRISE_ONLY_ROUTES.includes(currentPath)) {
          if (tier !== 'enterprise') {
            setAllowed(false);
            return;
          }
          // Enterprise tier — pass through (module access already granted via allowed_modules)
          setAllowed(true);
          return;
        }

        // 2. Standard module gating
        if (!planModules) {
          // Backend hasn't returned plan data — fail open for backwards compatibility
          setAllowed(true);
          return;
        }

        const requiredModule = ROUTE_TO_MODULE[currentPath];
        if (!requiredModule) {
          // Route isn't gated by a module
          setAllowed(true);
          return;
        }
        setAllowed(planModules.includes(requiredModule));
      })
      .catch(() => {
        // On API error, allow (don't lock users out)
        setAllowed(true);
      });
  }, [location.pathname]);

  if (allowed === null) {
    return (
      <div className="p-8 text-gray-500 dark:text-gray-400 text-center">
        Checking plan access...
      </div>
    );
  }

  if (allowed === false) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
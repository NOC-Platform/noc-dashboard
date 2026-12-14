import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

// Map of route paths to the module that owns them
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
  '/sla': 'sla',
  '/customers': 'customers',
  '/logs': 'logs',
  '/support': 'support',
  '/settings/profile': 'settings',
  '/settings/security': 'settings',
  '/settings/subscription': 'settings',
};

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
        const requiredModule = ROUTE_TO_MODULE[location.pathname];

        if (!planModules) {
          // Backend hasn't returned plan data — fail open (allow) for backwards compatibility
          setAllowed(true);
          return;
        }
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
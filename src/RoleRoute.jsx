import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import NotAuthorized from './pages/NotAuthorized';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const ROLE_MAP = {
  admin: 'admin',
  super_admin: 'admin',
  superadmin: 'admin',
  dispatcher: 'dispatcher',
  noc_dispatcher: 'dispatcher',
  engineer: 'engineer',
  technician: 'engineer',
  field_engineer: 'engineer',
};

const normalizeRole = (r) => ROLE_MAP[String(r || '').toLowerCase()] || 'unknown';

export default function RoleRoute({ allow, children }) {
  const token = localStorage.getItem('token');
  const location = useLocation();
  const [state, setState] = useState({ loading: true, role: null });

  useEffect(() => {
    if (!token) {
      setState({ loading: false, role: null });
      return;
    }
    let cancelled = false;

    const cached = (() => {
      try {
        const raw = localStorage.getItem('user_info_cache');
        if (raw) return JSON.parse(raw);
      } catch { /* ignore */ }
      return null;
    })();

    if (cached?.role) {
      setState({ loading: false, role: normalizeRole(cached.role) });
    }

    axios
      .get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (cancelled) return;
        const role = normalizeRole(res.data.role);
        try {
          const prev = cached || {};
          localStorage.setItem(
            'user_info_cache',
            JSON.stringify({
              ...prev,
              name: res.data.full_name || res.data.email || 'User',
              email: res.data.email || '',
              role,
            })
          );
        } catch { /* ignore */ }
        setState({ loading: false, role });
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, role: cached?.role ? normalizeRole(cached.role) : null });
      });

    return () => { cancelled = true; };
  }, [token, location.pathname]);

  if (!token) return <Navigate to="/" state={{ from: location }} replace />;
  if (state.loading && !state.role) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-gray-500">
        Checking permissions…
      </div>
    );
  }
  if (!state.role || !allow.includes(state.role)) {
    return (
      <NotAuthorized
        reason="role"
        title="Wrong workspace"
        description="You are signed in with a role that cannot access this area. Use the dashboard for your account."
      />
    );
  }
  return children;
}
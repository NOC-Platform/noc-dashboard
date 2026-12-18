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

const normalizeRole = (r) => {
  const key = String(r || '').trim().toLowerCase();
  return ROLE_MAP[key] || 'unknown';
};

export default function RoleRoute({ allow, children }) {
  const token = localStorage.getItem('token');
  const location = useLocation();

  // Synchronously hydrate from cache on first render to avoid flicker/race
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem('user_info_cache');
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached?.role) {
          return { loading: false, role: normalizeRole(cached.role) };
        }
      }
    } catch { /* ignore */ }
    return { loading: true, role: null };
  });

  useEffect(() => {
    if (!token) {
      setState({ loading: false, role: null });
      return;
    }
    let cancelled = false;

    axios
      .get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (cancelled) return;
        const role = normalizeRole(res.data.role);
        try {
          const prev = JSON.parse(localStorage.getItem('user_info_cache') || '{}');
          localStorage.setItem(
            'user_info_cache',
            JSON.stringify({
              ...prev,
              name: res.data.full_name || res.data.email || 'User',
              email: res.data.email || '',
              role, // Store normalized role so other components stay consistent
            })
          );
        } catch { /* ignore */ }
        setState({ loading: false, role });
      })
      .catch(() => {
        if (!cancelled) {
          setState((prev) => {
            if (prev.role) return prev;
            try {
              const raw = localStorage.getItem('user_info_cache');
              if (raw) {
                const cached = JSON.parse(raw);
                if (cached?.role) return { loading: false, role: normalizeRole(cached.role) };
              }
            } catch { /* ignore */ }
            return { loading: false, role: null };
          });
        }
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

  const allowed = (allow || []).map(normalizeRole);
  if (!state.role || !allowed.includes(state.role)) {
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
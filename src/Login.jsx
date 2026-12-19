import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Eye, EyeOff, AlertCircle, Shield, Activity, Zap, Moon, Sun, Key, AlertTriangle, WifiOff } from 'lucide-react';

const ROLE_HOME = {
  admin: '/dashboard',
  dispatcher: '/dispatcher',
  engineer: '/engineer',
  technician: '/engineer',
};

const normalizeFrontendRole = (role) => {
  const key = String(role || '').trim().toLowerCase();
  return ROLE_HOME[key] ? (key === 'technician' ? 'engineer' : key) : 'admin';
};

export default function Login() {
  const params = new URLSearchParams(window.location.search);
  const TENANT_ID = params.get('tenant');
  const PREFILLED_EMAIL = params.get('email') || '';
  const FIRST_LOGIN = params.get('first_login') === '1';

  const [email, setEmail] = useState(PREFILLED_EMAIL);
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Init tenant from cached branding → no first-frame flash
  const [tenant, setTenant] = useState(() => {
    try {
      const cached = localStorage.getItem('tenant_branding');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.company_name) return parsed;
      }
    } catch { /* ignore */ }
    return null;
  });

  const [maintenance, setMaintenance] = useState(null);
  const [checkingMaintenance, setCheckingMaintenance] = useState(true);
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') !== 'light');
  const [isOffline, setIsOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const navigate = useNavigate();

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  // Online/offline listener
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist tenant id for downstream pages
  useEffect(() => {
    if (TENANT_ID) {
      try { localStorage.setItem('last_tenant_id', TENANT_ID); } catch { /* ignore */ }
    }
  }, [TENANT_ID]);

  // Theme
  useEffect(() => {
    if (isDark) { document.documentElement.classList.add('dark'); localStorage.setItem('theme', 'dark'); }
    else { document.documentElement.classList.remove('dark'); localStorage.setItem('theme', 'light'); }
  }, [isDark]);

  // Auto-clear error
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(''), 10000);
    return () => clearTimeout(timer);
  }, [error]);

  // Fetch tenant branding (by TENANT_ID in URL)
  useEffect(() => {
    if (!TENANT_ID) {
      // Only fall back to default if nothing cached
      setTenant((prev) => prev || { company_name: 'NOC Platform', logo_url: null, login_hero_image_url: null });
      return;
    }
    (async () => {
      try {
        const res = await axios.get(`${API_URL}/tenants/public/${TENANT_ID}`);
        setTenant((prev) => {
          const next = { ...(prev || {}), ...res.data };
          try { localStorage.setItem('tenant_branding', JSON.stringify(next)); } catch { /* ignore */ }
          return next;
        });
      } catch {
        setTenant((prev) => prev || { company_name: 'NOC Platform', logo_url: null, login_hero_image_url: null });
      }
    })();
  }, [TENANT_ID]);

  // Persist branding whenever it changes
  useEffect(() => {
    if (!tenant?.company_name) return;
    try { localStorage.setItem('tenant_branding', JSON.stringify(tenant)); } catch { /* ignore */ }
  }, [tenant]);

  // Maintenance check
  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(`${API_URL}/super-admin/public/settings`);
        if (res.data.maintenance_mode) setMaintenance(res.data);
      } catch { /* ignore */ }
      finally { setCheckingMaintenance(false); }
    })();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError(''); setLoading(true);
    try {
      const loginRes = await axios.post(`${API_URL}/auth/login`, {
        email,
        password,
        mfa_code: mfaRequired ? mfaCode : null,
      });
      if (loginRes.data.mfa_required) { setMfaRequired(true); setLoading(false); return; }
      const token = loginRes.data.access_token;
      localStorage.setItem('token', token);

      const meRes = await axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      if (meRes.data.avatar_url) localStorage.setItem('avatar', meRes.data.avatar_url);
      else localStorage.removeItem('avatar');

      if (meRes.data.tenant_id) {
        try {
          const tenantRes = await axios.get(`${API_URL}/tenants/public/${meRes.data.tenant_id}`);
          const branding = {
            company_name: tenantRes.data.company_name || 'NOC Platform',
            logo_url: tenantRes.data.logo_url || null,
            primary_color: tenantRes.data.primary_color || '#2563EB',
            secondary_color: tenantRes.data.secondary_color || '#1E40AF',
            accent_color: tenantRes.data.accent_color || '#EAB308',
          };
          localStorage.setItem('tenant_branding', JSON.stringify(branding));
        } catch (err) { console.error(err); }
      }

      if (FIRST_LOGIN) {
        localStorage.setItem('first_login_email', PREFILLED_EMAIL || email);
        localStorage.setItem('first_login_tenant', TENANT_ID || '');
        window.location.href = '/set-new-password';
        return;
      }

      const rawRole = meRes.data.role || '';
      const normalizedRole = normalizeFrontendRole(rawRole);
      const fullName = meRes.data.full_name || meRes.data.name || email.split('@')[0];

      try {
        localStorage.setItem('user_info_cache', JSON.stringify({
          name: fullName,
          email: meRes.data.email || email,
          role: normalizedRole,
        }));
      } catch { /* ignore */ }

      const roleKey = String(rawRole).trim().toLowerCase();
      const destination = ROLE_HOME[roleKey] || '/dashboard';
      window.location.href = destination;
    } catch (err) {
      if (err.response?.status === 503) {
        const detail = err.response.data.detail;
        if (detail && typeof detail === 'object' && detail.code === 'MAINTENANCE') {
          setMaintenance(detail);
          return;
        }
      }
      if (err.response?.status === 403) setError(err.response.data.detail || 'Your account has been suspended.');
      else if (err.response?.status === 401) setError(err.response?.data?.detail || 'Incorrect email or password.');
      else if (!err.response) setError('Cannot reach server. Check your internet connection and try again.');
      else setError('Login failed. Please try again.');
      setLoading(false);
    }
  };

  const goForgotPassword = useCallback(() => {
    try {
      if (TENANT_ID) localStorage.setItem('last_tenant_id', TENANT_ID);
      if (tenant) localStorage.setItem('tenant_branding', JSON.stringify(tenant));
    } catch { /* ignore */ }
    const qs = new URLSearchParams();
    if (TENANT_ID) qs.set('tenant', TENANT_ID);
    if (email) qs.set('email', email);
    navigate(`/forgot-password${qs.toString() ? `?${qs.toString()}` : ''}`);
  }, [TENANT_ID, tenant, email, navigate]);

  if (checkingMaintenance) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading...</div>;
  }

  if (maintenance) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-8 text-center">
          <div className="w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-10 h-10 text-amber-500" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">{maintenance.maintenance_title}</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-6">{maintenance.maintenance_message}</p>
          <p className="text-xs text-slate-400">We apologise for the inconvenience. Please check back later.</p>
        </div>
      </div>
    );
  }

  const heading = tenant?.login_heading || 'Welcome back.';
  const subheading = tenant?.login_subheading || 'Sign in to manage alerts, dispatch engineers, and track SLAs across your network.';
  const features = (tenant?.login_features && tenant.login_features.length > 0)
    ? tenant.login_features
    : [
      { title: 'Real-time Alert Monitoring', description: 'Instant visibility on all network incidents' },
      { title: 'Intelligent Field Dispatch', description: 'Auto-assign the right engineer to each job' },
      { title: 'SLA Compliance Tracking', description: 'Never breach a customer SLA again' },
    ];

  const featureIcons = [
    <Activity className="w-4 h-4 text-white" />,
    <Zap className="w-4 h-4 text-white" />,
    <Shield className="w-4 h-4 text-white" />,
  ];

  return (
    <div className={`min-h-screen flex ${isDark ? 'bg-gray-950' : 'bg-gray-50'}`}>
      {/* Desktop left hero */}
      <div
        className={`hidden lg:flex lg:w-1/2 relative overflow-hidden ${tenant?.login_hero_image_url
          ? 'bg-slate-900'
          : 'bg-gradient-to-br from-blue-600 via-blue-700 to-cyan-700'
          }`}
        style={
          tenant?.login_hero_image_url
            ? {
              backgroundImage: `url(${tenant.login_hero_image_url})`,
              backgroundSize: 'cover',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center',
            }
            : {}
        }
      >
        {tenant?.login_hero_image_url && <div className="absolute inset-0 bg-black/30" />}

        {!tenant?.login_hero_image_url && (
          <div className="absolute inset-0 opacity-20">
            <svg width="100%" height="100%">
              <circle cx="15%" cy="20%" r="2" fill="white" className="animate-ping" style={{ animationDuration: '3s' }} />
              <circle cx="80%" cy="30%" r="2" fill="white" className="animate-ping" style={{ animationDuration: '4s' }} />
              <circle cx="25%" cy="70%" r="2" fill="white" className="animate-ping" style={{ animationDuration: '5s' }} />
              <circle cx="70%" cy="80%" r="2" fill="white" className="animate-ping" style={{ animationDuration: '3.5s' }} />
            </svg>
          </div>
        )}

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-3">
            {tenant?.logo_url ? (
              <img src={tenant.logo_url} alt={tenant.company_name} className="w-12 h-12 rounded-xl object-contain" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-lg">
                <Shield className="w-7 h-7 text-blue-600" />
              </div>
            )}
            <div>
              <p className="text-white font-bold text-lg leading-tight">{tenant?.company_name || 'NOC Platform'}</p>
              <p className="text-blue-100 text-xs">Network Operations Center</p>
            </div>
          </div>

          <div className={`max-w-md ${tenant?.login_hero_image_url ? 'bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-8' : ''}`}>
            <h1 className="text-5xl font-black text-white mb-6 leading-tight">{heading}</h1>
            <p className="text-blue-100 text-lg mb-8">{subheading}</p>
            <div className="space-y-4">
              {features.slice(0, 3).map((f, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                    {featureIcons[i] || featureIcons[0]}
                  </div>
                  <div>
                    <p className="text-white font-semibold">{f.title}</p>
                    <p className="text-blue-100 text-sm">{f.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-blue-100 text-xs">
            © {new Date().getFullYear()} {tenant?.company_name || 'NOC Platform'} · All rights reserved
          </div>
        </div>
      </div>

      {/* Right / Mobile */}
      <div className={`flex-1 flex flex-col lg:items-center lg:justify-center px-5 pt-10 pb-8 sm:px-8 lg:p-12 relative overflow-y-auto ${isDark ? 'bg-gray-950' : 'bg-gray-50'}`}>
        <div className="flex items-center justify-between lg:justify-end w-full mb-8 lg:absolute lg:top-6 lg:right-6 lg:mb-0">
          <div className="flex items-center gap-2.5 lg:hidden">
            {tenant?.logo_url ? (
              <img src={tenant.logo_url} alt={tenant.company_name} className="w-9 h-9 rounded-lg object-contain" />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
            )}
            <span className={`font-bold text-base tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {tenant?.company_name || 'NOC Platform'}
            </span>
          </div>
          <button
            onClick={() => setIsDark(!isDark)}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-800 text-yellow-400' : 'hover:bg-gray-200 text-blue-600'}`}
          >
            {isDark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </div>

        <div className="w-full max-w-md mx-auto lg:mx-0">
          <div className="mb-6 lg:mb-8">
            <h2 className={`text-2xl sm:text-3xl font-bold mb-1.5 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {mfaRequired ? 'Two-Factor Authentication' : 'Welcome back'}
            </h2>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              {mfaRequired
                ? 'Enter the 6-digit code from your Authenticator app.'
                : `Sign in to your ${tenant?.company_name || 'NOC Platform'} account`}
            </p>
          </div>

          {isOffline && !mfaRequired && (
            <div className={`mb-4 p-3 rounded-xl border flex items-start gap-2 ${isDark ? 'bg-amber-900/20 border-amber-500/40 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800'}`}>
              <WifiOff size={16} className="shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">You're offline</p>
                <p className="text-xs mt-0.5">Check your internet connection. You can still sign in once reconnected.</p>
              </div>
            </div>
          )}

          {FIRST_LOGIN && !mfaRequired && (
            <div className={`mb-4 p-3 rounded-xl border flex items-start gap-2 ${isDark ? 'bg-blue-900/20 border-blue-500/40 text-blue-300' : 'bg-blue-50 border-blue-300 text-blue-700'}`}>
              <Shield size={16} className="shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">First-time login</p>
                <p className="text-xs mt-0.5">Your email is pre-filled. Enter the temporary password from your welcome email, then you'll set a new password.</p>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 sm:space-y-5" autoComplete="off">
            {!mfaRequired && (
              <>
                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="new-email"
                    className={`w-full border rounded-xl px-4 py-3.5 text-[15px] transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none ${isDark
                      ? 'bg-gray-900 border-gray-700 text-white placeholder-gray-500'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                      }`}
                    placeholder="you@company.com"
                  />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className={`block text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Password</label>
                    <button
                      type="button"
                      onClick={goForgotPassword}
                      className={`text-xs font-medium ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-500'}`}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      className={`w-full border rounded-xl px-4 py-3.5 pr-12 text-[15px] transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none ${isDark
                        ? 'bg-gray-900 border-gray-700 text-white placeholder-gray-500'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                        }`}
                      placeholder={FIRST_LOGIN ? 'Enter temporary password' : 'Enter your password'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 p-1 ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </>
            )}
            {mfaRequired && (
              <div className="animate-fade-in">
                <div className="flex justify-center mb-5 text-blue-500">
                  <Key size={44} />
                </div>
                <input
                  type="text"
                  required
                  maxLength="6"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  autoComplete="one-time-code"
                  className={`w-full border rounded-xl px-4 py-3.5 text-center tracking-[0.5em] text-2xl font-mono transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none ${isDark
                    ? 'bg-gray-900 border-gray-700 text-white placeholder-gray-500'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                    }`}
                  placeholder="000000"
                  autoFocus
                />
              </div>
            )}
            {error && (
              <div
                className={`flex items-start gap-2 text-sm p-3 rounded-xl border ${isDark
                  ? 'bg-red-900/20 border-red-500/50 text-red-300'
                  : 'bg-red-50 border-red-300 text-red-700'
                  }`}
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={loading || isOffline}
              className="w-full bg-blue-600 hover:bg-blue-500 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 text-[15px]"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {mfaRequired ? 'Verifying...' : 'Signing in...'}
                </>
              ) : mfaRequired ? 'Verify Code' : 'Sign In'}
            </button>
            {mfaRequired && (
              <button
                type="button"
                onClick={() => {
                  setMfaRequired(false);
                  setMfaCode('');
                  setError('');
                }}
                className={`w-full text-center text-sm mt-2 transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
              >
                Back to Login
              </button>
            )}
          </form>

          <div className="mt-6 text-center">
            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Secure enterprise access · AES-256 encrypted
            </p>
            <p className={`text-[10px] mt-1.5 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
              Powered by NOC Platform
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
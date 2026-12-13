import { useState, useEffect } from 'react';
import axios from 'axios';
import { Eye, EyeOff, AlertCircle, Shield, Activity, Zap, Moon, Sun, Lock, ArrowLeft, Calendar, AlertOctagon, Wifi, AlertTriangle } from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const FALLBACK_TENANT = { company_name: 'NOC Platform', logo_url: null, login_hero_image_url: null };

const DEFAULT_FEATURES = [
  { title: 'Real-time Alert Monitoring', description: 'Instant visibility on all network incidents' },
  { title: 'Intelligent Field Dispatch', description: 'Auto-assign the right engineer to each job' },
  { title: 'SLA Compliance Tracking', description: 'Never breach a customer SLA again' },
];
const FEATURE_ICONS = [Activity, Zap, Shield];
const MAINTENANCE_ICONS = { scheduled: Calendar, emergency: AlertOctagon, upgrade: Zap, security: Lock, network: Wifi };

function Logo({ tenant }) {
  return tenant?.logo_url ? (
    <img src={tenant.logo_url} alt={tenant.company_name} className="w-11 h-11 rounded-xl object-contain bg-white p-1" />
  ) : (
    <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center">
      <Shield className="w-6 h-6 text-white" />
    </div>
  );
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tenant, setTenant] = useState(null);
  const [maintenance, setMaintenance] = useState(null);
  const [checkingMaintenance, setCheckingMaintenance] = useState(true);
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') !== 'light');

  const TENANT_ID = new URLSearchParams(window.location.search).get('tenant');

  useEffect(() => {
    if (TENANT_ID) localStorage.setItem('last_tenant_id', TENANT_ID);
  }, [TENANT_ID]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(''), 10000);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!TENANT_ID) { setTenant(FALLBACK_TENANT); return; }
    (async () => {
      try {
        const res = await axios.get(`${API_URL}/tenants/public/${TENANT_ID}`);
        setTenant(res.data);
      } catch { setTenant(FALLBACK_TENANT); }
    })();
  }, [TENANT_ID]);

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
      const loginRes = await axios.post(`${API_URL}/auth/login`, { email, password, mfa_code: mfaRequired ? mfaCode : null });
      if (loginRes.data.mfa_required) { setMfaRequired(true); setLoading(false); return; }
      const token = loginRes.data.access_token;
      localStorage.setItem('token', token);
      const meRes = await axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      if (meRes.data.avatar_url) localStorage.setItem('avatar', meRes.data.avatar_url);
      else localStorage.removeItem('avatar');
      if (meRes.data.tenant_id) {
        try {
          const tenantRes = await axios.get(`${API_URL}/tenants/public/${meRes.data.tenant_id}`);
          localStorage.setItem('tenant_branding', JSON.stringify({
            company_name: tenantRes.data.company_name || 'NOC Platform',
            logo_url: tenantRes.data.logo_url || null,
          }));
        } catch (e) { console.error(e); }
      }
      if (meRes.data.role === 'technician') window.location.href = '/engineer';
      else if (meRes.data.role === 'dispatcher') window.location.href = '/dispatcher';
      else window.location.href = '/dashboard';
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail;
      if (status === 503 && detail?.code === 'MAINTENANCE') { setMaintenance(detail); return; }
      if (status === 403) setError(detail || 'Your account has been suspended.');
      else if (status === 401) setError(detail || 'Incorrect email or password.');
      else setError('Login failed. Please try again.');
      setLoading(false);
    }
  };

  const page = isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900';
  const card = isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200';
  const muted = isDark ? 'text-slate-400' : 'text-slate-500';
  const input = `w-full h-12 border rounded-xl px-4 text-sm transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 focus:outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white placeholder-slate-600' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'}`;

  if (checkingMaintenance) {
    return <div className={`min-h-screen flex items-center justify-center text-sm ${page}`}>Loading...</div>;
  }

  if (maintenance) {
    const Icon = MAINTENANCE_ICONS[maintenance.maintenance_template] || AlertTriangle;
    return (
      <div className={`min-h-screen flex items-center justify-center p-6 ${page}`}>
        <div className={`max-w-lg w-full rounded-2xl border shadow-xl p-10 text-center ${card}`}>
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-6">
            <Icon size={30} />
          </div>
          <h1 className="text-2xl font-bold mb-3">{maintenance.maintenance_title}</h1>
          <p className={`leading-relaxed ${muted}`}>{maintenance.maintenance_message}</p>
          <p className={`text-xs mt-8 ${muted}`}>We apologise for the inconvenience. Please check back later.</p>
        </div>
      </div>
    );
  }

  const name = tenant?.company_name || 'NOC Platform';
  const heading = tenant?.login_heading || 'Welcome back';
  const subheading = tenant?.login_subheading || `Sign in to your ${name} account.`;
  const features = tenant?.login_features?.length ? tenant.login_features : DEFAULT_FEATURES;
  const hero = tenant?.login_hero_image_url;
  const brand = /^#[0-9a-f]{6}$/i.test(tenant?.primary_color || '') ? tenant.primary_color : '#2563eb';
  const veil = isDark ? 'rgba(2,6,23,.82)' : 'rgba(248,250,252,.86)';
  const background = hero
    ? `linear-gradient(${veil}, ${veil}), url("${hero}")`
    : `radial-gradient(60% 50% at 50% 0%, ${brand}2e, transparent)`;

  return (
    <div className={`min-h-screen flex flex-col items-center px-5 py-6 bg-cover bg-center ${page}`} style={{ backgroundImage: background }}>
      <header className="w-full max-w-5xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Logo tenant={tenant} />
          <div>
            <p className="font-semibold leading-tight">{name}</p>
            <p className={`text-xs ${muted}`}>Network Operations Center</p>
          </div>
        </div>
        <button type="button" onClick={() => setIsDark(!isDark)} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} className={`p-2.5 rounded-xl border ${card} ${muted}`}>
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      <main className="flex-1 w-full max-w-md flex flex-col justify-center py-10">
        <div className={`rounded-3xl border shadow-2xl shadow-slate-900/10 p-8 sm:p-10 ${card}`}>
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold tracking-tight">{mfaRequired ? 'Check your authenticator' : heading}</h1>
            <p className={`text-sm mt-2 leading-relaxed ${muted}`}>{mfaRequired ? 'Enter the 6-digit code from your authenticator app.' : subheading}</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5" autoComplete="off">
            {!mfaRequired ? (
              <>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium mb-2">Email</label>
                  <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="new-email" placeholder="you@company.com" className={input} />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label htmlFor="password" className="text-sm font-medium">Password</label>
                    <button type="button" className="text-xs font-medium text-blue-500 hover:underline">Forgot password?</button>
                  </div>
                  <div className="relative">
                    <input id="password" type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" placeholder="Enter your password" className={input} style={{ paddingRight: 48 }} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-4 top-3.5 text-slate-400 hover:text-blue-500">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <input aria-label="Authentication code" type="text" inputMode="numeric" required maxLength={6} autoFocus value={mfaCode} onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))} autoComplete="one-time-code" placeholder="000000" className={`${input} text-center text-2xl font-mono tracking-widest`} />
            )}

            {error && (
              <div role="alert" className="flex items-start gap-2 text-sm p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-red-500">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={loading} style={{ backgroundColor: brand }} className="w-full h-12 flex items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 focus:outline-none focus:ring-4 focus:ring-blue-500/30 disabled:opacity-60">
              {loading && <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />}
              {loading ? (mfaRequired ? 'Verifying...' : 'Signing in...') : mfaRequired ? 'Verify code' : 'Sign in'}
            </button>

            {mfaRequired && (
              <button type="button" onClick={() => { setMfaRequired(false); setMfaCode(''); setError(''); }} className={`w-full flex items-center justify-center gap-2 text-sm hover:text-blue-500 ${muted}`}>
                <ArrowLeft size={15} />Back to sign in
              </button>
            )}
          </form>
        </div>

        <ul className={`mt-8 flex flex-wrap justify-center gap-x-6 gap-y-3 text-xs ${muted}`}>
          {features.slice(0, 3).map((f, i) => {
            const Icon = FEATURE_ICONS[i];
            return <li key={i} title={f.description} className="flex items-center gap-2"><Icon size={14} />{f.title}</li>;
          })}
        </ul>
      </main>

      <footer className={`text-xs text-center space-y-1 ${muted}`}>
        <p className="flex items-center justify-center gap-2"><Lock size={12} />Secure enterprise access, AES-256 encrypted</p>
        <p>© {new Date().getFullYear()} {name}. Powered by NOC Platform.</p>
      </footer>
    </div>
  );
}

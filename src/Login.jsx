import { useState, useEffect } from 'react';
import axios from 'axios';
import { Eye, EyeOff, AlertCircle, Shield, Activity, Zap, Moon, Sun, Mail, Lock, ArrowLeft, Calendar, AlertOctagon, Wifi, AlertTriangle, ShieldCheck } from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const FALLBACK_TENANT = { company_name: 'NOC Platform', logo_url: null, login_hero_image_url: null };

const DEFAULT_FEATURES = [
  { title: 'Real-time Alert Monitoring', description: 'Instant visibility on all network incidents' },
  { title: 'Intelligent Field Dispatch', description: 'Auto-assign the right engineer to each job' },
  { title: 'SLA Compliance Tracking', description: 'Never breach a customer SLA again' },
];
const FEATURE_ICONS = [Activity, Zap, Shield];
const MAINTENANCE_ICONS = { scheduled: Calendar, emergency: AlertOctagon, upgrade: Zap, security: Lock, network: Wifi };

const NODES = [[40, 90], [150, 40], [190, 140], [310, 80], [360, 180], [90, 190], [260, 220]];
const LINKS = [[0, 1], [1, 2], [2, 3], [1, 3], [3, 4], [0, 5], [5, 2], [2, 6], [6, 4]];

function NetworkMap() {
  return (
    <svg viewBox="0 0 400 260" className="w-full max-w-lg" aria-hidden="true">
      {LINKS.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} stroke="#60a5fa" strokeOpacity="0.3" />
      ))}
      {NODES.map(([x, y], i) => {
        const alert = i === 3;
        return (
          <g key={i}>
            {alert && <circle cx={x} cy={y} r="14" fill="none" stroke="#fbbf24" className="motion-safe:animate-pulse" />}
            <circle cx={x} cy={y} r="9" fill="#0b1736" stroke={alert ? '#fbbf24' : '#60a5fa'} strokeWidth="1.5" />
            <circle cx={x} cy={y} r="3" fill={alert ? '#fbbf24' : '#34d399'} />
          </g>
        );
      })}
    </svg>
  );
}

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

  const page = isDark ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-900';
  const card = isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200';
  const muted = isDark ? 'text-slate-400' : 'text-slate-500';
  const input = `w-full border rounded-lg py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 focus:outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white placeholder-slate-600' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'}`;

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
  const heading = tenant?.login_heading || 'Welcome back.';
  const subheading = tenant?.login_subheading || 'Sign in to manage alerts, dispatch engineers, and track SLAs across your network.';
  const features = tenant?.login_features?.length ? tenant.login_features : DEFAULT_FEATURES;
  const hero = tenant?.login_hero_image_url;
  const brand = /^#[0-9a-f]{6}$/i.test(tenant?.primary_color || '') ? tenant.primary_color : '#2563eb';

  return (
    <div className={`min-h-screen flex ${page}`}>
      <aside
        className="hidden lg:flex lg:w-7/12 relative flex-col justify-between gap-10 p-12 text-white bg-cover bg-center"
        style={{ backgroundColor: '#0b1736', backgroundImage: hero ? `linear-gradient(rgba(8,15,35,.65), rgba(8,15,35,.85)), url("${hero}")` : 'radial-gradient(rgba(147,197,253,.14) 1px, transparent 1px)', backgroundSize: hero ? 'cover' : '24px 24px' }}
      >
        <div className="flex items-center gap-3">
          <Logo tenant={tenant} />
          <div>
            <p className="font-semibold text-lg leading-tight">{name}</p>
            <p className="text-blue-200 text-xs">Network Operations Center</p>
          </div>
        </div>

        <div className="max-w-xl">
          {!hero && <div className="mb-8"><NetworkMap /></div>}
          <h1 className="text-4xl xl:text-5xl font-bold leading-tight mb-4">{heading}</h1>
          <p className="text-blue-100 text-lg leading-relaxed">{subheading}</p>
        </div>

        <div>
          <div className="grid grid-cols-3 gap-6 border-t border-white/15 pt-6">
            {features.slice(0, 3).map((f, i) => {
              const Icon = FEATURE_ICONS[i];
              return (
                <div key={i}>
                  <Icon size={20} className="text-blue-300 mb-3" />
                  <p className="text-sm font-semibold mb-1">{f.title}</p>
                  <p className="text-xs text-blue-200 leading-relaxed">{f.description}</p>
                </div>
              );
            })}
          </div>
          <p className="text-blue-300 text-xs mt-10">© {new Date().getFullYear()} {name}. All rights reserved.</p>
        </div>
      </aside>

      <main className="flex-1 flex flex-col items-center justify-center p-6 relative">
        <button type="button" onClick={() => setIsDark(!isDark)} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} className={`absolute top-5 right-5 p-2.5 rounded-lg border ${card} ${muted}`}>
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="lg:hidden flex items-center gap-3 mb-8">
          <Logo tenant={tenant} />
          <p className="font-semibold text-lg">{name}</p>
        </div>

        <div className={`w-full max-w-md rounded-2xl border shadow-xl p-8 sm:p-10 ${card}`}>
          {mfaRequired && (
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center mb-5">
              <ShieldCheck size={24} />
            </div>
          )}
          <h2 className="text-2xl font-bold">{mfaRequired ? 'Two-factor authentication' : 'Sign in'}</h2>
          <p className={`text-sm mt-1.5 mb-8 ${muted}`}>
            {mfaRequired ? 'Enter the 6-digit code from your authenticator app.' : `Use your ${name} account to continue.`}
          </p>

          <form onSubmit={handleLogin} className="space-y-5" autoComplete="off">
            {!mfaRequired ? (
              <>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium mb-2">Email</label>
                  <div className="relative">
                    <Mail size={17} className="absolute left-3.5 top-3.5 text-slate-400" />
                    <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="new-email" placeholder="you@company.com" className={`${input} pl-11 pr-4`} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label htmlFor="password" className="text-sm font-medium">Password</label>
                    <button type="button" className="text-xs font-medium text-blue-500 hover:underline">Forgot password?</button>
                  </div>
                  <div className="relative">
                    <Lock size={17} className="absolute left-3.5 top-3.5 text-slate-400" />
                    <input id="password" type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" placeholder="Enter your password" className={`${input} pl-11 pr-11`} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-3 p-0.5 text-slate-400 hover:text-blue-500">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <input aria-label="Authentication code" type="text" inputMode="numeric" required maxLength={6} autoFocus value={mfaCode} onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))} autoComplete="one-time-code" placeholder="000000" className={`${input} text-center text-2xl font-mono tracking-widest`} />
            )}

            {error && (
              <div role="alert" className="flex items-start gap-2 text-sm p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-red-500">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={loading} style={{ backgroundColor: brand }} className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold text-white hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-60 disabled:cursor-not-allowed">
              {loading && <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />}
              {loading ? (mfaRequired ? 'Verifying...' : 'Signing in...') : mfaRequired ? 'Verify code' : 'Sign in'}
            </button>

            {mfaRequired && (
              <button type="button" onClick={() => { setMfaRequired(false); setMfaCode(''); setError(''); }} className={`w-full flex items-center justify-center gap-2 text-sm hover:text-blue-500 ${muted}`}>
                <ArrowLeft size={15} />Back to sign in
              </button>
            )}
          </form>

          <p className={`flex items-center justify-center gap-2 text-xs mt-8 pt-5 border-t ${muted} ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
            <Lock size={12} />Secure enterprise access, AES-256 encrypted
          </p>
        </div>

        <p className={`text-xs mt-6 ${muted}`}>Powered by NOC Platform</p>
      </main>
    </div>
  );
}

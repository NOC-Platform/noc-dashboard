import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Eye, EyeOff, AlertCircle, Shield, Activity, Zap } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tenant, setTenant] = useState(null);
  const navigate = useNavigate();

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  
  // Your tenant ID — used to fetch branding
  // In production, this could be detected from the domain (e.g., ecoband.nocplatform.com → ecoband tenant)
  const TENANT_ID = '64787c45-2667-4b59-97d7-973b0e03a629';

  // Fetch tenant branding on load
  useEffect(() => {
    const fetchTenant = async () => {
      try {
        const res = await axios.get(`${API_URL}/tenants/public/${TENANT_ID}`);
        setTenant(res.data);
      } catch (err) {
        console.error('Could not load tenant branding', err);
        // Fallback — use platform branding
        setTenant({ company_name: 'NOC Platform', logo_url: null });
      }
    };
    fetchTenant();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return; // Prevent double-submit
    
    setError('');
    setLoading(true);

    try {
      // 1. Login
      const loginRes = await axios.post(`${API_URL}/auth/login`, { email, password });
      const token = loginRes.data.access_token;

      // 2. Set token BEFORE anything else
      localStorage.setItem('token', token);

      // 3. Fetch role
      const meRes = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const role = meRes.data.role;

      // 4. Navigate after a small delay to ensure localStorage flush
      // Use replace:true so browser back doesn't return to login
      setTimeout(() => {
        if (role === 'technician') {
          navigate('/engineer', { replace: true });
        } else {
          navigate('/dashboard', { replace: true });
        }
      }, 50);
    } catch (err) {
      if (err.response?.status === 403) {
        setError(err.response.data.detail || 'Your account has been suspended.');
      } else if (err.response?.status === 401) {
        setError('Incorrect email or password.');
      } else {
        setError('Login failed. Please try again.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gray-950">
      {/* LEFT PANEL - Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-cyan-700">
        {/* Animated background nodes */}
        <div className="absolute inset-0 opacity-20">
          <svg width="100%" height="100%">
            <circle cx="15%" cy="20%" r="2" fill="white" className="animate-ping" style={{ animationDuration: '3s' }} />
            <circle cx="80%" cy="30%" r="2" fill="white" className="animate-ping" style={{ animationDuration: '4s' }} />
            <circle cx="25%" cy="70%" r="2" fill="white" className="animate-ping" style={{ animationDuration: '5s' }} />
            <circle cx="70%" cy="80%" r="2" fill="white" className="animate-ping" style={{ animationDuration: '3.5s' }} />
            <line x1="15%" y1="20%" x2="80%" y2="30%" stroke="white" strokeWidth="0.5" opacity="0.4" />
            <line x1="25%" y1="70%" x2="70%" y2="80%" stroke="white" strokeWidth="0.5" opacity="0.4" />
            <line x1="80%" y1="30%" x2="70%" y2="80%" stroke="white" strokeWidth="0.5" opacity="0.4" />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          {/* Logo top-left */}
          <div className="flex items-center gap-3">
            {tenant?.logo_url ? (
              <img src={tenant.logo_url} alt={tenant.company_name} className="w-12 h-12 rounded-xl object-cover bg-white p-1" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-lg">
                <Shield className="w-7 h-7 text-blue-600" />
              </div>
            )}
            <div>
              <p className="text-white font-bold text-lg leading-tight">
                {tenant?.company_name || 'NOC Platform'}
              </p>
              <p className="text-blue-100 text-xs">Network Operations Center</p>
            </div>
          </div>

          {/* Center content */}
          <div className="max-w-md">
            <h1 className="text-5xl font-black text-white mb-6 leading-tight">
              Welcome back.
            </h1>
            <p className="text-blue-100 text-lg mb-8">
              Sign in to manage alerts, dispatch engineers, and track SLAs across your network.
            </p>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Activity className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-white font-semibold">Real-time Alert Monitoring</p>
                  <p className="text-blue-100 text-sm">Instant visibility on all network incidents</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Zap className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-white font-semibold">Intelligent Field Dispatch</p>
                  <p className="text-blue-100 text-sm">Auto-assign the right engineer to each job</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Shield className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-white font-semibold">SLA Compliance Tracking</p>
                  <p className="text-blue-100 text-sm">Never breach a customer SLA again</p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-blue-100 text-xs">
            © {new Date().getFullYear()} {tenant?.company_name || 'NOC Platform'} · All rights reserved
          </div>
        </div>
      </div>

      {/* RIGHT PANEL - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-gray-950">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            {tenant?.logo_url ? (
              <img src={tenant.logo_url} alt={tenant.company_name} className="w-12 h-12 rounded-xl object-cover" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center">
                <Shield className="w-7 h-7 text-white" />
              </div>
            )}
            <p className="text-white font-bold text-xl">{tenant?.company_name || 'NOC Platform'}</p>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold text-white mb-2">Welcome back</h2>
            <p className="text-gray-400 text-sm">
              Sign in to your {tenant?.company_name || 'NOC Platform'} account
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                placeholder="you@company.com"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-300">Password</label>
                <button type="button" className="text-xs text-blue-400 hover:text-blue-300">
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 pr-12 text-white placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-red-900/20 border border-red-500/50 text-red-300 text-sm p-3 rounded-lg">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="text-center text-xs text-gray-500 mt-8">
            Secure enterprise access · AES-256 encrypted
          </p>
        </div>
      </div>
    </div>
  );
}
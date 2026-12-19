import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  Mail, ArrowLeft, CheckCircle, AlertCircle, Key, Moon, Sun, Shield,
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

export default function ForgotPassword() {
  const [searchParams] = useSearchParams();

  // Resolve tenant SYNCHRONOUSLY: URL → sessionStorage → localStorage
  const urlTenant = searchParams.get('tenant') || '';
  const urlEmail = searchParams.get('email') || '';
  const storedTenant = (() => {
    try {
      return sessionStorage.getItem('forgot_tenant')
        || localStorage.getItem('last_tenant_id')
        || '';
    } catch { return ''; }
  })();
  const tenantParam = urlTenant || storedTenant;

  // Capture once at mount so Back-to-login is stable
  const [resolvedTenant] = useState(tenantParam);
  const backUrl = resolvedTenant ? `/?tenant=${resolvedTenant}` : '/';

  const [email, setEmail] = useState(urlEmail);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const [tenant, setTenant] = useState(() => {
    try {
      const cached = localStorage.getItem('tenant_branding');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.company_name) return parsed;
      }
    } catch { /* ignore */ }
    return { company_name: 'NOC Platform', logo_url: null };
  });

  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') !== 'light');

  useEffect(() => {
    if (isDark) { document.documentElement.classList.add('dark'); localStorage.setItem('theme', 'dark'); }
    else { document.documentElement.classList.remove('dark'); localStorage.setItem('theme', 'light'); }
  }, [isDark]);

  useEffect(() => {
    if (!resolvedTenant) return;
    try { sessionStorage.setItem('forgot_tenant', resolvedTenant); } catch { /* ignore */ }
    try { localStorage.setItem('last_tenant_id', resolvedTenant); } catch { /* ignore */ }
  }, [resolvedTenant]);

  useEffect(() => {
    if (!resolvedTenant) return;
    (async () => {
      try {
        const res = await axios.get(`${API_URL}/tenants/public/${resolvedTenant}`);
        const next = {
          company_name: res.data.company_name || 'NOC Platform',
          logo_url: res.data.logo_url || null,
        };
        setTenant((prev) => {
          if (prev?.company_name === next.company_name && prev?.logo_url === next.logo_url) {
            return prev;
          }
          try { localStorage.setItem('tenant_branding', JSON.stringify(next)); } catch { /* ignore */ }
          return next;
        });
      } catch { /* keep cached */ }
    })();
  }, [resolvedTenant]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/auth/forgot-password`, {
        email: email.trim(),
        tenant_id: resolvedTenant || undefined,
      });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col px-5 pt-10 pb-8 sm:px-8 relative overflow-y-auto ${isDark ? 'bg-gray-950' : 'bg-gray-50'}`}>
      {/* Top bar */}
      <div className="flex items-center justify-between w-full mb-8">
        <div className="flex items-center gap-2.5">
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

      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md">
          {!done ? (
            <>
              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-500/15 flex items-center justify-center mx-auto mb-4">
                  <Key className="w-7 h-7 text-blue-600 dark:text-blue-300" />
                </div>
                <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Forgot your password?
                </h1>
                <p className={`text-sm mt-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Enter your email and we'll send you a link to reset it.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      autoComplete="email"
                      className={`w-full pl-10 pr-4 py-3.5 text-[15px] rounded-xl border transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none ${isDark
                        ? 'bg-gray-900 border-gray-700 text-white placeholder-gray-500'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                        }`}
                    />
                  </div>
                </div>

                {error && (
                  <div className={`p-3 rounded-xl border text-sm flex items-start gap-2 ${isDark
                    ? 'bg-red-900/20 border-red-500/50 text-red-300'
                    : 'bg-red-50 border-red-300 text-red-700'
                    }`}>
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white font-semibold text-[15px] shadow-lg shadow-blue-500/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Sending...' : 'Send reset link'}
                </button>

                <Link
                  to={backUrl}
                  className={`flex items-center justify-center gap-1.5 text-sm font-medium transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-blue-600'}`}
                >
                  <ArrowLeft size={14} /> Back to login
                </Link>
              </form>
            </>
          ) : (
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-500/15 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-7 h-7 text-emerald-600 dark:text-emerald-300" />
              </div>
              <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Check your email
              </h1>
              <p className={`text-sm leading-relaxed mb-3 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                If an account exists for <strong className={isDark ? 'text-white' : 'text-gray-900'}>{email}</strong>, we've sent a reset link. Check your inbox and spam folder.
              </p>
              <p className={`text-xs mb-6 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                The link expires in 1 hour.
              </p>
              <Link
                to={backUrl}
                className={`block w-full py-3.5 rounded-xl font-semibold text-sm transition ${isDark
                  ? 'bg-gray-800 hover:bg-gray-700 text-white border border-gray-700'
                  : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                  }`}
              >
                Back to login
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 text-center">
        <p className={`text-[11px] ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
          Secure enterprise access · AES-256 encrypted
        </p>
      </div>
    </div>
  );
}
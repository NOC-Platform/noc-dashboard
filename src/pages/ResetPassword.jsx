import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  Lock, CheckCircle, XCircle, Eye, EyeOff, AlertCircle, Shield, Moon, Sun,
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const PASSWORD_RULES = [
  { key: 'length', label: 'At least 10 characters', test: (p) => p.length >= 10 },
  { key: 'upper', label: 'One uppercase letter (A–Z)', test: (p) => /[A-Z]/.test(p) },
  { key: 'lower', label: 'One lowercase letter (a–z)', test: (p) => /[a-z]/.test(p) },
  { key: 'number', label: 'One number (0–9)', test: (p) => /[0-9]/.test(p) },
  { key: 'special', label: 'One special character (!@#$%^&*)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';
  const urlTenant = searchParams.get('tenant') || '';
  const storedTenant = (() => {
    try {
      return sessionStorage.getItem('forgot_tenant')
        || localStorage.getItem('last_tenant_id')
        || '';
    } catch { return ''; }
  })();
  const tenantParam = urlTenant || storedTenant;
  const [resolvedTenant] = useState(tenantParam);

  const [status, setStatus] = useState('checking');
  const [errorMsg, setErrorMsg] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [countdown, setCountdown] = useState(2);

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

  useEffect(() => {
    if (!token) {
      setStatus('invalid');
      setErrorMsg('Missing reset token. Please request a new reset link.');
      return;
    }
    (async () => {
      try {
        await axios.post(`${API_URL}/auth/verify-reset-token`, { token });
        setStatus('valid');
      } catch (err) {
        setStatus('invalid');
        setErrorMsg(err.response?.data?.detail || 'This reset link is invalid or has expired.');
      }
    })();
  }, [token]);

  const loginUrl = resolvedTenant ? `/?tenant=${resolvedTenant}` : '/';

  // Auto-redirect countdown on success
  useEffect(() => {
    if (status !== 'success') return undefined;
    setCountdown(2);
    const tick = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(tick);
          navigate(loginUrl);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const allRulesPassed = PASSWORD_RULES.every((r) => r.test(newPassword));
  const matches = newPassword && newPassword === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!allRulesPassed || !matches) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      await axios.post(`${API_URL}/auth/reset-password`, {
        token,
        new_password: newPassword,
      });
      setStatus('success');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const goNow = useCallback(() => navigate(loginUrl), [navigate, loginUrl]);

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
          {status === 'checking' && (
            <div className="text-center py-16">
              <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Verifying reset link...</p>
            </div>
          )}

          {status === 'invalid' && (
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-500/15 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-7 h-7 text-rose-600 dark:text-rose-300" />
              </div>
              <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Link expired or invalid
              </h1>
              <p className={`text-sm leading-relaxed mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {errorMsg}
              </p>
              <button
                onClick={() => navigate(resolvedTenant ? `/forgot-password?tenant=${resolvedTenant}` : '/forgot-password')}
                className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[15px] shadow-lg shadow-blue-500/20 transition"
              >
                Request a new link
              </button>
              <button
                onClick={goNow}
                className={`mt-3 w-full py-3 rounded-xl text-sm font-medium transition ${isDark ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-200'}`}
              >
                Back to login
              </button>
            </div>
          )}

          {status === 'success' && (
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-500/15 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-7 h-7 text-emerald-600 dark:text-emerald-300" />
              </div>
              <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Password updated
              </h1>
              <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Redirecting to the login page in <strong>{countdown}s</strong>…
              </p>
              <button
                onClick={goNow}
                className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[15px] shadow-lg shadow-blue-500/20 transition"
              >
                Go to login now
              </button>
            </div>
          )}

          {status === 'valid' && (
            <>
              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-500/15 flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-7 h-7 text-blue-600 dark:text-blue-300" />
                </div>
                <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Set a new password
                </h1>
                <p className={`text-sm mt-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {email ? `For ${email}` : 'Choose a strong password for your account'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    New password
                  </label>
                  <div className="relative">
                    <input
                      type={showNew ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      className={`w-full px-4 py-3.5 pr-11 text-[15px] rounded-xl border transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none ${isDark
                        ? 'bg-gray-900 border-gray-700 text-white placeholder-gray-500'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                        }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((v) => !v)}
                      aria-label={showNew ? 'Hide password' : 'Show password'}
                      className={`absolute inset-y-0 right-0 pr-3.5 flex items-center ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
                    >
                      {showNew ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div className={`rounded-xl p-4 space-y-1.5 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
                  <p className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Password requirements
                  </p>
                  {PASSWORD_RULES.map((rule) => {
                    const passes = rule.test(newPassword);
                    return (
                      <div
                        key={rule.key}
                        className={`flex items-center gap-2 text-xs ${passes
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isDark ? 'text-gray-500' : 'text-gray-500'
                          }`}
                      >
                        {passes ? <CheckCircle size={14} /> : <XCircle size={14} />}
                        <span>{rule.label}</span>
                      </div>
                    );
                  })}
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Confirm new password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      className={`w-full px-4 py-3.5 pr-11 text-[15px] rounded-xl border transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none ${confirmPassword && !matches
                        ? 'border-rose-500'
                        : isDark
                          ? 'bg-gray-900 border-gray-700 text-white'
                          : 'bg-white border-gray-300 text-gray-900'
                        }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                      className={`absolute inset-y-0 right-0 pr-3.5 flex items-center ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
                    >
                      {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {confirmPassword && !matches && (
                    <p className="text-xs text-rose-500 mt-1.5">Passwords don't match</p>
                  )}
                </div>

                {errorMsg && (
                  <div className={`p-3 rounded-xl border text-sm flex items-start gap-2 ${isDark
                    ? 'bg-red-900/20 border-red-500/50 text-red-300'
                    : 'bg-red-50 border-red-300 text-red-700'
                    }`}>
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !allRulesPassed || !matches}
                  className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white font-semibold text-[15px] shadow-lg shadow-blue-500/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Updating password...' : 'Update Password'}
                </button>
              </form>
            </>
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
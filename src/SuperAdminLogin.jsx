import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

const API_URL =
  import.meta.env.VITE_API_URL || 'https://noc-api-es41.onrender.com/api/v1';

// One heartbeat-style trace, used as the page's single decorative moment.
const PULSE =
  'M0 70 H170 L190 70 L206 40 L226 108 L248 16 L270 124 L288 70 H430 L448 56 L466 84 L482 70 H600';

/* ------------------------------------------------------------------ */
/* Six-box one-time-code input (typing, paste, backspace, arrow keys)  */
/* ------------------------------------------------------------------ */
function OtpInput({ value, onChange, disabled, hasError }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const focusAt = (i) => refs.current[Math.max(0, Math.min(5, i))]?.focus();

  useEffect(() => {
    focusAt(0);
  }, []);

  const handleChange = (i, e) => {
    const typed = e.target.value.replace(/\D/g, '');
    if (!typed) return;
    const next = (value.slice(0, i) + typed + value.slice(i + typed.length)).slice(0, 6);
    onChange(next);
    focusAt(Math.min(i + typed.length, 5));
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[i]) {
        onChange(value.slice(0, i) + value.slice(i + 1));
      } else if (i > 0) {
        onChange(value.slice(0, i - 1) + value.slice(i));
        focusAt(i - 1);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusAt(i + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    onChange(pasted);
    focusAt(Math.min(pasted.length, 5));
  };

  return (
    <div role="group" aria-label="6-digit authenticator code" className="grid grid-cols-6 gap-2">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          value={d}
          disabled={disabled}
          aria-label={`Digit ${i + 1}`}
          aria-invalid={hasError || undefined}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={`h-12 w-full rounded-lg border bg-white text-center text-xl font-semibold tabular-nums text-slate-900 shadow-sm transition-colors focus:outline-none focus:ring-2 disabled:opacity-60 dark:bg-slate-900 dark:text-white ${
            hasError
              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/25'
              : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/25 dark:border-slate-700'
          }`}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function SuperAdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [otpKey, setOtpKey] = useState(0);
  const [step, setStep] = useState('credentials'); // 'credentials' | 'mfa'
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isMfa = step === 'mfa';

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/super-admin/login`, { email, password });

      if (res.data.mfa_required) {
        setStep('mfa');
      } else {
        localStorage.setItem('super_admin_token', res.data.access_token);
        window.location.href = '/super-admin/dashboard';
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Sign in failed. Check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMFA = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/super-admin/verify-mfa`, {
        email,
        mfa_code: mfaCode,
      });
      localStorage.setItem('super_admin_token', res.data.access_token);
      window.location.href = '/super-admin/dashboard';
    } catch (err) {
      setError(err.response?.data?.detail || 'That code is not valid. Check the code and try again.');
      setMfaCode('');
      setOtpKey((k) => k + 1); // remount the code boxes so focus returns to the first one
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    setStep('credentials');
    setMfaCode('');
    setError('');
  };

  const inputClass =
    'h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/25 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500';

  const primaryButton =
    'flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-slate-950';

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] dark:bg-slate-950">
      <style>{`
        @keyframes np-trace { from { stroke-dashoffset: 140; } to { stroke-dashoffset: -860; } }
        .np-trace { animation: np-trace 4.5s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .np-trace { animation: none; } }
      `}</style>

      {/* Brand panel */}
      <aside
        className="relative hidden flex-col justify-between overflow-hidden bg-blue-950 p-12 text-white lg:flex"
        style={{
          backgroundImage:
            'radial-gradient(60rem 36rem at 0% 0%, rgba(37,99,235,0.45), transparent 60%), linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: 'auto, 48px 48px, 48px 48px',
        }}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-900/40">
            <Activity size={22} aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Netpulse</span>
        </div>

        <div className="max-w-lg">
          <svg viewBox="0 0 600 140" fill="none" aria-hidden="true" className="mb-10 w-full">
            <path
              d={PULSE}
              pathLength="1000"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={PULSE}
              pathLength="1000"
              className="np-trace"
              stroke="#60A5FA"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="140 860"
            />
          </svg>
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">
            Run every tenant from one console.
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-blue-100/80">
            Tenants, billing, support and platform settings in one place.
          </p>
        </div>

        <p className="flex items-center gap-2 text-sm text-blue-100/80">
          <ShieldCheck size={16} className="text-emerald-400" aria-hidden="true" />
          Restricted to platform owners
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          {/* Compact brand for small screens */}
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Activity size={20} aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              Netpulse
            </span>
          </div>

          {/* The sign-in really is two steps, so show them */}
          <div className="mb-6 flex items-center gap-3">
            <div className="flex flex-1 gap-1.5" aria-hidden="true">
              <span className="h-1 flex-1 rounded-full bg-blue-600" />
              <span
                className={`h-1 flex-1 rounded-full transition-colors ${
                  isMfa ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            </div>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Step {isMfa ? 2 : 1} of 2
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {isMfa ? 'Verify it’s you' : 'Sign in to Super Admin'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {isMfa
              ? 'Enter the 6-digit code from your authenticator app.'
              : 'Use your platform owner account.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {!isMfa ? (
            <form onSubmit={handleLogin} className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="sa-email"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Email
                </label>
                <input
                  id="sa-email"
                  type="email"
                  required
                  autoComplete="username"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  placeholder="owner@nocplatform.com"
                />
              </div>

              <div>
                <label
                  htmlFor="sa-password"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="sa-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 transition-colors hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 dark:text-slate-400 dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className={primaryButton}>
                {loading && <Loader2 size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyMFA} className="mt-8 space-y-6">
              <div>
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Authenticator code
                </span>
                <OtpInput
                  key={otpKey}
                  value={mfaCode}
                  onChange={setMfaCode}
                  disabled={loading}
                  hasError={Boolean(error)}
                />
              </div>

              <button
                type="submit"
                disabled={loading || mfaCode.length !== 6}
                className={primaryButton}
              >
                {loading && <Loader2 size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                {loading ? 'Verifying…' : 'Verify and sign in'}
              </button>

              <button
                type="button"
                onClick={goBack}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 dark:text-slate-400 dark:hover:text-white"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back to sign in
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

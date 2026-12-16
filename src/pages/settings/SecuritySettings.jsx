import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Shield, ShieldCheck, ShieldAlert, Clock, Eye, EyeOff, Building, Upload, Copy, Check, KeyRound,
  X, Loader2, CheckCircle2, AlertCircle,
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const MAX_IMAGE_BYTES = 500 * 1024;

const CARD = 'rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-700/70 dark:bg-gray-800';
const FIELD = 'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200';
const LABEL = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200';
const PRIMARY = 'inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none dark:focus:ring-offset-gray-800 dark:disabled:bg-gray-700 dark:disabled:text-gray-500';
const GHOST = 'inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700/50';

const TIMEOUT_OPTIONS = [
  ['5', '5 minutes'],
  ['10', '10 minutes'],
  ['20', '20 minutes'],
  ['30', '30 minutes'],
  ['60', '1 hour'],
];

export default function SecuritySettings() {
  const token = localStorage.getItem('token');

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  // Session
  const [autoLogoutTimeout, setAutoLogoutTimeout] = useState(() => localStorage.getItem('autoLogoutTimeout') || '60');
  const [savedTimeout, setSavedTimeout] = useState(() => localStorage.getItem('autoLogoutTimeout') || '60');

  // MFA
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSetupData, setMfaSetupData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [confirmDisable, setConfirmDisable] = useState(false);

  // Branding
  const [companyName, setCompanyName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [originalCompanyName, setOriginalCompanyName] = useState('');
  const [originalLogoUrl, setOriginalLogoUrl] = useState('');
  const [zabbixKey, setZabbixKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);

  const flashTimer = useRef();
  const flash = useCallback((type, text) => {
    clearTimeout(flashTimer.current);
    setMessage({ type, text });
    flashTimer.current = setTimeout(() => setMessage(null), 4000);
  }, []);
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [meRes, tenantRes] = await Promise.all([
          axios.get(`${API_URL}/auth/me`, { headers }),
          axios.get(`${API_URL}/tenants/me`, { headers }),
        ]);
        setMfaEnabled(meRes.data.mfa_enabled || false);
        setCompanyName(tenantRes.data.company_name || '');
        setOriginalCompanyName(tenantRes.data.company_name || '');
        setLogoUrl(tenantRes.data.logo_url || '');
        setOriginalLogoUrl(tenantRes.data.logo_url || '');
        setZabbixKey(tenantRes.data.zabbix_api_key || '');
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [token]);

  /* ---------- MFA ---------- */

  const startMfaSetup = async () => {
    setMfaBusy(true);
    try {
      const res = await axios.get(`${API_URL}/mfa/setup`, { headers: { Authorization: `Bearer ${token}` } });
      setMfaSetupData(res.data);
    } catch (err) {
      flash('error', 'We couldn’t start MFA setup. Try again.');
    } finally {
      setMfaBusy(false);
    }
  };

  const cancelMfaSetup = () => {
    setMfaSetupData(null);
    setMfaCode('');
  };

  const verifyMfaSetup = async () => {
    setMfaBusy(true);
    try {
      await axios.post(`${API_URL}/mfa/enable`, { code: mfaCode }, { headers: { Authorization: `Bearer ${token}` } });
      setMfaEnabled(true);
      cancelMfaSetup();
      flash('success', 'Multi-factor authentication is on.');
    } catch (err) {
      flash('error', 'That code didn’t work. Check your authenticator app and try again.');
    } finally {
      setMfaBusy(false);
    }
  };

  const disableMfa = async () => {
    setMfaBusy(true);
    try {
      await axios.post(`${API_URL}/mfa/disable`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setMfaEnabled(false);
      setConfirmDisable(false);
      flash('success', 'Multi-factor authentication is off.');
    } catch (err) {
      flash('error', 'We couldn’t turn off MFA. Try again.');
    } finally {
      setMfaBusy(false);
    }
  };

  /* ---------- Session ---------- */

  const handleTimeoutSave = () => {
    localStorage.setItem('autoLogoutTimeout', autoLogoutTimeout);
    setSavedTimeout(autoLogoutTimeout);
    flash('success', 'Auto-logout timeout saved.');
  };

  /* ---------- Branding ---------- */

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) return flash('error', 'Logo must be smaller than 500KB.');
    const reader = new FileReader();
    reader.onloadend = () => setLogoUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleBrandingSave = async () => {
    setSavingBranding(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const meRes = await axios.get(`${API_URL}/auth/me`, { headers });
      await axios.put(`${API_URL}/tenants/${meRes.data.tenant_id}`, { company_name: companyName, logo_url: logoUrl }, { headers });
      localStorage.setItem('tenant_branding', JSON.stringify({ company_name: companyName, logo_url: logoUrl }));
      setOriginalCompanyName(companyName);
      setOriginalLogoUrl(logoUrl);
      flash('success', 'Branding saved.');
    } catch (err) {
      flash('error', 'We couldn’t save your branding. Try again.');
    } finally {
      setSavingBranding(false);
    }
  };

  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText(zabbixKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      flash('error', 'Copy isn’t available here. Select the key and copy it manually.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl" aria-label="Loading">
        <div className="grid animate-pulse gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="h-56 rounded-2xl bg-gray-200 dark:bg-gray-800" />
            <div className="h-64 rounded-2xl bg-gray-200 dark:bg-gray-800" />
          </div>
          <div className="h-[34rem] rounded-2xl bg-gray-200 dark:bg-gray-800" />
        </div>
      </div>
    );
  }

  const isApiKeyActive = !!zabbixKey;
  const hasBrandingChanges = companyName !== originalCompanyName || logoUrl !== originalLogoUrl;
  const timeoutChanged = autoLogoutTimeout !== savedTimeout;

  return (
    <div className="mx-auto max-w-6xl pb-8">
      <Toast message={message} onClose={() => setMessage(null)} />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {/* MFA */}
          <section className={`${CARD} p-6`}>
            <div className="flex items-start justify-between gap-3">
              <SectionHeader
                icon={mfaEnabled ? ShieldCheck : Shield}
                tint={mfaEnabled ? 'bg-emerald-500/10 text-emerald-500' : 'bg-indigo-500/10 text-indigo-500'}
                title="Multi-factor authentication"
                description="Add a second step at sign-in using an authenticator app."
              />
              <span className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${mfaEnabled ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-red-500/10 text-red-600 dark:text-red-400'}`}>
                {mfaEnabled ? 'On' : 'Off'}
              </span>
            </div>

            <div className="mt-5">
              {mfaEnabled ? (
                confirmDisable ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
                    <p className="text-sm font-semibold text-red-700 dark:text-red-300">Turn off multi-factor authentication?</p>
                    <p className="mt-1 text-sm text-red-600/90 dark:text-red-300/80">Your account will be less secure. Anyone with your password will be able to sign in.</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button onClick={disableMfa} disabled={mfaBusy} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-60">
                        {mfaBusy && <Loader2 size={16} className="animate-spin" />} Turn off MFA
                      </button>
                      <button onClick={() => setConfirmDisable(false)} disabled={mfaBusy} className={GHOST}>Keep it on</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-500/5 p-4 ring-1 ring-inset ring-emerald-500/20">
                    <p className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 size={18} /> Your account is protected.
                    </p>
                    <button onClick={() => setConfirmDisable(true)} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10">
                      Turn off MFA
                    </button>
                  </div>
                )
              ) : !mfaSetupData ? (
                <button onClick={startMfaSetup} disabled={mfaBusy} className={PRIMARY}>
                  {mfaBusy ? <Loader2 size={16} className="animate-spin" /> : <Shield size={16} />} Set up MFA
                </button>
              ) : (
                <div className="flex flex-col gap-5 sm:flex-row">
                  <div className="shrink-0 self-start rounded-xl border border-gray-200 bg-white p-2 dark:border-gray-600">
                    <img src={mfaSetupData.qr_code_base64} alt="MFA QR code" className="h-40 w-40" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <ol className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                      {['Open your authenticator app.', 'Scan the QR code.', 'Enter the 6-digit code to confirm.'].map((step, i) => (
                        <li key={step} className="flex items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 text-xs font-bold text-indigo-600 dark:text-indigo-300">{i + 1}</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        aria-label="6-digit code"
                        placeholder="000000"
                        maxLength={6}
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                        className={`${FIELD} !w-36 text-center font-mono text-lg tracking-[0.3em]`}
                      />
                      <button onClick={verifyMfaSetup} disabled={mfaCode.length !== 6 || mfaBusy} className={PRIMARY}>
                        {mfaBusy && <Loader2 size={16} className="animate-spin" />} Verify and turn on
                      </button>
                      <button onClick={cancelMfaSetup} disabled={mfaBusy} className="rounded-xl px-3 py-2.5 text-sm font-medium text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Session */}
          <section className={`${CARD} p-6`}>
            <SectionHeader icon={Clock} tint="bg-amber-500/10 text-amber-500" title="Session" description="Sign out automatically when you’re away from the dashboard." />
            <div className="mt-5">
              <label htmlFor="timeout" className={LABEL}>Auto-logout after</label>
              <select id="timeout" value={autoLogoutTimeout} onChange={(e) => setAutoLogoutTimeout(e.target.value)} className={FIELD}>
                {TIMEOUT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label} of inactivity</option>)}
              </select>
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">We’ll warn you 15 seconds before signing you out.</p>
            </div>
            <div className="mt-5 flex items-center justify-end gap-4 border-t border-gray-100 pt-5 dark:border-gray-700">
              {timeoutChanged && <span className="text-sm text-amber-600 dark:text-amber-400">You have unsaved changes</span>}
              <button onClick={handleTimeoutSave} disabled={!timeoutChanged} className={PRIMARY}>Save session settings</button>
            </div>
          </section>
        </div>

        {/* Branding */}
        <section className={`${CARD} p-6`}>
          <SectionHeader icon={Building} tint="bg-violet-500/10 text-violet-500" title="Company branding" description="Your logo and name appear across the dashboard." />

          <div className="mt-5 space-y-5">
            <div className="flex items-center gap-4">
              {logoUrl ? (
                <img src={logoUrl} alt="Company logo" className="h-20 w-20 rounded-2xl border border-gray-200 bg-white object-contain p-1.5 dark:border-gray-600" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 text-gray-400 dark:border-gray-600 dark:bg-gray-900">
                  <Building size={26} />
                </div>
              )}
              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm focus-within:ring-2 focus-within:ring-indigo-500 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700/50">
                  <Upload size={15} /> {logoUrl ? 'Change logo' : 'Upload logo'}
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="sr-only" />
                </label>
                <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">PNG or JPG, up to 500KB.</p>
              </div>
            </div>

            <div>
              <label htmlFor="company" className={LABEL}>Company name</label>
              <input id="company" type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={FIELD} />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="zabbix-key" className="text-sm font-medium text-gray-700 dark:text-gray-200">Zabbix API key</label>
                {isApiKeyActive ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400"><ShieldCheck size={13} /> Active</span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400"><ShieldAlert size={13} /> Revoked</span>
                )}
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                  <input
                    id="zabbix-key"
                    type={showApiKey ? 'text' : 'password'}
                    value={isApiKeyActive ? zabbixKey : '—'}
                    readOnly
                    className={`${FIELD} pl-9 pr-10 font-mono`}
                  />
                  {isApiKeyActive && (
                    <button type="button" onClick={() => setShowApiKey((v) => !v)} aria-label={showApiKey ? 'Hide key' : 'Show key'} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                      {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  )}
                </div>
                {isApiKeyActive && (
                  <button onClick={copyKey} className={GHOST}>
                    {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                {isApiKeyActive
                  ? 'Zabbix uses this key to send alerts. Keep it secret.'
                  : 'The platform admin revoked this key. Contact support to restore access.'}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-4 border-t border-gray-100 pt-5 dark:border-gray-700">
            {hasBrandingChanges && <span className="text-sm text-amber-600 dark:text-amber-400">You have unsaved changes</span>}
            <button onClick={handleBrandingSave} disabled={!hasBrandingChanges || savingBranding} className={PRIMARY}>
              {savingBranding && <Loader2 size={16} className="animate-spin" />}
              {savingBranding ? 'Saving…' : 'Save branding'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------- small pieces ---------- */

function SectionHeader({ icon: Icon, tint, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <span className={`rounded-xl p-2.5 ${tint}`}><Icon size={20} /></span>
      <div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{description}</p>}
      </div>
    </div>
  );
}

function Toast({ message, onClose }) {
  if (!message) return null;
  const ok = message.type === 'success';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed right-6 top-20 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${
        ok
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950 dark:text-emerald-300'
          : 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-950 dark:text-red-300'
      }`}
    >
      {ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <AlertCircle size={18} className="mt-0.5 shrink-0" />}
      <p className="flex-1">{message.text}</p>
      <button onClick={onClose} aria-label="Dismiss" className="opacity-60 hover:opacity-100"><X size={16} /></button>
    </div>
  );
}

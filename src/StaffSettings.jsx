import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { AlertCircle, Camera, Check, CheckCircle, Eye, EyeOff, Moon, ShieldCheck, ShieldOff, Sun } from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const ROLE_LABELS = { dispatcher: 'Dispatcher', technician: 'Engineer' };
const TIMEOUTS = [
  { value: '5', label: '5 min' },
  { value: '10', label: '10 min' },
  { value: '20', label: '20 min' },
  { value: '30', label: '30 min' },
  { value: '60', label: '1 hour' },
];

const card = 'rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'text-slate-900 dark:text-white';
const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';
const input =
  `w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 ${focusRing} ` +
  'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ' +
  'dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:disabled:bg-slate-800 dark:disabled:text-slate-400';
const primary =
  `rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`;
const secondary =
  `rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700 ${focusRing}`;
const choice = (selected) =>
  `inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium ${focusRing} ${
    selected ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : muted
  }`;

export default function StaffSettings() {
  const isProfileTab = useLocation().pathname.endsWith('/profile');
  const token = localStorage.getItem('token');
  const config = { headers: { Authorization: `Bearer ${token}` } };

  const [profile, setProfile] = useState({ fullName: '', email: '', role: '' });
  const [savedName, setSavedName] = useState('');
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [showPasswords, setShowPasswords] = useState(false);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSetup, setMfaSetup] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [confirmDisable, setConfirmDisable] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [savedTimeout, setSavedTimeout] = useState(() => localStorage.getItem('autoLogoutTimeout') || '60');
  const [timeoutValue, setTimeoutValue] = useState(savedTimeout);
  const [busy, setBusy] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const messageTimer = useRef(null);

  const flash = (type, text) => {
    clearTimeout(messageTimer.current);
    setMessage({ type, text });
    messageTimer.current = setTimeout(() => setMessage(null), 4000);
  };

  useEffect(() => () => clearTimeout(messageTimer.current), []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        setProfile({
          fullName: data.full_name || '',
          email: data.email || '',
          role: ROLE_LABELS[data.role] || data.role || '',
        });
        setSavedName(data.full_name || '');
        setMfaEnabled(Boolean(data.mfa_enabled));
        if (data.avatar_url) {
          setAvatar(data.avatar_url);
          localStorage.setItem('avatar', data.avatar_url);
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
        setMessage({ type: 'error', text: 'Could not load your settings. Refresh the page to try again.' });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  // Runs one request at a time and reports the outcome
  const run = async (key, request, success, failure) => {
    setBusy(key);
    try {
      await request();
      if (success) flash('success', success);
    } catch (err) {
      const detail = err.response?.data?.detail;
      flash('error', typeof detail === 'string' ? detail : failure);
    } finally {
      setBusy('');
    }
  };

  const uploadAvatar = (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // allows picking the same file again
    if (!file) return;
    if (file.size > 500 * 1024) return flash('error', 'Profile picture must be smaller than 500KB.');
    const reader = new FileReader();
    reader.onloadend = () => run('avatar', async () => {
      await axios.put(`${API_URL}/auth/me/avatar`, { avatar_url: reader.result }, config);
      setAvatar(reader.result);
      localStorage.setItem('avatar', reader.result);
      window.dispatchEvent(new Event('storage'));
    }, 'Profile picture updated.', 'Could not save the picture.');
    reader.readAsDataURL(file);
  };

  const saveProfile = (e) => {
    e.preventDefault();
    run('profile', async () => {
      await axios.put(`${API_URL}/auth/me`, { full_name: profile.fullName }, config);
      setSavedName(profile.fullName);
    }, 'Profile saved.', 'Could not save your profile.');
  };

  const changePassword = (e) => {
    e.preventDefault();
    run('password', async () => {
      await axios.put(`${API_URL}/auth/me/password`,
        { current_password: passwords.current, new_password: passwords.next }, config);
      setPasswords({ current: '', next: '', confirm: '' });
    }, 'Password updated.', 'Could not update your password.');
  };

  const changeTheme = (next) => {
    setTheme(next);
    localStorage.setItem('theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  };

  const saveTimeout = () => {
    localStorage.setItem('autoLogoutTimeout', timeoutValue);
    setSavedTimeout(timeoutValue);
    flash('success', `Auto logout set to ${timeoutValue} minutes.`);
  };

  const startMfa = () => run('mfa', async () => {
    const res = await axios.get(`${API_URL}/mfa/setup`, config);
    setMfaSetup(res.data);
  }, '', 'Could not start MFA setup.');

  const enableMfa = (e) => {
    e.preventDefault();
    run('mfa', async () => {
      await axios.post(`${API_URL}/mfa/enable`, { code: mfaCode }, config);
      setMfaEnabled(true);
      setMfaSetup(null);
      setMfaCode('');
    }, 'Multi-factor authentication enabled.', 'That code is not valid.');
  };

  const disableMfa = () => run('mfa', async () => {
    await axios.post(`${API_URL}/mfa/disable`, {}, config);
    setMfaEnabled(false);
    setConfirmDisable(false);
  }, 'Multi-factor authentication disabled.', 'Could not disable MFA.');

  if (loading) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-4" aria-busy="true">
        {['h-16', 'h-56', 'h-56'].map((h, i) => (
          <div key={i} className={`${h} animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800`} />
        ))}
        <span className="sr-only">Loading settings…</span>
      </div>
    );
  }

  const { current, next, confirm } = passwords;
  const mismatch = confirm.length > 0 && next !== confirm;
  const canChangePassword = current && next.length >= 8 && next === confirm;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <header>
        <h1 className={`text-2xl font-semibold ${heading}`}>{isProfileTab ? 'Profile' : 'Security'}</h1>
        <p className={`text-sm ${muted}`}>
          {isProfileTab ? 'Your personal details, appearance and password.' : 'Multi-factor authentication and session timeout.'}
        </p>
      </header>

      {message && (
        <div role="status" className={`fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${
          message.type === 'success'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
            : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300'
        }`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {message.text}
        </div>
      )}

      {isProfileTab ? (
        <>
          <div className={`${card} flex items-center gap-4 p-5`}>
            <div className="relative shrink-0">
              {avatar ? (
                <img src={avatar} alt="Your profile" className="h-16 w-16 rounded-full object-cover" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-xl font-semibold text-white">
                  {savedName.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <label className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow focus-within:ring-2 focus-within:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200">
                <Camera size={14} />
                <input type="file" accept="image/*" onChange={uploadAvatar} disabled={busy === 'avatar'} className="sr-only" aria-label="Change photo" />
              </label>
            </div>
            <div className="min-w-0">
              <p className={`truncate text-lg font-semibold ${heading}`}>{savedName || 'User'}</p>
              <p className={`truncate text-sm ${muted}`}>{profile.email}</p>
              <p className={`text-xs ${muted}`}>{busy === 'avatar' ? 'Uploading photo…' : 'Photos must be under 500KB.'}</p>
            </div>
          </div>

          <Section title="Personal details" text="Contact support to change your email.">
            <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" className="sm:col-span-2">
                <input value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} className={input} />
              </Field>
              <Field label="Email"><input value={profile.email} disabled className={input} /></Field>
              <Field label="Role"><input value={profile.role} disabled className={input} /></Field>
              <div className="flex justify-end sm:col-span-2">
                <button type="submit" className={primary} disabled={busy === 'profile' || profile.fullName === savedName || !profile.fullName.trim()}>
                  {busy === 'profile' ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </Section>

          <Section title="Appearance" text="Applies as soon as you choose.">
            <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {[['light', 'Light', Sun], ['dark', 'Dark', Moon]].map(([value, label, Icon]) => (
                <button key={value} type="button" onClick={() => changeTheme(value)} aria-pressed={theme === value} className={choice(theme === value)}>
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>
          </Section>

          <Section title="Password" text="Use at least 8 characters.">
            <form onSubmit={changePassword} className="flex flex-col gap-4">
              {[['current', 'Current password', 'current-password'], ['next', 'New password', 'new-password'], ['confirm', 'Confirm new password', 'new-password']].map(([key, label, auto]) => (
                <Field key={key} label={label}>
                  <input type={showPasswords ? 'text' : 'password'} autoComplete={auto} value={passwords[key]}
                    onChange={(e) => setPasswords({ ...passwords, [key]: e.target.value })} className={input} />
                </Field>
              ))}
              {mismatch && <p className="text-xs text-rose-600 dark:text-rose-400">The new passwords don’t match.</p>}
              <div className="flex items-center justify-between gap-3">
                <button type="button" onClick={() => setShowPasswords(!showPasswords)} className={`inline-flex items-center gap-2 rounded text-sm ${muted} ${focusRing}`}>
                  {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                  {showPasswords ? 'Hide passwords' : 'Show passwords'}
                </button>
                <button type="submit" className={primary} disabled={busy === 'password' || !canChangePassword}>
                  {busy === 'password' ? 'Updating…' : 'Update password'}
                </button>
              </div>
            </form>
          </Section>
        </>
      ) : (
        <>
          <Section title="Multi-factor authentication" text="Use Google or Microsoft Authenticator.">
            <div className="flex items-center gap-3">
              {mfaEnabled ? <ShieldCheck size={24} className="text-emerald-500" /> : <ShieldOff size={24} className="text-amber-500" />}
              <p className={`flex-1 text-sm font-medium ${heading}`}>
                {mfaEnabled ? 'MFA is on. Your account is protected.' : 'MFA is off. Turn it on to protect your account.'}
              </p>
              {mfaEnabled && !confirmDisable && (
                <button onClick={() => setConfirmDisable(true)} className={secondary}>Turn off</button>
              )}
              {!mfaEnabled && !mfaSetup && (
                <button onClick={startMfa} disabled={busy === 'mfa'} className={primary}>Set up MFA</button>
              )}
            </div>

            {mfaEnabled && confirmDisable && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-rose-50 p-4 dark:bg-rose-500/10">
                <p className="flex-1 text-sm text-rose-800 dark:text-rose-300">Turn off MFA? Your password will be the only protection.</p>
                <button onClick={() => setConfirmDisable(false)} className={secondary}>Keep on</button>
                <button onClick={disableMfa} disabled={busy === 'mfa'} className={`rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 ${focusRing}`}>Turn off MFA</button>
              </div>
            )}

            {!mfaEnabled && mfaSetup && (
              <div className="mt-5 flex flex-col items-start gap-5 border-t border-slate-200 pt-5 dark:border-slate-700 sm:flex-row">
                <img src={mfaSetup.qr_code_base64} alt="MFA QR code" className="h-40 w-40 rounded-lg border border-slate-200 bg-white p-2" />
                <form onSubmit={enableMfa} className="flex flex-col gap-3">
                  <ol className={`list-inside list-decimal space-y-1 text-sm ${muted}`}>
                    <li>Open your authenticator app.</li>
                    <li>Scan the QR code.</li>
                    <li>Enter the 6-digit code.</li>
                  </ol>
                  <input value={mfaCode} onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    inputMode="numeric" autoComplete="one-time-code" aria-label="6-digit code" placeholder="000000"
                    className={`${input} !w-40 text-center font-mono text-lg tracking-widest`} />
                  <div className="flex gap-2">
                    <button type="submit" className={primary} disabled={busy === 'mfa' || mfaCode.length !== 6}>Verify and turn on</button>
                    <button type="button" onClick={() => { setMfaSetup(null); setMfaCode(''); }} className={secondary}>Cancel</button>
                  </div>
                </form>
              </div>
            )}
          </Section>

          <Section title="Auto logout" text="You’ll be warned 1 minute before you’re signed out.">
            <div className="inline-flex flex-wrap rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {TIMEOUTS.map((t) => (
                <button key={t.value} type="button" onClick={() => setTimeoutValue(t.value)} aria-pressed={timeoutValue === t.value} className={choice(timeoutValue === t.value)}>
                  {timeoutValue === t.value && <Check size={14} />}
                  {t.label}
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <button onClick={saveTimeout} disabled={timeoutValue === savedTimeout} className={primary}>Save timeout</button>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}

function Section({ title, text, children }) {
  return (
    <section className={`${card} grid gap-4 p-5 md:grid-cols-3 md:gap-8`}>
      <div>
        <h2 className={`text-sm font-semibold ${heading}`}>{title}</h2>
        <p className={`mt-1 text-sm ${muted}`}>{text}</p>
      </div>
      <div className="md:col-span-2">{children}</div>
    </section>
  );
}

function Field({ label, className = '', children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
      {children}
    </label>
  );
}

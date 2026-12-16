import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import axios from 'axios';
import { User, Camera, Type, Sun, Moon, Check, Lock, X, Loader2, CheckCircle2, AlertCircle, Palette } from 'lucide-react';
import { useTheme } from '../../ThemeContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const POLL_MS = 5000;
const MAX_IMAGE_BYTES = 500 * 1024;

const ROLE_LABELS = {
  admin: 'Administrator',
  super_admin: 'Super Admin',
  technician: 'Technician',
  dispatcher: 'Dispatcher',
  engineer: 'Engineer',
};

const CARD = 'rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-700/70 dark:bg-gray-800';
const FIELD = 'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:disabled:bg-gray-900/50 dark:disabled:text-gray-500';
const LABEL = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200';
const PRIMARY = 'inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none dark:focus:ring-offset-gray-800 dark:disabled:bg-gray-700 dark:disabled:text-gray-500';

const padFeatures = (list = []) =>
  Array.from({ length: 3 }, (_, i) => ({
    title: list[i]?.title || '',
    description: list[i]?.description || '',
  }));

const featureKey = (f) => `${(f.title || '').trim()}|${(f.description || '').trim()}`;
const featuresEqual = (a = [], b = []) =>
  a.length === b.length && a.every((f, i) => featureKey(f) === featureKey(b[i]));

const initialsOf = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase() || 'U';

export default function ProfileSettings() {
  const { isDark, toggleTheme } = useTheme();
  const token = localStorage.getItem('token');

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  const [fullName, setFullName] = useState('');
  const [originalFullName, setOriginalFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [loginHeading, setLoginHeading] = useState('');
  const [loginSubheading, setLoginSubheading] = useState('');
  const [loginFeatures, setLoginFeatures] = useState(padFeatures());
  const [originalLoginContent, setOriginalLoginContent] = useState({ heading: '', subheading: '', features: [] });
  const [savingLoginContent, setSavingLoginContent] = useState(false);

  // Refs for polling without stale closures
  const draftName = useRef('');
  const savedName = useRef('');
  draftName.current = fullName;

  const draftLogin = useRef({ heading: '', subheading: '', features: [] });
  const savedLogin = useRef({ heading: '', subheading: '', features: [] });
  draftLogin.current = { heading: loginHeading, subheading: loginSubheading, features: loginFeatures };

  const flashTimer = useRef();

  const flash = useCallback((type, text) => {
    clearTimeout(flashTimer.current);
    setMessage({ type, text });
    flashTimer.current = setTimeout(() => setMessage(null), 4000);
  }, []);
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  const fetchData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const meRes = await axios.get(`${API_URL}/auth/me`, { headers });

        // Don't overwrite a name the person is editing
        if (!silent || draftName.current === savedName.current) {
          const name = meRes.data.full_name || '';
          setFullName(name);
          setOriginalFullName(name);
          savedName.current = name;
        }
        setEmail(meRes.data.email || '');
        setRole(ROLE_LABELS[meRes.data.role] || meRes.data.role || '');

        if (meRes.data.avatar_url) {
          setAvatar(meRes.data.avatar_url);
          localStorage.setItem('avatar', meRes.data.avatar_url);
        }

        if (!silent) {
          const tenantRes = await axios.get(`${API_URL}/tenants/me`, { headers });
          const heading = tenantRes.data.login_heading || '';
          const subheading = tenantRes.data.login_subheading || '';
          const features = padFeatures(tenantRes.data.login_features || []);
          const server = { heading, subheading, features };
          setLoginHeading(heading);
          setLoginSubheading(subheading);
          setLoginFeatures(features);
          setOriginalLoginContent(server);
          savedLogin.current = server;
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    fetchData(false);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') fetchData(true);
    }, POLL_MS);
    return () => clearInterval(interval);
  }, [fetchData]);

  const hasProfileChanges = fullName !== originalFullName;
  const hasLoginContentChanges = useMemo(
    () =>
      loginHeading !== originalLoginContent.heading ||
      loginSubheading !== originalLoginContent.subheading ||
      !featuresEqual(padFeatures(loginFeatures), padFeatures(originalLoginContent.features)),
    [loginHeading, loginSubheading, loginFeatures, originalLoginContent]
  );

  // Warn before leaving with unsaved changes
  useEffect(() => {
    const handler = (e) => {
      if (hasProfileChanges || hasLoginContentChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasProfileChanges, hasLoginContentChanges]);

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return flash('error', 'Please choose an image file.');
    if (file.size > MAX_IMAGE_BYTES) return flash('error', 'Picture must be smaller than 500KB.');

    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result;
      const previous = avatar;
      setAvatar(dataUrl);
      setUploadingAvatar(true);
      try {
        await axios.put(
          `${API_URL}/auth/me/avatar`,
          { avatar_url: dataUrl },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        localStorage.setItem('avatar', dataUrl);
        window.dispatchEvent(new Event('storage'));
        flash('success', 'Profile picture updated.');
      } catch {
        setAvatar(previous);
        flash('error', 'We couldn’t save your picture. Try again.');
      } finally {
        setUploadingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSave = async () => {
    const trimmed = fullName.trim();
    if (!trimmed) return flash('error', 'Name cannot be empty.');
    setSavingProfile(true);
    try {
      await axios.put(
        `${API_URL}/auth/me`,
        { full_name: trimmed },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFullName(trimmed);
      setOriginalFullName(trimmed);
      savedName.current = trimmed;
      flash('success', 'Profile updated.');
    } catch {
      flash('error', 'We couldn’t update your profile. Try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const updateFeature = (index, field, value) =>
    setLoginFeatures((list) => list.map((f, i) => (i === index ? { ...f, [field]: value } : f)));

  const handleLoginContentSave = async () => {
    setSavingLoginContent(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const meRes = await axios.get(`${API_URL}/auth/me`, { headers });
      const cleaned = loginFeatures.filter((f) => f.title.trim() !== '' || f.description.trim() !== '');
      await axios.put(
        `${API_URL}/tenants/${meRes.data.tenant_id}`,
        { login_heading: loginHeading, login_subheading: loginSubheading, login_features: cleaned },
        { headers }
      );
      const server = { heading: loginHeading, subheading: loginSubheading, features: padFeatures(cleaned) };
      setLoginFeatures(server.features);
      setOriginalLoginContent({ heading: loginHeading, subheading: loginSubheading, features: cleaned });
      savedLogin.current = server;
      flash('success', 'Login page content saved.');
    } catch {
      flash('error', 'We couldn’t save the login page content. Try again.');
    } finally {
      setSavingLoginContent(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6" aria-label="Loading">
        <div className="grid animate-pulse gap-6 lg:grid-cols-3">
          <div className="h-96 rounded-2xl bg-gray-200 dark:bg-gray-800 lg:col-span-2" />
          <div className="h-96 rounded-2xl bg-gray-200 dark:bg-gray-800" />
        </div>
        <div className="h-96 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800" />
      </div>
    );
  }

  const previewFeatures = loginFeatures.filter((f) => f.title.trim() || f.description.trim());

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <Toast message={message} onClose={() => setMessage(null)} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile */}
        <section className={`${CARD} overflow-hidden lg:col-span-2`}>
          <div className="h-28 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500" />
          <div className="px-6 pb-6">
            <div className="-mt-12 flex items-end gap-4">
              <div className="relative shrink-0">
                {avatar ? (
                  <img
                    src={avatar}
                    alt="Your profile"
                    className="h-24 w-24 rounded-full object-cover ring-4 ring-white dark:ring-gray-800"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-3xl font-bold text-white ring-4 ring-white dark:ring-gray-800">
                    {initialsOf(fullName)}
                  </div>
                )}
                {uploadingAvatar && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
                    <Loader2 size={22} className="animate-spin text-white" />
                  </div>
                )}
                <label
                  htmlFor="avatar-upload"
                  title="Change picture"
                  className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm hover:text-indigo-600 focus-within:ring-2 focus-within:ring-indigo-500 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                >
                  <Camera size={15} />
                  <span className="sr-only">Change profile picture</span>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="min-w-0 pb-1">
                <h2 className="truncate text-xl font-bold text-gray-900 dark:text-white">
                  {fullName || 'Your name'}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  {role && (
                    <span className="rounded-lg bg-indigo-500/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-indigo-600 dark:text-indigo-300">
                      {role}
                    </span>
                  )}
                  <span className="truncate">{email}</span>
                </div>
              </div>
            </div>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">JPG or PNG, up to 500KB.</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="full-name" className={LABEL}>
                  Full name
                </label>
                <input
                  id="full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={FIELD}
                />
              </div>
              <div>
                <label htmlFor="email" className={LABEL}>
                  Email
                </label>
                <div className="relative">
                  <input
                    id="email"
                    type="email"
                    value={email}
                    disabled
                    aria-describedby="email-help"
                    className={`${FIELD} pr-9`}
                  />
                  <Lock
                    size={14}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                    aria-hidden="true"
                  />
                  <span id="email-help" className="sr-only">
                    Email cannot be changed here. Contact your administrator.
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-4 border-t border-gray-100 pt-5 dark:border-gray-700">
              {hasProfileChanges && (
                <span className="text-sm text-amber-600 dark:text-amber-400">You have unsaved changes</span>
              )}
              <button
                onClick={handleProfileSave}
                disabled={!hasProfileChanges || savingProfile || !fullName.trim()}
                title={
                  !hasProfileChanges
                    ? 'No changes to save'
                    : !fullName.trim()
                    ? 'Name cannot be empty'
                    : undefined
                }
                className={PRIMARY}
              >
                {savingProfile && <Loader2 size={16} className="animate-spin" />}
                {savingProfile ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </div>
        </section>

        {/* Appearance */}
        <section className={`${CARD} p-6`}>
          <SectionHeader
            icon={Palette}
            tint="bg-violet-500/10 text-violet-500"
            title="Appearance"
            description="Choose how the dashboard looks. This is saved for this browser."
          />
          <div role="group" aria-label="Theme" className="mt-5 grid grid-cols-2 gap-3">
            <ThemeTile
              label="Light"
              icon={Sun}
              active={!isDark}
              onClick={() => { if (isDark) toggleTheme(); }}
              preview="bg-gray-100"
              bar="bg-white"
              line="bg-gray-300"
            />
            <ThemeTile
              label="Dark"
              icon={Moon}
              active={isDark}
              onClick={() => { if (!isDark) toggleTheme(); }}
              preview="bg-gray-900"
              bar="bg-gray-700"
              line="bg-gray-600"
            />
          </div>
        </section>
      </div>

      {/* Login page content */}
      <section className={`${CARD} p-6`}>
        <SectionHeader
          icon={Type}
          tint="bg-indigo-500/10 text-indigo-500"
          title="Login page content"
          description="The text people see when they sign in. Leave a field blank to use the default NOC Platform copy."
        />

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <div className="space-y-5 lg:col-span-3">
            <div>
              <label htmlFor="login-heading" className={LABEL}>
                Heading
              </label>
              <input
                id="login-heading"
                type="text"
                maxLength={80}
                value={loginHeading}
                onChange={(e) => setLoginHeading(e.target.value)}
                placeholder="Welcome back."
                className={FIELD}
              />
            </div>
            <div>
              <label htmlFor="login-sub" className={LABEL}>
                Subheading
              </label>
              <textarea
                id="login-sub"
                rows={2}
                maxLength={200}
                value={loginSubheading}
                onChange={(e) => setLoginSubheading(e.target.value)}
                placeholder="Sign in to manage alerts, jobs and your field teams."
                className={`${FIELD} resize-none`}
              />
            </div>
            <fieldset>
              <legend className={LABEL}>
                Highlights{' '}
                <span className="font-normal text-gray-500 dark:text-gray-400">(up to 3)</span>
              </legend>
              <div className="space-y-2.5">
                {loginFeatures.map((f, i) => (
                  <div key={i} className="grid gap-2 sm:grid-cols-5">
                    <input
                      type="text"
                      maxLength={60}
                      aria-label={`Highlight ${i + 1} title`}
                      value={f.title}
                      onChange={(e) => updateFeature(i, 'title', e.target.value)}
                      placeholder={`Highlight ${i + 1} title`}
                      className={`${FIELD} sm:col-span-2`}
                    />
                    <input
                      type="text"
                      maxLength={120}
                      aria-label={`Highlight ${i + 1} description`}
                      value={f.description}
                      onChange={(e) => updateFeature(i, 'description', e.target.value)}
                      placeholder="Short description"
                      className={`${FIELD} sm:col-span-3`}
                    />
                  </div>
                ))}
              </div>
            </fieldset>
          </div>

          {/* Live preview */}
          <div className="lg:col-span-2">
            <p className="mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-200">Preview</p>
            <div className="h-[calc(100%-1.75rem)] min-h-[18rem] rounded-2xl bg-gradient-to-br from-gray-900 via-indigo-950 to-gray-900 p-6 text-white">
              <h3 className={`text-2xl font-bold leading-tight ${loginHeading ? '' : 'text-white/40'}`}>
                {loginHeading || 'Your heading'}
              </h3>
              <p className={`mt-2 text-sm ${loginSubheading ? 'text-indigo-100/80' : 'text-white/30'}`}>
                {loginSubheading || 'Your subheading appears here.'}
              </p>
              <ul className="mt-6 space-y-3">
                {previewFeatures.length === 0 ? (
                  <li className="text-sm text-white/30">Your highlights appear here.</li>
                ) : (
                  previewFeatures.map((f, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/30 text-indigo-200">
                        <Check size={12} />
                      </span>
                      <div>
                        <p className="text-sm font-semibold">{f.title}</p>
                        {f.description && <p className="text-xs text-indigo-100/70">{f.description}</p>}
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-4 border-t border-gray-100 pt-5 dark:border-gray-700">
          {hasLoginContentChanges && (
            <span className="text-sm text-amber-600 dark:text-amber-400">You have unsaved changes</span>
          )}
          <button
            onClick={handleLoginContentSave}
            disabled={!hasLoginContentChanges || savingLoginContent}
            className={PRIMARY}
          >
            {savingLoginContent && <Loader2 size={16} className="animate-spin" />}
            {savingLoginContent ? 'Saving…' : 'Save login content'}
          </button>
        </div>
      </section>
    </div>
  );
}

/* ---------- small pieces ---------- */

function SectionHeader({ icon: Icon, tint, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <span className={`rounded-xl p-2.5 ${tint}`}>
        <Icon size={20} />
      </span>
      <div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
        {description && (
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{description}</p>
        )}
      </div>
    </div>
  );
}

function ThemeTile({ label, icon: Icon, active, onClick, preview, bar, line }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`relative rounded-xl border-2 p-2 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
        active
          ? 'border-indigo-500 bg-indigo-500/5'
          : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600'
      }`}
    >
      <div className={`flex h-20 gap-1.5 rounded-lg p-2 ${preview}`} aria-hidden="true">
        <div className={`w-1/4 rounded ${bar}`} />
        <div className="flex flex-1 flex-col gap-1.5">
          <div className={`h-2 w-2/3 rounded ${line}`} />
          <div className={`flex-1 rounded ${bar}`} />
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1.5 px-1 pb-0.5 text-sm font-semibold text-gray-700 dark:text-gray-200">
        <Icon size={15} className={active ? 'text-indigo-500' : 'text-gray-400'} /> {label}
      </div>
      {active && (
        <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
          <Check size={12} />
        </span>
      )}
    </button>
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
      {ok ? (
        <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
      ) : (
        <AlertCircle size={18} className="mt-0.5 shrink-0" />
      )}
      <p className="flex-1">{message.text}</p>
      <button onClick={onClose} aria-label="Dismiss" className="opacity-60 hover:opacity-100">
        <X size={16} />
      </button>
    </div>
  );
}
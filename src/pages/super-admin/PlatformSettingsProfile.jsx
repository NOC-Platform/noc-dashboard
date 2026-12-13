import { useState, useEffect } from 'react';
import axios from 'axios';
import { CheckCircle, AlertCircle, Camera, Eye, EyeOff, ShieldCheck, ShieldAlert, Sun, Moon } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const TIMEOUTS = [['5', '5 min'], ['10', '10 min'], ['20', '20 min'], ['30', '30 min'], ['60', '1 hour']];

function Section({ ui, title, about, footer, children }) {
  return (
    <section className={`rounded-2xl border ${ui.card}`}>
      <div className="grid gap-6 p-6 lg:grid-cols-3">
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="text-sm text-slate-500 mt-1 leading-relaxed">{about}</p>
        </div>
        <div className="lg:col-span-2 min-w-0">{children}</div>
      </div>
      {footer && <div className={`flex justify-end px-6 py-4 border-t ${ui.line}`}>{footer}</div>}
    </section>
  );
}

function Button({ tone = 'bg-indigo-600 hover:bg-indigo-500', children, ...props }) {
  return (
    <button type="button" {...props} className={`px-5 py-2.5 rounded-lg text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50 ${tone}`}>
      {children}
    </button>
  );
}

function PasswordField({ ui, label, value, onChange, autoComplete, hint }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="block text-sm font-medium mb-1.5">{label}</label>
      <div className="relative">
        <input aria-label={label} type={show ? 'text' : 'password'} value={value} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} className={ui.input} style={{ paddingRight: 40 }} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-3 text-slate-400">
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {hint && <p className="text-xs text-slate-500 mt-1.5">{hint}</p>}
    </div>
  );
}

export default function PlatformSettingsProfile() {
  const { theme, toggleTheme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const ui = {
    card: isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
    line: isDark ? 'border-slate-800' : 'border-slate-200',
    input: `w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`,
  };

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState('60');
  const [savingTimeout, setSavingTimeout] = useState(false);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSetupData, setMfaSetupData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaLoading, setMfaLoading] = useState(false);

  const token = localStorage.getItem('super_admin_token');
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(`${API_URL}/super-admin/profile`, { headers: { Authorization: `Bearer ${token}` } });
        setFullName(res.data.full_name || 'Platform Owner');
        setEmail(res.data.email || '');
        setAvatarUrl(res.data.avatar_url || '');
        setMfaEnabled(res.data.mfa_enabled || false);
        setSessionTimeout(String(res.data.session_timeout || 60));
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, [token]);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) return flash('error', 'Picture must be smaller than 500KB.');
    const reader = new FileReader();
    reader.onloadend = () => { setAvatarUrl(reader.result); flash('success', 'Picture added. Save your profile to keep it.'); };
    reader.readAsDataURL(file);
  };

  const saveProfile = async (withPassword) => {
    if (withPassword && newPassword.length < 8) return flash('error', 'New password must be at least 8 characters.');
    if (withPassword && !currentPassword) return flash('error', 'Enter your current password.');
    setSavingProfile(true);
    try {
      await axios.put(`${API_URL}/super-admin/profile`, {
        full_name: fullName,
        avatar_url: avatarUrl,
        current_password: withPassword ? currentPassword : null,
        new_password: withPassword ? newPassword : null,
      }, auth);
      if (withPassword) { setCurrentPassword(''); setNewPassword(''); }
      flash('success', withPassword ? 'Password updated.' : 'Profile updated.');
      window.dispatchEvent(new Event('profile-updated'));
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Failed to update profile.');
    } finally { setSavingProfile(false); }
  };

  const handleSaveTimeout = async () => {
    setSavingTimeout(true);
    try {
      await axios.put(`${API_URL}/super-admin/profile`, { session_timeout: parseInt(sessionTimeout, 10) }, auth);
      localStorage.setItem('super_admin_timeout', sessionTimeout);
      flash('success', `Session timeout set to ${sessionTimeout} minutes.`);
      window.dispatchEvent(new Event('profile-updated'));
    } catch { flash('error', 'Failed to save timeout.'); }
    finally { setSavingTimeout(false); }
  };

  const startMfaSetup = async () => {
    setMfaLoading(true);
    try {
      const res = await axios.get(`${API_URL}/super-admin/mfa/setup`, auth);
      setMfaSetupData(res.data);
    } catch { flash('error', 'Failed to initiate MFA setup.'); }
    finally { setMfaLoading(false); }
  };

  const verifyMfaSetup = async () => {
    if (!mfaSetupData || mfaCode.length !== 6) return;
    setMfaLoading(true);
    try {
      await axios.post(`${API_URL}/super-admin/mfa/enable`, { code: mfaCode }, auth);
      setMfaEnabled(true);
      setMfaSetupData(null);
      setMfaCode('');
      flash('success', 'MFA enabled.');
    } catch (err) { flash('error', err.response?.data?.detail || 'Invalid code.'); }
    finally { setMfaLoading(false); }
  };

  const disableMfa = async () => {
    if (!window.confirm('Are you sure you want to disable MFA?')) return;
    setMfaLoading(true);
    try {
      await axios.post(`${API_URL}/super-admin/mfa/disable`, {}, auth);
      setMfaEnabled(false);
      flash('success', 'MFA disabled.');
    } catch { flash('error', 'Failed to disable MFA.'); }
    finally { setMfaLoading(false); }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading profile...</div>;

  return (
    <div className="w-full space-y-6">
      <div className={`rounded-2xl border overflow-hidden ${ui.card}`}>
        <div className="h-28 bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-500" />
        <div className="flex flex-wrap items-end gap-4 px-6 pb-6">
          <div className="relative -mt-12">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className={`w-24 h-24 rounded-2xl object-cover border-4 ${isDark ? 'border-slate-900' : 'border-white'}`} />
            ) : (
              <div className={`w-24 h-24 rounded-2xl border-4 bg-indigo-700 text-white text-3xl font-bold flex items-center justify-center ${isDark ? 'border-slate-900' : 'border-white'}`}>
                {fullName.charAt(0).toUpperCase()}
              </div>
            )}
            <label className={`absolute -bottom-1 -right-1 w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer shadow ${ui.card}`} title="Change picture (max 500KB)">
              <Camera size={14} />
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
          <div className="flex-1 min-w-0 pt-4">
            <h1 className="text-2xl font-bold truncate">{fullName}</h1>
            <p className="text-sm text-slate-500 truncate">{email}</p>
          </div>
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${mfaEnabled ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>
            {mfaEnabled ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
            {mfaEnabled ? 'MFA enabled' : 'MFA not enabled'}
          </span>
        </div>
      </div>

      {message.text && (
        <div role="status" className={`fixed top-6 right-6 z-50 max-w-sm p-4 rounded-xl border shadow-lg flex items-center gap-2 text-sm ${ui.card} ${message.type === 'success' ? 'text-emerald-600' : 'text-red-500'}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}{message.text}
        </div>
      )}

      <Section ui={ui} title="Personal details" about="Your name and picture as they appear in the header." footer={<Button onClick={() => saveProfile(false)} disabled={savingProfile}>{savingProfile ? 'Saving...' : 'Save profile'}</Button>}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="block text-sm font-medium mb-1.5">Full name</span>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={ui.input} />
          </label>
          <label className="block">
            <span className="block text-sm font-medium mb-1.5">Email</span>
            <input value={email} readOnly className={`${ui.input} opacity-60`} />
          </label>
        </div>
      </Section>

      <Section ui={ui} title="Password" about="Change the password you use to sign in." footer={<Button onClick={() => saveProfile(true)} disabled={savingProfile || !newPassword}>Update password</Button>}>
        <div className="grid gap-4 md:grid-cols-2">
          <PasswordField ui={ui} label="Current password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
          <PasswordField ui={ui} label="New password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" hint="At least 8 characters." />
        </div>
      </Section>

      <Section ui={ui} title="Two-factor authentication" about="Protect your admin account with Google or Microsoft Authenticator.">
        {mfaEnabled ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm">Your account asks for a code when you sign in.</p>
            <Button tone="bg-red-600 hover:bg-red-500" onClick={disableMfa} disabled={mfaLoading}>Disable MFA</Button>
          </div>
        ) : !mfaSetupData ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm">Add a second step to keep your account secure.</p>
            <Button onClick={startMfaSetup} disabled={mfaLoading}>{mfaLoading ? 'Loading...' : 'Set up MFA'}</Button>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row gap-6">
            <div className="self-start bg-white p-4 rounded-xl border border-slate-200">
              <QRCodeSVG value={mfaSetupData.qr_code_uri} size={160} />
            </div>
            <div>
              <ol className="list-decimal pl-5 text-sm space-y-1 mb-4">
                <li>Open your authenticator app.</li>
                <li>Scan the QR code.</li>
                <li>Enter the 6-digit code.</li>
              </ol>
              <div className="flex flex-wrap gap-3">
                <div className="w-36">
                  <input aria-label="Authentication code" inputMode="numeric" maxLength={6} placeholder="000000" value={mfaCode} onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))} className={`${ui.input} text-center font-mono tracking-widest`} />
                </div>
                <Button onClick={verifyMfaSetup} disabled={mfaCode.length !== 6 || mfaLoading}>Verify and enable</Button>
              </div>
            </div>
          </div>
        )}
      </Section>

      <Section ui={ui} title="Session timeout" about="Sign out automatically after inactivity. You get a warning 15 seconds before." footer={<Button onClick={handleSaveTimeout} disabled={savingTimeout}>{savingTimeout ? 'Saving...' : 'Save timeout'}</Button>}>
        <div role="radiogroup" aria-label="Session timeout" className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {TIMEOUTS.map(([value, label]) => (
            <button key={value} type="button" role="radio" aria-checked={sessionTimeout === value} onClick={() => setSessionTimeout(value)} className={`py-3 rounded-lg border text-sm font-medium ${sessionTimeout === value ? 'border-indigo-500 ring-1 ring-indigo-500 text-indigo-500' : ui.line}`}>
              {label}
            </button>
          ))}
        </div>
      </Section>

      <Section ui={ui} title="Appearance" about="Choose how the admin console looks.">
        <div className="grid grid-cols-2 gap-4 max-w-md">
          {[['light', 'Light', Sun, '#f1f5f9', '#ffffff'], ['dark', 'Dark', Moon, '#020617', '#1e293b']].map(([id, label, Icon, bg, panel]) => {
            const on = (id === 'dark') === isDark;
            return (
              <button key={id} type="button" aria-pressed={on} onClick={() => { if (!on) toggleTheme(); }} className={`rounded-xl border p-2 text-left ${on ? 'border-indigo-500 ring-1 ring-indigo-500' : ui.line}`}>
                <span className="flex gap-2 h-20 rounded-lg p-2" style={{ background: bg }}>
                  <span className="w-1/4 rounded" style={{ background: panel }} />
                  <span className="flex-1 rounded" style={{ background: panel }} />
                </span>
                <span className="flex items-center gap-2 px-1 pt-2 text-sm font-medium"><Icon size={15} />{label}</span>
              </button>
            );
          })}
        </div>
      </Section>
    </div>
  );
}

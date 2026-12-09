import { useState, useEffect } from 'react';
import axios from 'axios';
import { User, Shield, Save, CheckCircle, Camera, Eye, EyeOff, ShieldCheck, ShieldAlert, Clock, Sun, Moon, Settings } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function PlatformSettingsProfile() {
  const { theme, toggleTheme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Profile State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Session Timeout State
  const [timeout, setTimeout] = useState(() => localStorage.getItem('super_admin_timeout') || '60');
  const [savedTimeout, setSavedTimeout] = useState(() => localStorage.getItem('super_admin_timeout') || '60');

  // MFA State
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSetupData, setMfaSetupData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaLoading, setMfaLoading] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  const fetchProfile = async () => {
    try {
      const res = await axios.get(`${API_URL}/super-admin/profile`, { headers: { Authorization: `Bearer ${token}` } });
      setFullName(res.data.full_name || 'Platform Owner');
      setEmail(res.data.email || '');
      setAvatarUrl(res.data.avatar_url || '');
      setMfaEnabled(res.data.mfa_enabled || false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [token]);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  // ─── AVATAR UPLOAD ───
  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) return flash('error', 'Picture must be smaller than 500KB.');
    const reader = new FileReader();
    reader.onloadend = () => setAvatarUrl(reader.result);
    reader.readAsDataURL(file);
  };

  // ─── SAVE PROFILE & PASSWORD ───
  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      await axios.put(`${API_URL}/super-admin/profile`, {
        full_name: fullName,
        avatar_url: avatarUrl,
        current_password: currentPassword || null,
        new_password: newPassword || null
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      setCurrentPassword('');
      setNewPassword('');
      flash('success', 'Profile updated successfully!');
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  // ─── SAVE TIMEOUT ───
  const handleSaveTimeout = () => {
    localStorage.setItem('super_admin_timeout', timeout);
    setSavedTimeout(timeout);
    flash('success', `Session timeout set to ${timeout} minutes. It will take effect on the next page reload.`);
  };

  // ─── MFA SETUP ───
  const startMfaSetup = async () => {
    setMfaLoading(true);
    try {
      const res = await axios.get(`${API_URL}/super-admin/mfa/setup`, { headers: { Authorization: `Bearer ${token}` } });
      setMfaSetupData(res.data);
    } catch (err) {
      flash('error', 'Failed to initiate MFA setup.');
    } finally {
      setMfaLoading(false);
    }
  };

  const verifyMfaSetup = async () => {
    if (!mfaSetupData || mfaCode.length !== 6) return;
    setMfaLoading(true);
    try {
      await axios.post(`${API_URL}/super-admin/mfa/enable`, {
        code: mfaCode
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      setMfaEnabled(true);
      setMfaSetupData(null);
      setMfaCode('');
      flash('success', 'MFA enabled successfully!');
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Invalid code.');
    } finally {
      setMfaLoading(false);
    }
  };

  const disableMfa = async () => {
    if (!window.confirm("Are you sure you want to disable MFA? This will make your account less secure.")) return;
    setMfaLoading(true);
    try {
      await axios.post(`${API_URL}/super-admin/mfa/disable`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setMfaEnabled(false);
      flash('success', 'MFA disabled.');
    } catch (err) {
      flash('error', 'Failed to disable MFA.');
    } finally {
      setMfaLoading(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin Profile & Security</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Manage your account details, security preferences, and appearance.
        </p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      {/* 2x2 GRID LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CARD 1: PROFILE & PASSWORD */}
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><User size={20} className="text-indigo-500"/> My Profile</h2>
          
          <div className="flex items-center gap-4 pb-4 mb-4 border-b border-slate-200 dark:border-slate-700">
            <div className="relative">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-16 h-16 rounded-full object-cover border-2 border-indigo-500" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xl font-bold">
                  {fullName.charAt(0)}
                </div>
              )}
              <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 w-6 h-6 bg-white dark:bg-slate-700 border-2 border-slate-200 dark:border-slate-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-slate-100 shadow-md">
                <Camera size={12} className="text-slate-700 dark:text-slate-300" />
                <input id="avatar-upload" type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold truncate">{fullName}</p>
              <p className="text-sm text-slate-500 truncate">{email}</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Current Password</label>
              <div className="relative">
                <input 
                  type={showCurrent ? "text" : "password"} 
                  value={currentPassword} 
                  onChange={(e) => setCurrentPassword(e.target.value)} 
                  placeholder="Leave blank to keep current"
                  className={`w-full border rounded-lg p-2 pr-10 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} 
                />
                <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400">
                  {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">New Password</label>
              <div className="relative">
                <input 
                  type={showNew ? "text" : "password"} 
                  value={newPassword} 
                  onChange={(e) => setNewPassword(e.target.value)} 
                  placeholder="Min 8 characters"
                  className={`w-full border rounded-lg p-2 pr-10 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} 
                />
                <button type="button" onClick={() => setShowNew(!showNew)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400">
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button onClick={handleSaveProfile} disabled={savingProfile} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors">
              <Save size={16} /> {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </div>

        {/* CARD 2: SESSION & APPEARANCE */}
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Settings size={20} className="text-amber-500"/> Session & Appearance</h2>
          
          <div className="space-y-6">
            {/* Session Timeout */}
            <div>
              <label className="block text-sm font-medium mb-1 flex items-center gap-2"><Clock size={14}/> Auto Logout Timeout</label>
              <select 
                value={timeout} 
                onChange={(e) => setTimeout(e.target.value)} 
                className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
              >
                <option value="5">5 minutes</option>
                <option value="10">10 minutes</option>
                <option value="20">20 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">Default (1 hour)</option>
              </select>
              <p className="text-xs text-slate-500 mt-1">You will be logged out automatically after this period of inactivity.</p>
              <button onClick={handleSaveTimeout} disabled={timeout === savedTimeout} className={`mt-3 w-full py-2 rounded-lg font-bold text-sm transition-colors ${timeout === savedTimeout ? 'bg-slate-200 dark:bg-slate-800 text-slate-500' : 'bg-amber-600 hover:bg-amber-500 text-white'}`}>
                {timeout === savedTimeout ? 'No Changes' : 'Save Timeout'}
              </button>
            </div>

            {/* Theme Toggle */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
              <label className="block text-sm font-medium mb-2 flex items-center gap-2"><Sun size={14}/> Appearance</label>
              <div className="flex gap-2">
                <button 
                  onClick={() => { if (isDark) toggleTheme(); }} 
                  className={`flex-1 py-2 px-4 rounded border text-sm font-medium flex items-center justify-center gap-2 transition ${!isDark ? 'bg-amber-500 text-white border-amber-500' : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}
                >
                  <Sun size={16} /> Light
                </button>
                <button 
                  onClick={() => { if (!isDark) toggleTheme(); }} 
                  className={`flex-1 py-2 px-4 rounded border text-sm font-medium flex items-center justify-center gap-2 transition ${isDark ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 border-slate-300 text-slate-700'}`}
                >
                  <Moon size={16} /> Dark
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 3: MULTI-FACTOR AUTHENTICATION (Spans 2 columns) */}
        <div className={`p-6 rounded-xl border lg:col-span-2 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2"><Shield size={20} className="text-emerald-500"/> Multi-Factor Authentication</h2>
              <p className="text-sm text-slate-500 mt-1">Secure your admin account with Google or Microsoft Authenticator.</p>
            </div>
            {mfaEnabled ? (
              <span className="flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-xs font-bold rounded-full">
                <ShieldCheck size={14} /> ENABLED
              </span>
            ) : (
              <span className="flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-xs font-bold rounded-full">
                <ShieldAlert size={14} /> DISABLED
              </span>
            )}
          </div>

          {!mfaEnabled ? (
            <div>
              {!mfaSetupData ? (
                <button onClick={startMfaSetup} disabled={mfaLoading} className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-lg font-bold disabled:opacity-50 transition-colors">
                  {mfaLoading ? 'Loading...' : 'Setup MFA'}
                </button>
              ) : (
                <div className="flex flex-col md:flex-row gap-6 items-start mt-4">
                  <div className="bg-white p-4 rounded-lg border border-slate-200">
                    <QRCodeSVG value={mfaSetupData.qr_code_uri} size={160} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-slate-700 dark:text-slate-300 mb-4">
                      1. Open your Authenticator app (e.g., Google Authenticator).<br/>
                      2. Scan the QR code on the left.<br/>
                      3. Enter the 6-digit code generated by the app.
                    </p>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="000000" 
                        maxLength="6"
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        className={`w-32 p-2 text-center tracking-widest text-lg font-mono rounded border ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} 
                      />
                      <button onClick={verifyMfaSetup} disabled={mfaCode.length !== 6 || mfaLoading} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-bold disabled:opacity-50 transition-colors">
                        Verify & Enable
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-4 bg-emerald-500/10 p-4 rounded-lg border border-emerald-500/20">
              <p className="text-sm text-emerald-600 dark:text-emerald-400 font-medium flex-1">
                Your Super Admin account is protected by Multi-Factor Authentication.
              </p>
              <button onClick={disableMfa} disabled={mfaLoading} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg font-bold disabled:opacity-50 transition-colors">
                Disable MFA
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
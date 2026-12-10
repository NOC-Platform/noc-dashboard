import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { User, Shield, CheckCircle, Clock, Sun, Moon, Key, Camera, Eye, EyeOff } from 'lucide-react';

export default function StaffSettings() {
  const location = useLocation();
  // Determine which tab to show based on URL
  const isProfileTab = location.pathname.endsWith('/profile');

  // ─── PROFILE STATE ───
  const [fullName, setFullName] = useState('');
  const [originalFullName, setOriginalFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));

  // ─── PASSWORD STATE ───
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // ─── MFA STATE ───
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSetupData, setMfaSetupData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');

  // ─── THEME & SESSION ───
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [autoLogoutTimeout, setAutoLogoutTimeout] = useState(
    () => localStorage.getItem('autoLogoutTimeout') || '60'
  );
  const [savedTimeout, setSavedTimeout] = useState(
    () => localStorage.getItem('autoLogoutTimeout') || '60'
  );

  // ─── GLOBAL ───
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        setFullName(res.data.full_name || '');
        setOriginalFullName(res.data.full_name || '');
        setEmail(res.data.email || '');
        setRole(res.data.role === 'dispatcher' ? 'Dispatcher' : res.data.role === 'technician' ? 'Engineer' : (res.data.role || ''));
        setMfaEnabled(res.data.mfa_enabled || false);

        if (res.data.avatar_url) {
          setAvatar(res.data.avatar_url);
          localStorage.setItem('avatar', res.data.avatar_url);
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
        setMessage({ type: 'error', text: 'Failed to load settings.' });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      flash('error', 'Profile picture must be smaller than 500KB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result;
      setAvatar(dataUrl);
      try {
        await axios.put(`${API_URL}/auth/me/avatar`, { avatar_url: dataUrl }, { headers: { Authorization: `Bearer ${token}` } });
        localStorage.setItem('avatar', dataUrl);
        window.dispatchEvent(new Event('storage'));
        flash('success', 'Profile picture updated!');
      } catch (err) {
        flash('error', 'Failed to save picture.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSave = async () => {
    setSavingProfile(true);
    try {
      await axios.put(`${API_URL}/auth/me`, { full_name: fullName }, { headers: { Authorization: `Bearer ${token}` } });
      setOriginalFullName(fullName);
      flash('success', 'Profile updated successfully!');
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async () => {
    setSavingPassword(true);
    try {
      await axios.put(`${API_URL}/auth/me/password`, 
        { current_password: currentPassword, new_password: newPassword }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCurrentPassword('');
      setNewPassword('');
      flash('success', 'Password updated successfully!');
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    if (newTheme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  };

  const handleTimeoutSave = () => {
    localStorage.setItem('autoLogoutTimeout', autoLogoutTimeout);
    setSavedTimeout(autoLogoutTimeout);
    flash('success', `Auto-logout set to ${autoLogoutTimeout} minutes.`);
  };

  // ─── MFA ACTIONS ───
  const startMfaSetup = async () => {
    try {
      const res = await axios.get(`${API_URL}/mfa/setup`, { headers: { Authorization: `Bearer ${token}` } });
      setMfaSetupData(res.data);
    } catch (err) {
      flash('error', 'Failed to initiate MFA setup.');
    }
  };

  const verifyMfaSetup = async () => {
    try {
      await axios.post(`${API_URL}/mfa/enable`, { code: mfaCode }, { headers: { Authorization: `Bearer ${token}` } });
      setMfaEnabled(true);
      setMfaSetupData(null);
      setMfaCode('');
      flash('success', 'MFA enabled successfully!');
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Invalid code.');
    }
  };

  const disableMfa = async () => {
    if (!window.confirm("Are you sure you want to disable MFA?")) return;
    try {
      await axios.post(`${API_URL}/mfa/disable`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setMfaEnabled(false);
      flash('success', 'MFA disabled.');
    } catch (err) {
      flash('error', 'Failed to disable MFA.');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><p className="text-gray-500">Loading settings...</p></div>;

  const hasProfileChanges = fullName !== originalFullName;
  const hasTimeoutChanges = autoLogoutTimeout !== savedTimeout;
  const canChangePassword = currentPassword.length > 0 && newPassword.length >= 8;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          {isProfileTab ? 'Profile' : 'Security & MFA'}
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          {isProfileTab ? 'Manage your personal information and password.' : 'Manage your session settings and multi-factor authentication.'}
        </p>
      </div>

      {message.text && (
        <div className={`mb-6 p-4 rounded-lg flex items-center gap-2 ${message.type === 'success' ? 'bg-green-100 dark:bg-green-900/30 border border-green-500 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 border border-red-500 text-red-700 dark:text-red-300'}`}>
          {message.type === 'success' && <CheckCircle size={16} />}
          <span className="text-sm font-medium">{message.text}</span>
        </div>
      )}

      {/* PROFILE TAB VIEW  */}
      {isProfileTab && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* PROFILE CARD */}
          <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
              <User size={20} /> Profile
            </h2>

            <div className="flex items-center gap-4 pb-4 mb-4 border-b border-gray-200 dark:border-gray-700">
              <div className="relative">
                {avatar ? (
                  <img src={avatar} alt="Profile" className="w-20 h-20 rounded-full object-cover border-4 border-blue-500 shadow-lg" />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
                    {fullName ? fullName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 w-7 h-7 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 shadow-md">
                  <Camera size={14} className="text-gray-700 dark:text-gray-300" />
                  <input id="avatar-upload" type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                </label>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-gray-900 dark:text-white truncate">{fullName || 'User'}</h3>
                <p className="text-sm text-gray-500 truncate">{role || ''}</p>
                <p className="text-xs text-gray-400 mt-1">Click the camera icon to change photo</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Full Name</label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Email</label>
                <input type="email" value={email} disabled className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 cursor-not-allowed" />
                <p className="text-xs text-gray-500 mt-1">Contact support to change your email</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Role</label>
                <input type="text" value={role} disabled className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 cursor-not-allowed" />
              </div>

              <button onClick={handleProfileSave} disabled={savingProfile || !hasProfileChanges} className={`w-full py-2 rounded-lg font-bold text-sm transition ${savingProfile || !hasProfileChanges ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white'}`}>
                {savingProfile ? 'Saving...' : hasProfileChanges ? 'Save Profile' : 'No Changes'}
              </button>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Appearance</label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleThemeChange('light')} className={`flex-1 py-2 px-4 rounded border text-sm font-medium flex items-center justify-center gap-2 transition ${theme === 'light' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50'}`}>
                    <Sun size={16} /> Light
                  </button>
                  <button type="button" onClick={() => handleThemeChange('dark')} className={`flex-1 py-2 px-4 rounded border text-sm font-medium flex items-center justify-center gap-2 transition ${theme === 'dark' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50'}`}>
                    <Moon size={16} /> Dark
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* CHANGE PASSWORD CARD */}
          <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm h-fit">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><Key size={20} /> Change Password</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Current Password</label>
                <div className="relative">
                  <input type={showCurrentPassword ? "text" : "password"} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Enter current password" className="w-full p-2 pr-10 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
                  <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600">
                    {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">New Password</label>
                <div className="relative">
                  <input type={showNewPassword ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 8 characters" className="w-full p-2 pr-10 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
                  <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600">
                    {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <button onClick={handlePasswordChange} disabled={savingPassword || !canChangePassword} className={`w-full py-2 rounded-lg font-bold text-sm transition ${savingPassword || !canChangePassword ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white'}`}>
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECURITY & MFA TAB VIEW  */}
      {!isProfileTab && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* SESSION CARD */}
          <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><Clock size={20} /> Session & Security</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Auto Logout Timeout</label>
                <select value={autoLogoutTimeout} onChange={(e) => setAutoLogoutTimeout(e.target.value)} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white">
                  <option value="5">5 minutes</option>
                  <option value="10">10 minutes</option>
                  <option value="20">20 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="60">Default (1 hour)</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">You'll be warned 1 minute before auto-logout.</p>
              </div>
              <button onClick={handleTimeoutSave} disabled={!hasTimeoutChanges} className={`w-full py-2 rounded-lg font-bold text-sm transition ${hasTimeoutChanges ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'}`}>
                {hasTimeoutChanges ? 'Save Session Settings' : 'No Changes to Save'}
              </button>
            </div>
          </div>

          {/* MFA CARD */}
          <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm lg:col-span-2">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2 text-gray-900 dark:text-white"><Shield size={20} /> Multi-Factor Authentication</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Secure your account with Google or Microsoft Authenticator.</p>
              </div>
              {!mfaEnabled && <span className="px-3 py-1 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-xs font-bold rounded-full">DISABLED</span>}
              {mfaEnabled && <span className="px-3 py-1 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs font-bold rounded-full">ENABLED</span>}
            </div>

            {!mfaEnabled ? (
              <div>
                {!mfaSetupData ? (
                  <button onClick={startMfaSetup} className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-bold transition">Setup MFA</button>
                ) : (
                  <div className="flex flex-col md:flex-row gap-6 items-start mt-4">
                    <div className="bg-white p-2 rounded-lg border border-gray-200">
                      <img src={mfaSetupData.qr_code_base64} alt="MFA QR Code" className="w-40 h-40" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">1. Open your Authenticator app.<br/>2. Scan the QR code.<br/>3. Enter the 6-digit code below to verify.</p>
                      <div className="flex gap-2">
                        <input type="text" placeholder="000000" maxLength="6" value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} className="w-32 p-2 text-center tracking-widest text-lg font-mono rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
                        <button onClick={verifyMfaSetup} disabled={mfaCode.length !== 6} className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-bold transition disabled:opacity-50">Verify & Enable</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <p className="text-sm text-green-600 dark:text-green-400 font-medium flex-1">Your account is protected by Multi-Factor Authentication.</p>
                <button onClick={disableMfa} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg font-bold transition">Disable MFA</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
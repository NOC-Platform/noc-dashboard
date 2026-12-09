import { useState, useEffect } from 'react';
import axios from 'axios';
import { Key, Shield, Clock, Eye, EyeOff, ShieldCheck, CheckCircle } from 'lucide-react';
import { useTheme } from '../../ThemeContext';

export default function SecuritySettings() {
  const { isDark } = useTheme();
  const token = localStorage.getItem('token');
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  // State
  const [message, setMessage] = useState({ type: '', text: '' });
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [autoLogoutTimeout, setAutoLogoutTimeout] = useState(() => localStorage.getItem('autoLogoutTimeout') || '60');
  const [savedTimeout, setSavedTimeout] = useState(() => localStorage.getItem('autoLogoutTimeout') || '60');

  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSetupData, setMfaSetupData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        setMfaEnabled(res.data.mfa_enabled || false);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchMe();
  }, [token]);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handlePasswordChange = async () => {
    setSavingPassword(true);
    try {
      await axios.put(`${API_URL}/auth/me/password`, { current_password: currentPassword, new_password: newPassword }, { headers: { Authorization: `Bearer ${token}` } });
      setCurrentPassword(''); setNewPassword('');
      flash('success', 'Password updated!');
    } catch (err) { flash('error', err.response?.data?.detail || 'Failed to update password.'); }
    finally { setSavingPassword(false); }
  };

  const handleTimeoutSave = () => {
    localStorage.setItem('autoLogoutTimeout', autoLogoutTimeout);
    setSavedTimeout(autoLogoutTimeout);
    flash('success', 'Auto-logout timeout saved!');
  };

  const startMfaSetup = async () => {
    try {
      const res = await axios.get(`${API_URL}/mfa/setup`, { headers: { Authorization: `Bearer ${token}` } });
      setMfaSetupData(res.data);
    } catch (err) { flash('error', 'Failed to initiate MFA setup.'); }
  };

  const verifyMfaSetup = async () => {
    try {
      await axios.post(`${API_URL}/mfa/enable`, { code: mfaCode }, { headers: { Authorization: `Bearer ${token}` } });
      setMfaEnabled(true); setMfaSetupData(null); setMfaCode('');
      flash('success', 'MFA enabled!');
    } catch (err) { flash('error', 'Invalid code.'); }
  };

  const disableMfa = async () => {
    if (!window.confirm("Disable MFA? This makes your account less secure.")) return;
    try {
      await axios.post(`${API_URL}/mfa/disable`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setMfaEnabled(false);
      flash('success', 'MFA disabled.');
    } catch (err) { flash('error', 'Failed to disable MFA.'); }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  const canChangePassword = currentPassword.length > 0 && newPassword.length >= 8;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Security & MFA</h1>
        <p className="text-gray-500 dark:text-gray-400">Manage your password, session settings, and multi-factor authentication.</p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg border flex items-center gap-2 ${message.type === 'success' ? 'bg-green-100 border-green-500 text-green-700' : 'bg-red-100 border-red-500 text-red-700'}`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SESSION */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><Clock size={20} /> Session</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Auto Logout Timeout</label>
              <select value={autoLogoutTimeout} onChange={(e) => setAutoLogoutTimeout(e.target.value)} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900">
                <option value="5">5 minutes</option>
                <option value="10">10 minutes</option>
                <option value="20">20 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">1 hour</option>
              </select>
            </div>
            <button onClick={handleTimeoutSave} disabled={autoLogoutTimeout === savedTimeout} className={`w-full py-2 rounded-lg font-bold ${autoLogoutTimeout === savedTimeout ? 'bg-gray-200 dark:bg-gray-700 text-gray-500' : 'bg-blue-600 text-white'}`}>{autoLogoutTimeout === savedTimeout ? 'No Changes' : 'Save Session Settings'}</button>
          </div>
        </div>

        {/* CHANGE PASSWORD */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><Key size={20} /> Change Password</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Current Password</label>
              <div className="relative">
                <input type={showCurrentPassword ? "text" : "password"} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full p-2 pr-10 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900" />
                <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400">{showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">New Password</label>
              <div className="relative">
                <input type={showNewPassword ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full p-2 pr-10 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900" />
                <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400">{showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            </div>
            <button onClick={handlePasswordChange} disabled={savingPassword || !canChangePassword} className={`w-full py-2 rounded-lg font-bold ${savingPassword || !canChangePassword ? 'bg-gray-200 dark:bg-gray-700 text-gray-500' : 'bg-blue-600 text-white'}`}>{savingPassword ? 'Updating...' : 'Update Password'}</button>
          </div>
        </div>

        {/* MFA - RESTORED INSTRUCTIONS HERE */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm lg:col-span-2">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-xl font-bold flex items-center gap-2 text-gray-900 dark:text-white"><Shield size={20} /> Multi-Factor Authentication</h2>
            {!mfaEnabled ? <span className="px-3 py-1 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-xs font-bold rounded-full">DISABLED</span> : <span className="px-3 py-1 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs font-bold rounded-full">ENABLED</span>}
          </div>
          
          {!mfaEnabled ? (
            <div>
              {!mfaSetupData ? (
                <button onClick={startMfaSetup} className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-bold">Setup MFA</button>
              ) : (
                <div className="flex flex-col md:flex-row gap-6 items-start mt-4">
                  <div className="bg-white p-2 rounded-lg border border-gray-200">
                    <img src={mfaSetupData.qr_code_base64} alt="MFA QR Code" className="w-40 h-40" />
                  </div>
                  <div className="flex-1">
                    {/* RESTORED INSTRUCTIONS */}
                    <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
                      1. Open your Authenticator app.<br/>
                      2. Scan the QR code.<br/>
                      3. Enter the 6-digit code below to verify.
                    </p>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="000000" 
                        maxLength="6"
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        className="w-32 p-2 text-center tracking-widest text-lg font-mono rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" 
                      />
                      <button onClick={verifyMfaSetup} disabled={mfaCode.length !== 6} className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-bold transition disabled:opacity-50">
                        Verify & Enable
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <p className="text-sm text-green-600 dark:text-green-400 font-medium flex-1">
                Your account is protected by Multi-Factor Authentication.
              </p>
              <button onClick={disableMfa} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg font-bold transition">
                Disable MFA
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
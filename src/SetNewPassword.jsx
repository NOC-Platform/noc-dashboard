import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Lock, CheckCircle, XCircle, Shield, Eye, EyeOff } from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const PASSWORD_RULES = [
  { key: 'length', label: 'At least 10 characters', test: (p) => p.length >= 10 },
  { key: 'upper', label: 'One uppercase letter (A–Z)', test: (p) => /[A-Z]/.test(p) },
  { key: 'lower', label: 'One lowercase letter (a–z)', test: (p) => /[a-z]/.test(p) },
  { key: 'number', label: 'One number (0–9)', test: (p) => /[0-9]/.test(p) },
  { key: 'special', label: 'One special character (!@#$%^&*)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export default function SetNewPassword() {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState('');
  const [step, setStep] = useState('password');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const e = localStorage.getItem('first_login_email') || '';
    setEmail(e);
    const token = localStorage.getItem('token');
    if (token && !e) {
      axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => setEmail(res.data.email || ''))
        .catch(() => {});
    }
  }, []);

  const allRulesPassed = PASSWORD_RULES.every(r => r.test(newPassword));
  const matches = newPassword && newPassword === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!allRulesPassed) return;
    if (!matches) return;

    const token = localStorage.getItem('token');
    if (!token) {
      setMessage({ type: 'error', text: 'Session expired. Please log in again.' });
      return;
    }

    setSaving(true);
    try {
      await axios.put(
        `${API_URL}/auth/me/password`,
        { current_password: currentPassword, new_password: newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage({ type: 'success', text: 'Password changed successfully!' });
      localStorage.removeItem('first_login_email');
      localStorage.removeItem('first_login_tenant');
      setStep('mfa');
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to change password.' });
    } finally {
      setSaving(false);
    }
  };

  if (step === 'mfa') {
    return <MFAStep onDone={() => navigate('/dashboard')} email={email} />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Set your new password</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {email ? `For ${email}` : 'Welcome! Please create a secure password.'}
          </p>
        </div>

        {message.text && (
          <div className={`mb-4 p-3 rounded-lg border text-sm ${message.type === 'success' ? 'bg-green-100 border-green-500 text-green-700' : 'bg-red-100 border-red-500 text-red-700'}`}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Current (temporary) password
            </label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className="w-full px-3 py-2 pr-10 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(v => !v)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                aria-label={showCurrent ? 'Hide password' : 'Show password'}
              >
                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              New password
            </label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full px-3 py-2 pr-10 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowNew(v => !v)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                aria-label={showNew ? 'Hide password' : 'Show password'}
              >
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Password requirements
            </p>
            {PASSWORD_RULES.map(rule => {
              const passes = rule.test(newPassword);
              return (
                <div key={rule.key} className={`flex items-center gap-2 text-xs ${passes ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                  {passes ? <CheckCircle size={14} /> : <XCircle size={14} />}
                  <span>{rule.label}</span>
                </div>
              );
            })}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Confirm new password
            </label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className={`w-full px-3 py-2 pr-10 rounded-lg border bg-white dark:bg-gray-900 text-gray-900 dark:text-white ${
                  confirmPassword && !matches
                    ? 'border-red-500'
                    : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(v => !v)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {confirmPassword && !matches && (
              <p className="text-xs text-red-500 mt-1">Passwords don't match</p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || !allRulesPassed || !matches}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving...' : 'Set Password & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}

function MFAStep({ onDone, email }) {
  const [mfaData, setMfaData] = useState(null);
  const [code, setCode] = useState('');
  const [enabling, setEnabling] = useState(false);
  const token = localStorage.getItem('token');
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  const startSetup = async () => {
    try {
      const res = await axios.get(`${API_URL}/mfa/setup`, { headers: { Authorization: `Bearer ${token}` } });
      setMfaData(res.data);
    } catch (err) {
      alert('Failed to initiate MFA setup.');
    }
  };

  const verify = async () => {
    setEnabling(true);
    try {
      await axios.post(`${API_URL}/mfa/enable`, { code }, { headers: { Authorization: `Bearer ${token}` } });
      alert('MFA enabled!');
      onDone();
    } catch (err) {
      alert('Invalid code. Try again.');
    } finally {
      setEnabling(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Enable two-factor authentication</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            <strong>Recommended</strong> — adds a second layer of security to your account.
          </p>
        </div>

        {!mfaData ? (
          <div className="space-y-3">
            <button onClick={startSetup} className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold">
              Setup MFA now
            </button>
            <button onClick={onDone} className="w-full py-2.5 rounded-lg text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-gray-700">
              Skip for now
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-center bg-white p-4 rounded-lg">
              <img src={mfaData.qr_code_base64} alt="MFA QR" className="w-48 h-48" />
            </div>
            <p className="text-sm text-gray-500 text-center">
              Scan with Google Authenticator, Microsoft Authenticator, or any TOTP app.
            </p>
            <input
              type="text"
              placeholder="6-digit code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full text-center text-2xl tracking-widest font-mono p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            />
            <button
              onClick={verify}
              disabled={code.length !== 6 || enabling}
              className="w-full py-2.5 rounded-lg bg-green-600 hover:bg-green-500 text-white font-bold disabled:opacity-50"
            >
              {enabling ? 'Verifying...' : 'Verify & Enable'}
            </button>
            <button onClick={onDone} className="w-full text-sm text-gray-500 hover:underline">
              Skip — I'll set up MFA later
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
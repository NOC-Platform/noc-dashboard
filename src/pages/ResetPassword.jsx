import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Lock, CheckCircle, XCircle, Eye, EyeOff, AlertCircle } from 'lucide-react';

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
  const tenantParam = searchParams.get('tenant') || '';

  const [status, setStatus] = useState('checking');
  const [errorMsg, setErrorMsg] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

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

  const allRulesPassed = PASSWORD_RULES.every(r => r.test(newPassword));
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
      // Redirect to the tenant-branded login page (or default if no tenant param)
      setTimeout(() => {
        if (tenantParam) {
          navigate(`/?tenant=${tenantParam}`);
        } else {
          navigate('/');
        }
      }, 2000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl p-8">
        {status === 'checking' && (
          <div className="text-center py-8">
            <p className="text-sm text-gray-500">Verifying reset link...</p>
          </div>
        )}

        {status === 'invalid' && (
          <div className="text-center py-4">
            <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Link expired or invalid</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{errorMsg}</p>
            <button
              onClick={() => navigate(tenantParam ? `/forgot-password?tenant=${tenantParam}` : '/forgot-password')}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold"
            >
              Request a new link
            </button>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center py-4">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Password updated</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              Redirecting to the login page...
            </p>
          </div>
        )}

        {status === 'valid' && (
          <>
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Set a new password</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {email ? `For ${email}` : 'Choose a strong password for your account'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                      confirmPassword && !matches ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(v => !v)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {confirmPassword && !matches && (
                  <p className="text-xs text-red-500 mt-1">Passwords don't match</p>
                )}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg border bg-red-50 border-red-300 text-red-700 dark:bg-red-900/20 dark:border-red-500/50 dark:text-red-300 text-sm flex items-start gap-2">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !allRulesPassed || !matches}
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Updating password...' : 'Update Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
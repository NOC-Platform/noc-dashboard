import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ShieldAlert, AlertCircle, Key } from 'lucide-react';

export default function SuperAdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [step, setStep] = useState('credentials'); // 'credentials' or 'mfa'
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/super-admin/login`, { email, password });
      
      if (res.data.mfa_required) {
        // Switch to MFA input screen
        setStep('mfa');
      } else {
        // No MFA, log them in directly
        localStorage.setItem('super_admin_token', res.data.access_token);
        window.location.href = '/super-admin/dashboard';
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed. Check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMFA = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/super-admin/verify-mfa`, { email, mfa_code: mfaCode });
      localStorage.setItem('super_admin_token', res.data.access_token);
      window.location.href = '/super-admin/dashboard';
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid 2FA code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="bg-gray-900 p-8 rounded-2xl shadow-2xl border border-gray-800 w-full max-w-md relative overflow-hidden">
        
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 via-blue-500 to-teal-400"></div>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-purple-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-purple-500/30">
            {step === 'mfa' ? <Key className="text-purple-400" size={32} /> : <ShieldAlert className="text-purple-400" size={32} />}
          </div>
          <h2 className="text-2xl font-bold text-white">
            {step === 'mfa' ? 'Two-Factor Authentication' : 'Super Admin Access'}
          </h2>
          <p className="text-gray-400 text-sm mt-2">
            {step === 'mfa' ? 'Enter the 6-digit code from your authenticator app' : 'Restricted to SaaS Platform Owners'}
          </p>
        </div>

        {error && (
          <div className="bg-red-900/30 border border-red-500/50 text-red-300 p-3 rounded-lg mb-6 text-sm flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {step === 'credentials' ? (
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-gray-400 text-sm mb-2 font-medium">Super Admin Email</label>
              <input
                type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
                placeholder="owner@nocplatform.com"
              />
            </div>
            <div>
              <label className="block text-gray-400 text-sm mb-2 font-medium">Password</label>
              <input
                type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
                placeholder="••••••••"
              />
            </div>
            <button type="submit" disabled={loading} className="w-full bg-purple-600 hover:bg-purple-500 text-white font-semibold py-3 rounded-lg transition-all shadow-lg shadow-purple-500/20 disabled:opacity-50 mt-4">
              {loading ? 'Authenticating...' : 'Access Platform Control'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyMFA} className="space-y-5">
            <div>
              <label className="block text-gray-400 text-sm mb-2 font-medium">6-Digit Authenticator Code</label>
              <input
                type="text" required maxLength="6" value={mfaCode} onChange={(e) => setMfaCode(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-3 text-white text-center text-2xl tracking-widest font-mono focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
                placeholder="000000"
              />
            </div>
            <button type="submit" disabled={loading || mfaCode.length !== 6} className="w-full bg-purple-600 hover:bg-purple-500 text-white font-semibold py-3 rounded-lg transition-all shadow-lg shadow-purple-500/20 disabled:opacity-50">
              {loading ? 'Verifying...' : 'Verify & Sign In'}
            </button>
            <button type="button" onClick={() => { setStep('credentials'); setMfaCode(''); }} className="w-full text-center text-sm text-gray-400 hover:text-white transition-colors">
              ← Back to Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
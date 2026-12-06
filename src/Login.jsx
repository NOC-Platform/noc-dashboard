import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 1. Login
      const loginRes = await axios.post(`${API_URL}/auth/login`, { email, password });
      const token = loginRes.data.access_token;

      // 2. IMMEDIATELY set token in localStorage (before any navigation)
      localStorage.setItem('token', token);

      // 3. Fetch user role
      const meRes = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const role = meRes.data.role;

      // 4. Small delay to ensure localStorage flush, then navigate
      setTimeout(() => {
        if (role === 'technician') {
          navigate('/engineer', { replace: true });
        } else {
          navigate('/dashboard', { replace: true });
        }
      }, 100);
    } catch (err) {
      if (err.response?.status === 403) {
        setError(err.response.data.detail || 'Your account has been suspended.');
      } else if (err.response?.status === 401) {
        setError('Incorrect email or password.');
      } else {
        setError('Login failed. Please try again.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-gray-900 via-blue-950 to-gray-900 flex items-center justify-center p-4">
      {/* Animated background - network nodes */}
      <div className="absolute inset-0 opacity-30 pointer-events-none">
        <svg width="100%" height="100%" className="animate-pulse" style={{ animationDuration: '4s' }}>
          <defs>
            <radialGradient id="glow">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Nodes */}
          <circle cx="10%" cy="20%" r="3" fill="#3b82f6" className="animate-ping" style={{ animationDuration: '3s' }} />
          <circle cx="85%" cy="15%" r="3" fill="#3b82f6" className="animate-ping" style={{ animationDuration: '4s' }} />
          <circle cx="20%" cy="80%" r="3" fill="#3b82f6" className="animate-ping" style={{ animationDuration: '5s' }} />
          <circle cx="90%" cy="70%" r="3" fill="#3b82f6" className="animate-ping" style={{ animationDuration: '6s' }} />
          <circle cx="50%" cy="10%" r="2" fill="#60a5fa" className="animate-ping" style={{ animationDuration: '2.5s' }} />
          <circle cx="15%" cy="50%" r="2" fill="#60a5fa" className="animate-ping" style={{ animationDuration: '3.5s' }} />
          <circle cx="75%" cy="45%" r="2" fill="#60a5fa" className="animate-ping" style={{ animationDuration: '4.5s' }} />
          {/* Connecting lines */}
          <line x1="10%" y1="20%" x2="50%" y2="10%" stroke="#3b82f6" strokeWidth="0.5" opacity="0.5" />
          <line x1="50%" y1="10%" x2="85%" y2="15%" stroke="#3b82f6" strokeWidth="0.5" opacity="0.5" />
          <line x1="10%" y1="20%" x2="15%" y2="50%" stroke="#3b82f6" strokeWidth="0.5" opacity="0.5" />
          <line x1="15%" y1="50%" x2="20%" y2="80%" stroke="#3b82f6" strokeWidth="0.5" opacity="0.5" />
          <line x1="85%" y1="15%" x2="75%" y2="45%" stroke="#3b82f6" strokeWidth="0.5" opacity="0.5" />
          <line x1="75%" y1="45%" x2="90%" y2="70%" stroke="#3b82f6" strokeWidth="0.5" opacity="0.5" />
          <line x1="50%" y1="10%" x2="75%" y2="45%" stroke="#3b82f6" strokeWidth="0.5" opacity="0.5" />
        </svg>
      </div>

      {/* Grid overlay */}
      <div className="absolute inset-0 opacity-5" style={{
        backgroundImage: 'linear-gradient(#3b82f6 1px, transparent 1px), linear-gradient(90deg, #3b82f6 1px, transparent 1px)',
        backgroundSize: '50px 50px'
      }} />

      {/* Login Card */}
      <div className="relative w-full max-w-md">
        {/* Glowing accent */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-2xl blur opacity-25" />

        <div className="relative bg-gray-900/90 backdrop-blur-xl rounded-2xl shadow-2xl p-8 border border-gray-700/50">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 mb-4 shadow-lg shadow-blue-500/30">
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">NOC Platform</h1>
            <p className="text-sm text-gray-400 mt-1">Enterprise Network Operations</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gray-800/50 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                placeholder="you@isp.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-gray-800/50 border border-gray-600 rounded-lg p-3 pr-12 text-white placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-red-900/30 border border-red-500/50 text-red-200 text-sm p-3 rounded-lg">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full relative bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition-all shadow-lg shadow-blue-500/20"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="text-center text-xs text-gray-500 mt-6">
            Secure access · Powered by NOC Platform
          </p>
        </div>
      </div>
    </div>
  );
}
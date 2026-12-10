import { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertTriangle } from 'lucide-react';

export default function MaintenanceGuard({ children }) {
  const [maintenance, setMaintenance] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [countdown, setCountdown] = useState(15);
  const [hasLoggedOut, setHasLoggedOut] = useState(false);
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) return;

    const checkMaintenance = async () => {
      try {
        const res = await axios.get('https://noc-api-es41.onrender.com/api/v1/super-admin/public/settings');
        if (res.data.maintenance_mode) {
          setMaintenance(res.data);
          setShowPrompt(true);
        } else {
          setMaintenance(null);
          setShowPrompt(false);
          setCountdown(15);
        }
      } catch (err) { /* ignore */ }
    };

    checkMaintenance();
    const interval = setInterval(checkMaintenance, 10000);
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    if (!showPrompt) return;
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [showPrompt, countdown]);

  // When the countdown reaches 0, force-logout the user (clear token + redirect)
  useEffect(() => {
    if (countdown > 0 || !maintenance || hasLoggedOut) return;

    // Clear session and redirect to login
    setHasLoggedOut(true);
    localStorage.removeItem('token');
    localStorage.removeItem('tenant_branding');
    localStorage.removeItem('avatar');

    // Small delay so the countdown page shows "0" before redirect
    setTimeout(() => {
      window.location.href = '/';
    }, 500);
  }, [countdown, maintenance, hasLoggedOut]);

  // Maintenance page (after 15s countdown)
  if (maintenance && countdown <= 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-8 text-center">
          <div className="w-20 h-20 rounded-full bg-indigo-100 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-10 h-10 text-indigo-500" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">{maintenance.maintenance_title}</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-6">{maintenance.maintenance_message}</p>
          <p className="text-xs text-slate-400">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  // 15-second warning prompt
  if (showPrompt && maintenance) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black/80">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-indigo-500" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Maintenance Starting Soon</h2>
          <p className="text-slate-500 mb-6">The platform will enter maintenance mode in <span className="font-bold text-indigo-500">{countdown}</span> seconds.</p>
          <p className="text-xs text-slate-400">Please save your work now to avoid losing progress.</p>
        </div>
      </div>
    );
  }

  return children;
}
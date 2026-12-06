import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Wrench, LogOut, Moon, Sun,
  UserCircle, Menu, X, CheckCircle, BarChart2, Building,
  FileText, Settings, History, TrendingUp, Clock, Home, ListTodo, AlertTriangle
} from 'lucide-react';
import { ThemeContext } from './ThemeContext';
import { useAutoLogout } from './useAutoLogout';

export default function Layout({ children, role }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [userInfo, setUserInfo] = useState({ name: 'Loading...', email: '' });
  const [tenant, setTenant] = useState({ company_name: 'NOC Platform', logo_url: null });

  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') !== 'light');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  // Fetch tenant branding
  useEffect(() => {
    const fetchTenant = async () => {
      try {
        const res = await fetch(`${API_URL}/tenants/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setTenant({
            company_name: data.company_name || 'NOC Platform',
            logo_url: data.logo_url || null,
          });
        }
      } catch (err) {
        console.error('Failed to load tenant branding:', err);
      }
    };
    if (token) fetchTenant();
  }, [token]);

  // Fetch profile on role change AND on pathname change
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const endpoint = role === 'engineer'
          ? `${API_URL}/engineer/me`
          : `${API_URL}/auth/me`;
        const res = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUserInfo({
            name: data.name || data.full_name || 'User',
            email: data.email || ''
          });
        } else {
          setUserInfo({ name: 'User', email: 'Not available' });
        }
      } catch (err) {
        setUserInfo({ name: 'User', email: '' });
      }
    };
    if (token) fetchProfile();
  }, [role, location.pathname, token]);

  // Re-read avatar
  useEffect(() => {
    const handler = () => setAvatar(localStorage.getItem('avatar'));
    window.addEventListener('storage', handler);
    const interval = setInterval(() => setAvatar(localStorage.getItem('avatar')), 500);
    return () => {
      window.removeEventListener('storage', handler);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  // Wrap handleLogout in useCallback so useAutoLogout doesn't re-run on every render
  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    navigate('/');
  }, [navigate]);

  const { showWarning, countdown, abortLogout } = useAutoLogout(handleLogout);

  const adminNav = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={20} /> },
    { name: 'Active Jobs', path: '/jobs', icon: <Wrench size={20} /> },
    { name: 'Engineers', path: '/admin', icon: <Users size={20} /> },
    { name: 'Closed Jobs', path: '/closed-jobs', icon: <CheckCircle size={20} /> },
    { name: 'Analytics', path: '/analytics', icon: <BarChart2 size={20} /> },
    { name: 'SLA Reports', path: '/sla', icon: <Clock size={20} /> },
    { name: 'Customers', path: '/customers', icon: <Building size={20} /> },
    { name: 'System Logs', path: '/logs', icon: <FileText size={20} /> },
    { name: 'Settings', path: '/settings', icon: <Settings size={20} /> },
  ];

  const engineerNav = [
    { name: 'Dashboard', path: '/engineer', icon: <Home size={20} /> },
    { name: 'My Jobs', path: '/engineer/jobs', icon: <ListTodo size={20} /> },
    { name: 'History', path: '/engineer/history', icon: <History size={20} /> },
    { name: 'Performance', path: '/engineer/performance', icon: <TrendingUp size={20} /> },
    { name: 'Profile', path: '/engineer/profile', icon: <UserCircle size={20} /> },
  ];

  const engineerMobileNav = [
    { name: 'Home', path: '/engineer', icon: <Home size={22} /> },
    { name: 'Jobs', path: '/engineer/jobs', icon: <ListTodo size={22} /> },
    { name: 'History', path: '/engineer/history', icon: <History size={22} /> },
    { name: 'Profile', path: '/engineer/profile', icon: <UserCircle size={22} /> },
  ];

  const navItems = role === 'admin' ? adminNav : engineerNav;

  return (
    <ThemeContext.Provider value={{ isDark }}>
      <div className="h-screen flex overflow-hidden bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 border-r transform transition-transform duration-200 ease-in-out overflow-y-auto flex-shrink-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} bg-white border-gray-200 shadow-sm dark:bg-gray-800 dark:border-gray-700`}>
          {/* SIDEBAR HEADER - TENANT BRANDING */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <div className="flex items-center gap-3 min-w-0">
              {tenant.logo_url ? (
                <img
                  src={tenant.logo_url}
                  alt={tenant.company_name}
                  className="w-9 h-9 rounded-lg object-contain flex-shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">
                    {(tenant.company_name || 'N').charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <h1 className="text-sm font-black tracking-wider text-blue-600 dark:text-blue-500 truncate">
                {(tenant.company_name || 'NOC PLATFORM').toUpperCase()}
              </h1>
            </div>
            <button className="md:hidden flex-shrink-0" onClick={() => setSidebarOpen(false)}>
              <X size={20} />
            </button>
          </div>

          <nav className="p-4 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.name}
                onClick={() => { navigate(item.path); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${location.pathname === item.path
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                  }`}
              >
                {item.icon}
                <span>{item.name}</span>
              </button>
            ))}
          </nav>
        </aside>

        <div className="flex-1 flex flex-col min-w-0 h-full">
          <header className="h-16 border-b flex items-center justify-between px-4 md:px-8 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shrink-0">
            <div className="flex items-center gap-4">
              <button className="md:hidden" onClick={() => setSidebarOpen(true)}>
                <Menu size={24} />
              </button>
              <div className="flex items-center gap-2">
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400 hidden md:block">
                  {role === 'admin' ? 'Administrator' : 'Field Engineer'} Workspace
                </div>
                {tenant.logo_url && (
                  <>
                    <span className="hidden md:inline text-gray-300 dark:text-gray-600">·</span>
                    <div className="hidden md:flex items-center gap-2">
                      <img
                        src={tenant.logo_url}
                        alt={tenant.company_name}
                        className="w-5 h-5 rounded object-contain"
                      />
                      <span className="text-sm font-bold text-gray-700 dark:text-gray-300 truncate max-w-[150px]">
                        {tenant.company_name}
                      </span>
                    </div>
                  </>
                )}
              </div>
              <div className="text-sm font-bold text-gray-900 dark:text-white md:hidden">
                {role === 'admin' ? 'Admin' : 'Engineer'}
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-4">
              <button
                onClick={() => setIsDark(!isDark)}
                className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-700 text-yellow-400' : 'hover:bg-gray-200 text-blue-600'}`}
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 focus:outline-none"
                >
                  {avatar ? (
                    <img src={avatar} alt="Profile" className="w-9 h-9 md:w-10 md:h-10 rounded-full object-cover shadow-lg border-2 border-blue-500" />
                  ) : (
                    <div className="w-9 h-9 md:w-10 md:h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
                      {role === 'admin' ? 'A' : 'E'}
                    </div>
                  )}
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-56 rounded-lg shadow-xl z-50 overflow-hidden border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
                    <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                      <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{userInfo.name}</p>
                      <p className="text-xs text-gray-500 truncate">{userInfo.email}</p>
                    </div>
                    <button onClick={() => navigate(role === 'admin' ? '/profile' : '/engineer/profile')} className="w-full text-left px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2">
                      <UserCircle size={16} /> Profile
                    </button>
                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2">
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className={`flex-1 p-4 md:p-6 overflow-y-auto bg-gray-100 dark:bg-gray-900 ${role === 'engineer' ? 'pb-24 md:pb-6' : ''}`}>
            {children}
          </main>

          {role === 'engineer' && (
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 dark:bg-gray-800 dark:border-gray-700 flex justify-around items-center h-16 z-30">
              {engineerMobileNav.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <button
                    key={item.name}
                    onClick={() => navigate(item.path)}
                    className={`flex flex-col items-center justify-center gap-1 flex-1 h-full ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'
                      }`}
                  >
                    {item.icon}
                    <span className="text-[10px] font-medium">{item.name}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>

      {/* AUTO-LOGOUT WARNING MODAL */}
      {showWarning && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-8 h-8 text-orange-500" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Session Expiring</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                You'll be logged out automatically in{' '}
                <span className="font-bold text-orange-500">{countdown}</span>{' '}
                {countdown === 1 ? 'second' : 'seconds'} due to inactivity.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={abortLogout}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg font-bold transition"
                >
                  Stay Logged In
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white py-2.5 rounded-lg font-bold transition"
                >
                  Log Out Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ThemeContext.Provider>
  );
}
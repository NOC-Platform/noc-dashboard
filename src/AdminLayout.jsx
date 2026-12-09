import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Wrench, LogOut, Moon, Sun,
  UserCircle, Menu, X, CheckCircle, BarChart2, Building,
  FileText, Settings, Clock, AlertTriangle, TrendingUp, Activity, UserCog,
  ChevronDown, LifeBuoy
} from 'lucide-react';
import { ThemeContext } from './ThemeContext';
import { useAutoLogout } from './useAutoLogout';

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dispatcherMenuOpen, setDispatcherMenuOpen] = useState(false);
  
  // State for Settings dropdown
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(
    location.pathname.startsWith('/settings')
  );

  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [userInfo, setUserInfo] = useState({ name: 'Loading...', email: '' });

  const [tenant, setTenant] = useState(() => {
    try {
      const cached = localStorage.getItem('tenant_branding');
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return { company_name: 'NOC Platform', logo_url: null };
  });

  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') !== 'light');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchTenant = async () => {
      try {
        const res = await fetch(`${API_URL}/tenants/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const newTenant = {
            company_name: data.company_name || 'NOC Platform',
            logo_url: data.logo_url || null,
          };
          setTenant(newTenant);
          localStorage.setItem('tenant_branding', JSON.stringify(newTenant));
        }
      } catch (err) {
        console.error('Failed to load tenant branding:', err);
      }
    };
    if (token) fetchTenant();
  }, [token]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUserInfo({
            name: data.full_name || data.email || 'User',
            email: data.email || ''
          });

          if (data.avatar_url) {
            setAvatar(data.avatar_url);
            localStorage.setItem('avatar', data.avatar_url);
          } else {
            setAvatar(null);
            localStorage.removeItem('avatar');
          }
        } else {
          setUserInfo({ name: 'User', email: 'Not available' });
        }
      } catch (err) {
        setUserInfo({ name: 'User', email: '' });
      }
    };
    if (token) fetchProfile();
  }, [location.pathname, token]);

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

  const handleLogout = useCallback(async () => {
    try {
      if (token) {
        await fetch(`${API_URL}/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (err) {
      console.error("Failed to record logout audit log:", err);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('tenant_branding');
      localStorage.removeItem('avatar');
      navigate('/');
    }
  }, [navigate, token]);

  const { showWarning, countdown, abortLogout } = useAutoLogout(handleLogout);

  const adminNav = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={20} /> },
    { name: 'Active Jobs', path: '/jobs', icon: <Wrench size={20} /> },
    { name: 'Pending Jobs', path: '/pending-jobs', icon: <Clock size={20} /> },
    { name: 'Engineers', path: '/admin', icon: <Users size={20} /> },
    { name: 'Dispatcher Mgmt', isDropdown: true, icon: <UserCog size={20} /> },
    { name: 'Closed Jobs', path: '/closed-jobs', icon: <CheckCircle size={20} /> },
    { name: 'Analytics', path: '/analytics', icon: <BarChart2 size={20} /> },
    { name: 'Performance', path: '/performance', icon: <TrendingUp size={20} /> },
    { name: 'SLA Reports', path: '/sla', icon: <AlertTriangle size={20} /> },
    { name: 'Customers', path: '/customers', icon: <Building size={20} /> },
    { name: 'System Logs', path: '/logs', icon: <FileText size={20} /> },
    { name: 'Support', path: '/support', icon: <LifeBuoy size={20} /> },
    { 
      name: 'Settings', 
      icon: <Settings size={20} />,
      isSettingsDropdown: true,
      isOpen: settingsMenuOpen,
      toggle: () => setSettingsMenuOpen(!settingsMenuOpen),
      subItems: [
        { name: 'Profile & Branding', path: '/settings/profile' },
        { name: 'Subscription', path: '/settings/subscription' },
        { name: 'Security & MFA', path: '/settings/security' },
      ]
    },
  ];

  return (
    <ThemeContext.Provider value={{ isDark }}>
      <div className="h-screen flex overflow-hidden bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 border-r transform transition-transform duration-200 ease-in-out overflow-y-auto flex-shrink-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} bg-white border-gray-200 shadow-sm dark:bg-gray-800 dark:border-gray-700`}>
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <div className="flex items-center gap-3 min-w-0">
              {tenant.logo_url ? (
                <img src={tenant.logo_url} alt={tenant.company_name} className="w-9 h-9 rounded-lg object-contain flex-shrink-0" />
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
            {adminNav.map((item) => {
              if (item.isDropdown) {
                return (
                  <div key={item.name} className="pt-1">
                    <button
                      onClick={() => setDispatcherMenuOpen(!dispatcherMenuOpen)}
                      className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${
                        location.pathname === '/dispatchers' || location.pathname === '/dispatcher-activity'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {item.icon}
                        <span>{item.name}</span>
                      </div>
                      <ChevronDown 
                        size={16} 
                        className={`transition-transform duration-200 ${dispatcherMenuOpen ? 'rotate-180' : ''}`} 
                      />
                    </button>

                    {dispatcherMenuOpen && (
                      <div className="mt-1 ml-4 pl-4 border-l-2 border-gray-200 dark:border-gray-700 space-y-1">
                        <button
                          onClick={() => { navigate('/dispatchers'); setSidebarOpen(false); }}
                          className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors text-sm ${
                            location.pathname === '/dispatchers'
                              ? 'text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/20'
                              : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700'
                          }`}
                        >
                          <UserCog size={16} />
                          <span>Dispatchers</span>
                        </button>
                        <button
                          onClick={() => { navigate('/dispatcher-activity'); setSidebarOpen(false); }}
                          className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors text-sm ${
                            location.pathname === '/dispatcher-activity'
                              ? 'text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/20'
                              : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700'
                          }`}
                        >
                          <Activity size={16} />
                          <span>Dispatcher Activity</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              if (item.isSettingsDropdown) {
                return (
                  <div key={item.name} className="pt-1">
                    <button
                      onClick={item.toggle}
                      className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${
                        location.pathname.startsWith('/settings')
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {item.icon}
                        <span>{item.name}</span>
                      </div>
                      <ChevronDown 
                        size={16} 
                        className={`transition-transform duration-200 ${item.isOpen ? 'rotate-180' : ''}`} 
                      />
                    </button>

                    {item.isOpen && (
                      <div className="mt-1 ml-4 pl-4 border-l-2 border-gray-200 dark:border-gray-700 space-y-1">
                        {item.subItems.map(sub => (
                          <button
                            key={sub.name}
                            onClick={() => { navigate(sub.path); setSidebarOpen(false); }}
                            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors text-sm ${
                              location.pathname === sub.path
                                ? 'text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/20'
                                : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700'
                            }`}
                          >
                            <span>{sub.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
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
              );
            })}
          </nav>
        </aside>

        <div className="flex-1 flex flex-col min-w-0 h-full">
          <header className="h-16 border-b flex items-center justify-between px-4 md:px-8 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shrink-0">
            <div className="flex items-center gap-4">
              <button className="md:hidden" onClick={() => setSidebarOpen(true)}>
                <Menu size={24} />
              </button>
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400 hidden md:block">
                Network Operations Platform
              </div>
              <div className="text-sm font-bold text-gray-900 dark:text-white md:hidden">
                Admin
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
                      A
                    </div>
                  )}
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-56 rounded-lg shadow-xl z-50 overflow-hidden border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
                    <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                      <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{userInfo.name}</p>
                      <p className="text-xs text-gray-500 truncate">{userInfo.email}</p>
                    </div>
                    <button onClick={() => navigate('/settings/profile')} className="w-full text-left px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2">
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

          <main className="flex-1 p-4 md:p-6 overflow-y-auto bg-gray-100 dark:bg-gray-900">
            {children}
          </main>
        </div>
      </div>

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
                <button onClick={abortLogout} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg font-bold transition">
                  Stay Logged In
                </button>
                <button onClick={handleLogout} className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white py-2.5 rounded-lg font-bold transition">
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
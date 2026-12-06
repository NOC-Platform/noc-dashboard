import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, Wrench, LogOut, Moon, Sun, 
  UserCircle, Menu, X, CheckCircle, BarChart2, Building, 
  FileText, Settings, History, Clock 
} from 'lucide-react';
import { ThemeContext } from './ThemeContext';

export default function Layout({ children, role }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Initialize theme from localStorage
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme') !== 'light';
  });

  // Apply theme to HTML tag
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const navItems = role === 'admin' ? [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={20} /> },
    { name: 'Active Jobs', path: '/jobs', icon: <Wrench size={20} /> },
    { name: 'Engineers', path: '/admin', icon: <Users size={20} /> },
    { name: 'Closed Jobs', path: '/closed-jobs', icon: <CheckCircle size={20} /> },
    { name: 'Analytics', path: '/analytics', icon: <BarChart2 size={20} /> },
    { name: 'SLA Reports', path: '/sla', icon: <Clock size={20} /> },
    { name: 'Customers', path: '/customers', icon: <Building size={20} /> },
    { name: 'System Logs', path: '/logs', icon: <FileText size={20} /> },
    { name: 'Settings', path: '/settings', icon: <Settings size={20} /> },
  ] : [
    { name: 'My Jobs', path: '/engineer', icon: <Wrench size={20} /> },
    { name: 'My History', path: '/engineer/history', icon: <History size={20} /> },
  ];

  return (
    <ThemeContext.Provider value={{ isDark }}>
      <div className={`min-h-screen flex ${isDark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
        
        {/* MOBILE SIDEBAR OVERLAY */}
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* SIDEBAR */}
        <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 border-r transform transition-transform duration-200 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h1 className="text-xl font-black tracking-wider text-blue-600 dark:text-blue-500">NOC PLATFORM</h1>
            <button className="md:hidden" onClick={() => setSidebarOpen(false)}><X size={20}/></button>
          </div>
          
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto h-[calc(100vh-80px)]">
            {navItems.map((item) => (
              <button
                key={item.name}
                onClick={() => { navigate(item.path); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors font-medium text-sm ${
                  location.pathname === item.path 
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

        {/* MAIN CONTENT AREA */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className={`h-16 border-b flex items-center justify-between px-4 md:px-8 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="flex items-center gap-4">
              <button className="md:hidden" onClick={() => setSidebarOpen(true)}>
                <Menu size={24} />
              </button>
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400 hidden md:block">
                {role === 'admin' ? 'Administrator' : 'Field Engineer'} Workspace
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {/* THEME TOGGLE */}
              <button 
                onClick={() => setIsDark(!isDark)} 
                className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-700 text-yellow-400' : 'hover:bg-gray-200 text-blue-600'}`}
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>

              {/* PROFILE DROPDOWN */}
              <div className="relative">
                <button 
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 focus:outline-none"
                >
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
                    {role === 'admin' ? 'A' : 'E'}
                  </div>
                </button>

                {showProfileMenu && (
                  <div className={`absolute right-0 mt-2 w-48 rounded-lg shadow-xl z-50 overflow-hidden border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                      <p className="text-sm font-bold">Test User</p>
                      <p className="text-xs text-gray-500">tech1@testisp.com</p>
                    </div>
                    <button onClick={() => navigate('/profile')} className="w-full text-left px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2">
                      <UserCircle size={16} /> Profile Settings
                    </button>
                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2">
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className={`flex-1 p-4 md:p-6 overflow-y-auto ${isDark ? 'bg-gray-900' : 'bg-gray-100'}`}>
            {children}
          </main>
        </div>
      </div>
    </ThemeContext.Provider>
  );
}
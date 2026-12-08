import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Building2, LogOut, LayoutDashboard, Users, CreditCard, BarChart3, ShieldAlert } from 'lucide-react';

export default function SuperAdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [adminInfo, setAdminInfo] = useState({ name: 'Platform Owner', email: 'owner@nocplatform.com' });

  // We use a different token name so it doesn't conflict with tenant logins
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    if (!token) {
      navigate('/super-admin/login');
    }
  }, [token, navigate]);

  const handleLogout = () => {
    localStorage.removeItem('super_admin_token');
    navigate('/super-admin/login');
  };

  const navItems = [
    { name: 'Tenants', path: '/super-admin/dashboard', icon: <Building2 size={20} /> },
    { name: 'Global Analytics', path: '/super-admin/analytics', icon: <BarChart3 size={20} /> },
    { name: 'Billing', path: '/super-admin/billing', icon: <CreditCard size={20} /> },
    { name: 'System Health', path: '/super-admin/health', icon: <ShieldAlert size={20} /> },
  ];

  return (
    <div className="h-screen flex overflow-hidden bg-gray-900 text-white">
      <aside className="w-64 border-r border-gray-800 bg-gray-950 flex flex-col">
        <div className="p-6 border-b border-gray-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
            <span className="font-bold text-white text-lg">SA</span>
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Super Admin</h1>
            <p className="text-xs text-gray-500">SaaS Control Panel</p>
          </div>
        </div>

        <nav className="p-4 space-y-2 flex-1">
          {navItems.map((item) => (
            <button
              key={item.name}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors font-medium text-sm ${
                location.pathname === item.path
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <div className="mb-4 px-2">
            <p className="text-sm font-bold text-white">{adminInfo.name}</p>
            <p className="text-xs text-gray-500">{adminInfo.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 bg-gray-800 hover:bg-red-600 text-gray-300 hover:text-white py-2 rounded-lg transition-colors font-medium text-sm"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-gray-900">
        {children}
      </main>
    </div>
  );
}
import { useState, useEffect } from 'react';
import axios from 'axios';
import { Building2, Users, Ticket, Activity, TrendingUp } from 'lucide-react';
import { useSuperAdminTheme } from './SuperAdminThemeContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

export default function SuperAdminDashboard() {
  const { theme } = useSuperAdminTheme();
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const isDark = theme === 'dark';

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const res = await axios.get(`${API_URL}/super-admin/tenants`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTenants(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTenants();
  }, [token]);

  // MOCK DATA FOR CHARTS (To be replaced with real API data later)
  const usageData = [
    { name: 'Jan', tickets: 400, users: 240 },
    { name: 'Feb', tickets: 300, users: 139 },
    { name: 'Mar', tickets: 200, users: 980 },
    { name: 'Apr', tickets: 278, users: 390 },
    { name: 'May', tickets: 189, users: 480 },
    { name: 'Jun', tickets: 239, users: 380 },
  ];

  const tierData = [
    { name: 'Starter', value: tenants.filter(t => t.subscription_tier === 'starter').length || 1 },
    { name: 'Growth', value: tenants.filter(t => t.subscription_tier === 'growth').length || 0 },
    { name: 'Enterprise', value: tenants.filter(t => t.subscription_tier === 'enterprise').length || 0 },
  ];

  const COLORS = ['#6366f1', '#10b981', '#f59e0b'];

  const tooltipStyle = { 
    backgroundColor: isDark ? '#1e293b' : '#fff', 
    borderColor: isDark ? '#334155' : '#e2e8f0', 
    color: isDark ? '#fff' : '#000',
    borderRadius: '8px'
  };

  if (loading) return <div className="p-8 text-center animate-pulse">Loading Analytics...</div>;

  return (
    <div className="space-y-6">
      
      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Tenants</p>
              <h3 className="text-3xl font-bold mt-2">{tenants.length}</h3>
            </div>
            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-500"><Building2 size={20} /></div>
          </div>
        </div>
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Active Users</p>
              <h3 className="text-3xl font-bold mt-2">142</h3>
            </div>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500"><Users size={20} /></div>
          </div>
        </div>
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Tickets Processed</p>
              <h3 className="text-3xl font-bold mt-2">12,450</h3>
            </div>
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500"><Ticket size={20} /></div>
          </div>
        </div>
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Platform Health</p>
              <h3 className="text-3xl font-bold mt-2 text-emerald-500">99.9%</h3>
            </div>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500"><Activity size={20} /></div>
          </div>
        </div>
      </div>

      {/* CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Area Chart */}
        <div className={`lg:col-span-2 p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="text-indigo-500" size={20} />
            <h2 className="text-lg font-bold">Platform Utilization Trend</h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={usageData}>
                <defs>
                  <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#334155" : "#e2e8f0"} />
                <XAxis dataKey="name" stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} />
                <YAxis stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="tickets" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorTickets)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tier Pie Chart */}
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <h2 className="text-lg font-bold mb-6">Tenants by Tier</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={tierData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {tierData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-2 text-sm">
            {tierData.map((t, i) => (
              <div key={t.name} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }}></div>
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>{t.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
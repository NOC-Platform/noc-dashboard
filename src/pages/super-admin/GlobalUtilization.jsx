import { useState } from 'react';
import { Activity, Users, Database, Server, BarChart3 } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

export default function GlobalUtilization() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const utilizationData = [
    { name: 'Jan', tickets: 4000, users: 2400 },
    { name: 'Feb', tickets: 3000, users: 1398 },
    { name: 'Mar', tickets: 2000, users: 9800 },
    { name: 'Apr', tickets: 2780, users: 3908 },
    { name: 'May', tickets: 1890, users: 4800 },
    { name: 'Jun', tickets: 2390, users: 3800 },
    { name: 'Jul', tickets: 3490, users: 4300 },
  ];

  const tenantUsage = [
    { name: 'Test ISP', tickets: 1200, users: 45, storage: 80 },
    { name: 'Ecoband', tickets: 850, users: 30, storage: 45 },
    { name: 'Tizeti', tickets: 1500, users: 60, storage: 95 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Global Tenant Utilization</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Monitor platform-wide resource consumption and tenant activity.</p>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Tickets</p>
              <h3 className="text-3xl font-bold mt-2">24.5k</h3>
            </div>
            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-500"><BarChart3 size={20} /></div>
          </div>
        </div>
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Active Users</p>
              <h3 className="text-3xl font-bold mt-2">1,204</h3>
            </div>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500"><Users size={20} /></div>
          </div>
        </div>
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Storage Used</p>
              <h3 className="text-3xl font-bold mt-2">45 GB</h3>
            </div>
            <div className="p-2 bg-orange-500/10 rounded-lg text-orange-500"><Database size={20} /></div>
          </div>
        </div>
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Uptime</p>
              <h3 className="text-3xl font-bold mt-2 text-emerald-500">99.99%</h3>
            </div>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500"><Server size={20} /></div>
          </div>
        </div>
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <h2 className="text-lg font-bold mb-6">Platform Activity Trend</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={utilizationData}>
                <defs>
                  <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#334155" : "#e2e8f0"} />
                <XAxis dataKey="name" stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} />
                <YAxis stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', color: isDark ? '#fff' : '#000' }} />
                <Area type="monotone" dataKey="tickets" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorTickets)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <h2 className="text-lg font-bold mb-6">Top Tenants by Usage</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tenantUsage} layout="vertical" margin={{ left: 40, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? "#334155" : "#e2e8f0"} />
                <XAxis type="number" stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} width={80} />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', color: isDark ? '#fff' : '#000' }} cursor={{ fill: isDark ? '#334155' : '#f1f5f9' }} />
                <Bar dataKey="tickets" name="Tickets" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
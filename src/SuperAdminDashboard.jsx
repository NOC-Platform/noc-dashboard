import { useState, useEffect } from 'react';
import axios from 'axios';
import { Building2, Users, Ticket, Activity, TrendingUp, Filter } from 'lucide-react';
import { useSuperAdminTheme } from './SuperAdminThemeContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

export default function SuperAdminDashboard() {
  const { theme } = useSuperAdminTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('6months');
  const isDark = theme === 'dark';

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${API_URL}/super-admin/dashboard/stats?timeframe=${timeframe}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setData(res.data);
      } catch (err) {
        console.error("Failed to load stats:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [token, timeframe]);

  const tooltipStyle = { 
    backgroundColor: isDark ? '#1e293b' : '#fff', 
    borderColor: isDark ? '#334155' : '#e2e8f0', 
    color: isDark ? '#fff' : '#000',
    borderRadius: '8px'
  };

  const FilterButtons = () => (
    <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg overflow-x-auto">
      {['today', 'yesterday', 'week', 'last_week', 'last_month', '6months'].map((t) => (
        <button
          key={t}
          onClick={() => setTimeframe(t)}
          className={`px-2 py-1 text-[10px] font-bold uppercase rounded-md transition-colors whitespace-nowrap ${
            timeframe === t 
              ? 'bg-indigo-600 text-white shadow-sm' 
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          {t.replace('_', ' ')}
        </button>
      ))}
    </div>
  );

  if (loading && !data) return <div className="p-8 text-center animate-pulse">Loading Analytics...</div>;

  const kpis = data?.kpis || { total_tenants: 0, active_users: 0, tickets_processed: 0, platform_health: '0%', tiers: { starter: 0, growth: 0, enterprise: 0 } };
  const observability = data?.observability || [];
  const userActivity = data?.user_activity || [];

  const tierData = [
    { name: 'Starter', value: kpis.tiers?.starter || 0 },
    { name: 'Growth', value: kpis.tiers?.growth || 0 },
    { name: 'Enterprise', value: kpis.tiers?.enterprise || 0 },
  ];
  
  const COLORS = ['#6366f1', '#10b981', '#f59e0b'];

  return (
    <div className="space-y-4">
      
      {/* KPI CARDS - Reduced Padding & Font Size */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Tenants</p>
              <h3 className="text-2xl font-bold mt-1">{kpis.total_tenants}</h3>
            </div>
            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-500"><Building2 size={18} /></div>
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Active Users</p>
              <h3 className="text-2xl font-bold mt-1">{kpis.active_users}</h3>
            </div>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500"><Users size={18} /></div>
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Tickets Processed</p>
              <h3 className="text-2xl font-bold mt-1">{kpis.tickets_processed}</h3>
            </div>
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500"><Ticket size={18} /></div>
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Platform Health</p>
              <h3 className="text-2xl font-bold mt-1 text-emerald-500">{kpis.platform_health}</h3>
            </div>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500"><Activity size={18} /></div>
          </div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 pt-2">
        <h2 className="text-md font-bold">Platform Overview</h2>
        <FilterButtons />
      </div>

      {/* 2x2 GRIDS - Reduced Heights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* 1. Observability */}
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-sm">Observability</h3>
            <span className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{timeframe.replace('_', ' ').toUpperCase()}</span>
          </div>
          <div className="flex flex-col gap-3">
             <div className="flex justify-between items-center">
               <div>
                 <p className={`text-[10px] uppercase tracking-wider font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Tickets / Requests</p>
                 <p className="text-lg font-bold">{observability.reduce((acc, curr) => acc + curr.requests, 0)}</p>
               </div>
               <div className="w-1/2 h-10">
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={observability}>
                     <Line type="monotone" dataKey="requests" stroke="#3b82f6" strokeWidth={2} dot={false} />
                   </LineChart>
                 </ResponsiveContainer>
               </div>
             </div>
             
             <div className="flex justify-between items-center border-t pt-3 border-slate-100 dark:border-slate-800">
               <div>
                 <p className={`text-[10px] uppercase tracking-wider font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Function Invocations</p>
                 <p className="text-lg font-bold">0</p>
               </div>
               <div className="w-1/2 h-10">
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={observability}>
                     <Line type="monotone" dataKey="invocations" stroke="#3b82f6" strokeWidth={2} dot={false} />
                   </LineChart>
                 </ResponsiveContainer>
               </div>
             </div>

             <div className="flex justify-between items-center border-t pt-3 border-slate-100 dark:border-slate-800">
               <div>
                 <p className={`text-[10px] uppercase tracking-wider font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Error Rate</p>
                 <p className="text-lg font-bold text-emerald-500">0%</p>
               </div>
               <div className="w-1/2 h-10">
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={observability}>
                     <Line type="monotone" dataKey="errors" stroke="#10b981" strokeWidth={2} dot={false} />
                   </LineChart>
                 </ResponsiveContainer>
               </div>
             </div>
          </div>
        </div>

        {/* 2. Users */}
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-center mb-4">
            <div>
              <p className={`text-[10px] uppercase font-bold tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Users</p>
              <h3 className="text-xl font-bold flex items-center gap-2">
                {kpis.active_users.toLocaleString()} 
                <span className="text-[10px] font-medium text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">+12.4%</span>
              </h3>
            </div>
            <button className="text-[10px] bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded font-bold uppercase tracking-wide">
              Details
            </button>
          </div>
          
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userActivity}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#334155" : "#e2e8f0"} />
                <XAxis dataKey="date" stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} tick={{ fontSize: 9 }} />
                <YAxis stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} tick={{ fontSize: 9 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="unique_pages" stroke="#3b82f6" strokeWidth={2} name="Unique Pages" />
                <Line type="monotone" dataKey="unique_queries" stroke="#06b6d4" strokeWidth={2} name="Unique Queries" />
              </LineChart>
            </ResponsiveContainer>
          </div>
          
          <div className="flex justify-center gap-4 mt-2 text-[10px]">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Unique pages</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-cyan-500"></div>
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Unique queries</span>
            </div>
          </div>
        </div>

        {/* 3. Platform Utilization Trend */}
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="text-indigo-500" size={18} />
            <h2 className="text-sm font-bold">Platform Utilization Trend</h2>
          </div>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={userActivity}>
                <defs>
                  <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#334155" : "#e2e8f0"} />
                <XAxis dataKey="date" stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} tick={{ fontSize: 9 }} />
                <YAxis stroke={isDark ? "#94a3b8" : "#64748b"} tickLine={false} axisLine={false} tick={{ fontSize: 9 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="unique_pages" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorTickets)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Tenants by Tier */}
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <h2 className="text-sm font-bold mb-4">Tenants by Tier</h2>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={tierData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5} dataKey="value">
                  {tierData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-1 text-[10px]">
            {tierData.map((t, i) => (
              <div key={t.name} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i] }}></div>
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>{t.name}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
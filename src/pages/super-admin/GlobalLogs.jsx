import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { AlertTriangle, Info, Filter, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function GlobalLogs() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  // Read URL parameters to determine which view to show
  const [searchParams] = useSearchParams();
  const isTenantView = searchParams.get('tab') === 'tenant';

  const [globalLogs, setGlobalLogs] = useState([]);
  const [tenantLogs, setTenantLogs] = useState([]);
  
  // Loading states
  const [loading, setLoading] = useState(true);
  const [isSilentRefreshing, setIsSilentRefreshing] = useState(false);

  // Filters for Tenant Logs
  const [tierFilter, setTierFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  
  // Use a ref to track the interval so we can clear it properly
  const intervalRef = useRef(null);

  const fetchLogs = async (isSilent = false) => {
    if (isSilent) {
      setIsSilentRefreshing(true);
    } else {
      setLoading(true);
    }

    const token = localStorage.getItem('super_admin_token');
    const headers = { Authorization: `Bearer ${token}` };

    try {
      if (isTenantView) {
        const res = await axios.get(
          `${API_URL}/super-admin/logs/tenants?tier=${tierFilter}&category=${categoryFilter}`, 
          { headers }
        );
        setTenantLogs(res.data);
      } else {
        const res = await axios.get(`${API_URL}/super-admin/logs/global`, { headers });
        setGlobalLogs(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch logs", err);
    } finally {
      setLoading(false);
      setIsSilentRefreshing(false);
    }
  };

  // Handle Polling (Auto-refresh every 5 seconds)
  useEffect(() => {
    // 1. Initial fetch (shows the loading spinner)
    fetchLogs(false);

    // 2. Set up silent polling
    intervalRef.current = setInterval(() => {
      fetchLogs(true);
    }, 5000);

    // 3. Cleanup on unmount or when filters change
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isTenantView, tierFilter, categoryFilter]);

  const formatDate = (isoString) => {
    return new Date(isoString).toLocaleString(undefined, {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  };

  // Color coding helper for Tenant Logs
  const getLogStyle = (log) => {
    const text = `${log.level} ${log.action}`.toLowerCase();
    
    if (text.includes('error') || text.includes('fail') || text.includes('blocked')) {
      return {
        icon: <AlertTriangle size={18} className="text-red-500" />,
        badge: isDark ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-700',
        text: isDark ? 'text-red-400' : 'text-red-700',
      };
    }
    if (text.includes('success') || text.includes('login') || text.includes('created')) {
      return {
        icon: <CheckCircle2 size={18} className="text-emerald-500" />,
        badge: isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-700',
        text: isDark ? 'text-emerald-400' : 'text-emerald-700',
      };
    }
    if (text.includes('warning') || text.includes('update') || text.includes('delete')) {
      return {
        icon: <AlertTriangle size={18} className="text-amber-500" />,
        badge: isDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-100 text-amber-700',
        text: isDark ? 'text-amber-400' : 'text-amber-700',
      };
    }
    
    // Default Info (Blue)
    return {
      icon: <Info size={18} className="text-blue-500" />,
      badge: isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600',
      text: isDark ? 'text-slate-300' : 'text-slate-700',
    };
  };

  const activeLogs = !isTenantView ? globalLogs : tenantLogs;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">
          {isTenantView ? 'Tenant Logs' : 'System Logs'}
        </h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {isTenantView 
            ? 'Monitor platform-wide errors, security alerts, and issues for all tenants.' 
            : 'Monitor platform-wide events, security alerts, and Super Admin activity.'}
        </p>
      </div>

      {/* FILTERS (Only show on Tenant View) */}
      {isTenantView && (
        <div className={`p-4 rounded-xl border flex flex-wrap gap-4 items-center justify-between ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter size={16} className={isDark ? 'text-slate-400' : 'text-slate-500'} />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            
            <select value={tierFilter} onChange={(e) => setTierFilter(e.target.value)} className={`px-3 py-1.5 rounded-lg border text-sm outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}>
              <option value="all">All Plans (Tiers)</option>
              <option value="starter">Starter</option>
              <option value="growth">Growth</option>
              <option value="enterprise">Enterprise</option>
            </select>

            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className={`px-3 py-1.5 rounded-lg border text-sm outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}>
              <option value="all">All Error Categories</option>
              <option value="auth">Login & Auth Issues</option>
              <option value="api">API Failures</option>
              <option value="webhook">Webhook Failures</option>
              <option value="database">Database Errors</option>
              <option value="security">Security & MFA Alerts</option>
              <option value="performance">Performance & Timeouts</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            {/* Silent Refresh Indicator */}
            {isSilentRefreshing && (
              <span className={`text-xs flex items-center gap-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                <RefreshCw size={12} className="animate-spin" /> Syncing...
              </span>
            )}
            <button 
              onClick={() => fetchLogs(false)} 
              className={`p-2 rounded-lg border transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}
              title="Manual Refresh"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      )}

      {/* LOG LIST CONTAINER */}
      <div className={`rounded-xl border flex flex-col overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        
        {/* Sticky Table Header */}
        <div className={`px-6 py-3 border-b flex justify-between text-xs font-semibold uppercase tracking-wider ${isDark ? 'bg-slate-900/50 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
          <span>Log Event</span>
          <span>Timestamp</span>
        </div>

        {/* INNER SCROLL AREA */}
        <div className="max-h-[600px] overflow-y-auto custom-scrollbar">
          <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
            
            {loading && activeLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-500">Loading logs...</div>
            ) : activeLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No logs found matching your criteria.</div>
            ) : (
              activeLogs.map(log => {
                // For Global View, use the simpler logic. For Tenant View, use the advanced color logic.
                const styles = isTenantView ? getLogStyle(log) : {
                  icon: log.level === 'error' ? <AlertTriangle size={18} className="text-red-500"/> : <Info size={18} className="text-blue-500" />,
                  badge: isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600',
                  text: isDark ? 'text-slate-300' : 'text-slate-600'
                };

                return (
                  <div key={log.id} className={`p-5 flex items-start gap-4 transition-colors ${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
                    
                    {/* Icon */}
                    <div className="mt-0.5 flex-shrink-0">
                      {styles.icon}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-sm text-slate-900 dark:text-white">
                            {!isTenantView ? log.service : log.tenant_name}
                          </p>
                          
                          {isTenantView && (
                            <>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${styles.badge}`}>
                                {log.tier}
                              </span>
                              <span className={`text-xs font-medium px-2 py-0.5 rounded ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                                {log.user_email}
                              </span>
                            </>
                          )}
                        </div>
                        
                        {/* Timestamp - UPDATED FOR HIGH VISIBILITY */}
                        <span className={`text-xs flex-shrink-0 font-bold tracking-wide ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {formatDate(log.timestamp)}
                        </span>
                      </div>
                      
                      {/* Action/Message */}
                      <p className={`text-sm font-medium ${styles.text} ${!isTenantView ? (isDark ? 'text-slate-300' : 'text-slate-600') : ''}`}>
                        {!isTenantView ? log.message : log.action.replace(/_/g, ' ').toUpperCase()}
                      </p>
                      
                      {/* JSON Details */}
                      {log.details && Object.keys(log.details).length > 0 && (
                        <div className={`mt-2 p-3 rounded-lg text-xs font-mono overflow-x-auto ${isDark ? 'bg-slate-900 text-slate-400 border border-slate-800' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>
                          {JSON.stringify(log.details, null, 2)}
                        </div>
                      )}
                    </div>

                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Custom Scrollbar Styling */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: ${isDark ? '#0f172a' : '#f1f5f9'}; 
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: ${isDark ? '#334155' : '#cbd5e1'}; 
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: ${isDark ? '#475569' : '#94a3b8'}; 
        }
      `}</style>
    </div>
  );
}
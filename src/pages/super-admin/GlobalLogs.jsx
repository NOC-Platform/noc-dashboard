import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { FileText, AlertTriangle, Info, Filter, RefreshCw } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function GlobalLogs() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  // Read URL parameters (e.g., ?tab=tenant)
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');
  const isTenantView = urlTab === 'tenant';

  // If the URL has ?tab=tenant, default to tenant. Otherwise, default to global.
  const [activeTab, setActiveTab] = useState(isTenantView ? 'tenant' : 'global');
  const [globalLogs, setGlobalLogs] = useState([]);
  const [tenantLogs, setTenantLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters for Tenant Logs
  const [tierFilter, setTierFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  // Sync state if the URL changes (e.g., clicking from the sidebar)
  useEffect(() => {
    setActiveTab(isTenantView ? 'tenant' : 'global');
  }, [isTenantView]);

  const fetchGlobalLogs = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/super-admin/logs/global`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGlobalLogs(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTenantLogs = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/super-admin/logs/tenants?tier=${tierFilter}&category=${categoryFilter}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTenantLogs(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'global') {
      fetchGlobalLogs();
    } else {
      fetchTenantLogs();
    }
  }, [activeTab, tierFilter, categoryFilter]);

  const formatDate = (isoString) => {
    return new Date(isoString).toLocaleString(undefined, {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  };

  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    // Update the URL so the sidebar highlighting matches
    if (tab === 'tenant') {
      setSearchParams({ tab: 'tenant' });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          {isTenantView ? 'Tenant Logs' : (activeTab === 'global' ? 'System Logs' : 'System Logs')}
        </h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {isTenantView 
            ? 'Monitor platform-wide errors, security alerts, and issues for all tenants.' 
            : 'Monitor platform-wide events, security alerts, and tenant errors.'}
        </p>
      </div>

      {/* Only show tabs if viewing the main System Logs page */}
      {!isTenantView && (
        <div className={`flex border-b gap-6 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <button
            onClick={() => handleTabSwitch('global')}
            className={`py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'global' ? 'border-indigo-500 text-indigo-500' : `border-transparent ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}`}
          >
            Global & Super Admin Logs
          </button>
          <button
            onClick={() => handleTabSwitch('tenant')}
            className={`py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'tenant' ? 'border-indigo-500 text-indigo-500' : `border-transparent ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}`}
          >
            Tenant Logs
          </button>
        </div>
      )}

      {/* FILTERS (Only show on Tenant Tab OR if URL is ?tab=tenant) */}
      {activeTab === 'tenant' && (
        <div className={`p-4 rounded-xl border flex flex-wrap gap-4 items-center ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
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

          <button onClick={fetchTenantLogs} className={`p-2 rounded-lg border ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
            <RefreshCw size={16} />
          </button>
        </div>
      )}

      {/* LOG LIST */}
      <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
          
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading logs...</div>
          ) : (activeTab === 'global' ? globalLogs.length === 0 : tenantLogs.length === 0) ? (
            <div className="p-8 text-center text-slate-500">No logs found matching your criteria.</div>
          ) : (
            (activeTab === 'global' ? globalLogs : tenantLogs).map(log => (
              <div key={log.id} className={`p-4 flex items-start gap-4 ${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
                
                {/* Icon based on level */}
                <div className={`mt-1 ${log.level === 'error' ? 'text-red-500' : log.level === 'warning' ? 'text-orange-500' : 'text-blue-500'}`}>
                  {log.level === 'error' ? <AlertTriangle size={18}/> : log.level === 'warning' ? <AlertTriangle size={18}/> : <Info size={18}/>}
                </div>

                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm">
                        {activeTab === 'global' ? log.service : `${log.tenant_name} (${log.tier})`}
                      </p>
                      {activeTab === 'tenant' && (
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                          {log.user_email}
                        </span>
                      )}
                    </div>
                    <span className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                      {formatDate(log.timestamp)}
                    </span>
                  </div>
                  
                  <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    {activeTab === 'global' ? log.message : log.action.replace(/_/g, ' ').toUpperCase()}
                  </p>
                  
                  {/* Show JSON details if they exist */}
                  {log.details && Object.keys(log.details).length > 0 && (
                    <div className={`mt-2 p-2 rounded text-xs font-mono overflow-x-auto ${isDark ? 'bg-slate-900 text-slate-400' : 'bg-slate-100 text-slate-600'}`}>
                      {JSON.stringify(log.details)}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import axios from 'axios';
import { Key, Copy, RefreshCw, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function ApiKeys() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [actionModal, setActionModal] = useState({ type: null, tenant: null });
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  const fetchKeys = async () => {
    try {
      const res = await axios.get(`${API_URL}/super-admin/api-keys`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setKeys(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKeys();
  }, []);

  const handleCopy = (key, id) => {
    navigator.clipboard.writeText(key);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000); // Reset after 2s
  };

  const handleRegenerate = async () => {
    if (!actionModal.tenant) return;
    setActionLoading(true);
    try {
      await axios.post(`${API_URL}/super-admin/api-keys/${actionModal.tenant.tenant_id}/regenerate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchKeys();
      setActionModal({ type: null, tenant: null });
    } catch (err) {
      alert("Failed to regenerate key");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevoke = async () => {
    if (!actionModal.tenant) return;
    setActionLoading(true);
    try {
      // UPDATED URL: Added /revoke to the end
      await axios.delete(`${API_URL}/super-admin/api-keys/${actionModal.tenant.tenant_id}/revoke`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchKeys();
      setActionModal({ type: null, tenant: null });
    } catch (err) {
      console.error("Revoke Error:", err.response?.data || err.message);
      alert(`Failed to revoke key: ${err.response?.data?.detail || err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 relative">
      <div>
        <h1 className="text-2xl font-bold">API Keys</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Manage Zabbix integration keys for all tenants.
        </p>
      </div>

      <div className={`rounded-xl border flex flex-col overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`hidden md:grid grid-cols-12 gap-4 px-6 py-3 text-xs font-bold uppercase tracking-wider border-b ${isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
          <div className="col-span-4">Tenant</div>
          <div className="col-span-5">Zabbix API Key</div>
          <div className="col-span-3 text-right">Actions</div>
        </div>

        <div className="max-h-[600px] overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading keys...</div>
          ) : keys.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No tenants found.</div>
          ) : (
            <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {keys.map((k) => (
                <div key={k.tenant_id} className={`grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-4 md:items-center ${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
                  
                  {/* Tenant Info */}
                  <div className="col-span-4 flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-slate-800' : 'bg-indigo-50'}`}>
                      <Key size={16} className="text-indigo-500" />
                    </div>
                    <div className="flex flex-col">
                      <span className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{k.company_name || k.tenant_name}</span>
                      <span className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{k.tenant_name}</span>
                    </div>
                  </div>

                  {/* API Key */}
                  <div className="col-span-5 flex items-center gap-2">
                    {k.zabbix_api_key ? (
                      <div className={`flex items-center justify-between w-full max-w-md px-3 py-2 rounded-lg border font-mono text-xs ${isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                        <span className="truncate">{k.zabbix_api_key}</span>
                        <button 
                          onClick={() => handleCopy(k.zabbix_api_key, k.tenant_id)}
                          className="ml-2 p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors"
                          title="Copy to clipboard"
                        >
                          {copiedId === k.tenant_id ? <CheckCircle2 size={14} className="text-emerald-500" /> : <Copy size={14} />}
                        </button>
                      </div>
                    ) : (
                      <span className={`text-xs font-bold px-2 py-1 rounded ${isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-100 text-red-600'}`}>
                        Revoked / Missing
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="col-span-3 flex md:justify-end gap-2">
                    <button 
                      onClick={() => setActionModal({ type: 'regenerate', tenant: k })}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg border flex items-center gap-1 transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-300 hover:bg-slate-100 text-slate-700'}`}
                    >
                      <RefreshCw size={12} /> Regenerate
                    </button>
                    <button 
                      onClick={() => setActionModal({ type: 'revoke', tenant: k })}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg border flex items-center gap-1 transition-colors ${isDark ? 'border-red-900/50 hover:bg-red-500/10 text-red-400' : 'border-red-200 hover:bg-red-50 text-red-600'}`}
                    >
                      <Trash2 size={12} /> Revoke
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CONFIRMATION MODAL */}
      {actionModal.type && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className={`w-full max-w-md rounded-2xl shadow-2xl p-6 border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${actionModal.type === 'revoke' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                <AlertTriangle size={20} />
              </div>
              <h2 className="text-lg font-bold">
                {actionModal.type === 'regenerate' ? 'Regenerate API Key?' : 'Revoke API Key?'}
              </h2>
            </div>

            <p className={`text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {actionModal.type === 'regenerate' 
                ? `This will invalidate the current Zabbix API key for ${actionModal.tenant.company_name || actionModal.tenant.tenant_name}. Any existing Zabbix integrations will immediately stop working until the new key is updated.`
                : `This will completely remove the API key for ${actionModal.tenant.company_name || actionModal.tenant.tenant_name}. Incoming webhooks from Zabbix will be rejected.`
              }
            </p>

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setActionModal({ type: null, tenant: null })} 
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}
                disabled={actionLoading}
              >
                Cancel
              </button>
              <button 
                onClick={actionModal.type === 'regenerate' ? handleRegenerate : handleRevoke}
                disabled={actionLoading}
                className={`px-4 py-2 rounded-lg font-bold text-white transition-colors disabled:opacity-50 ${actionModal.type === 'revoke' ? 'bg-red-600 hover:bg-red-500' : 'bg-amber-500 hover:bg-amber-400'}`}
              >
                {actionLoading ? 'Processing...' : actionModal.type === 'regenerate' ? 'Yes, Regenerate' : 'Yes, Revoke'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
import { useState, useEffect } from 'react';
import axios from 'axios';
import { Mail, Plus, Edit, Trash2, Building2 } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import EmailBuilder from './EmailBuilder';

export default function TenantEmail() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const [campaigns, setCampaigns] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingCampaign, setEditingCampaign] = useState(null); 

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  const fetchData = async () => {
    try {
      const [campRes, tenRes, indRes] = await Promise.all([
        axios.get(`${API_URL}/email-services/campaigns?scope=tenant`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/email-services/tenants`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/email-services/industries`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setCampaigns(campRes.data);
      setTenants(tenRes.data);
      setIndustries(indRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [token]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this campaign?')) return;
    try {
      await axios.delete(`${API_URL}/email-services/campaigns/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData();
    } catch (err) { alert('Failed to delete.'); }
  };

  const getAudienceLabel = (c) => {
    if (!c.audience || !c.audience.type || c.audience.type === 'all') return 'All Tenants';
    if (c.audience.type === 'tenants') {
      const count = (c.audience.tenant_ids || []).length;
      return count > 0 ? `${count} Tenant${count > 1 ? 's' : ''}` : 'No Tenants Selected';
    }
    if (c.audience.type === 'industries') {
      const count = (c.audience.industry_ids || []).length;
      return count > 0 ? `${count} Industr${count > 1 ? 'ies' : 'y'}` : 'No Industries Selected';
    }
    return 'Custom Target';
  };

  if (editingCampaign) {
    return (
      <EmailBuilder 
        campaign={editingCampaign} 
        tenants={tenants || []}
        industries={industries || []}
        onBack={() => setEditingCampaign(null)} 
        onSave={fetchData}
        isTenantView={true}
      />
    );
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className={`p-6 rounded-xl border flex justify-between items-center ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="text-indigo-500" /> Tenant Email Campaigns
          </h1>
          <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Create custom, targeted emails for specific tenants or industries.
          </p>
        </div>
        <button onClick={() => setEditingCampaign({})} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold flex items-center gap-2">
          <Plus size={16} /> New Custom Email
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-500 animate-pulse">Loading...</div>
      ) : campaigns.length === 0 ? (
        <div className={`p-12 text-center rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <Mail size={48} className={`mx-auto mb-4 ${isDark ? 'text-slate-700' : 'text-slate-300'}`} />
          <h3 className="text-lg font-bold mb-2">No tenant emails yet</h3>
          <p className={`text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Send a targeted message to just one tenant or an entire industry.</p>
          <button onClick={() => setEditingCampaign({})} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold">Create Custom Email</button>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map(c => (
            <div key={c.id} className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-bold">{c.name}</h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-500/10 text-indigo-500">
                    {getAudienceLabel(c)}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    c.status === 'sent' ? 'bg-emerald-500/10 text-emerald-500' : 
                    c.status === 'tested' ? 'bg-orange-500/10 text-orange-500' : 
                    'bg-slate-500/10 text-slate-500'
                  }`}>{c.status}</span>
                </div>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Subject: {c.subject}</p>
                {c.sent_at && <p className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Sent {new Date(c.sent_at).toLocaleString()} to {c.recipient_count} admins</p>}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setEditingCampaign(c)} className={`p-2 rounded-lg ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`} title="Edit"><Edit size={16} /></button>
                <button onClick={() => handleDelete(c.id)} className="p-2 rounded-lg text-red-500 hover:bg-red-500/10" title="Delete"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
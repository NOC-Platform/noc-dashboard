import { useState, useEffect } from 'react';
import axios from 'axios';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import EmailBuilder from './EmailBuilder';
import CampaignGrid from './CampaignGrid';
import { CheckCircle, AlertCircle } from 'lucide-react';

export default function TenantEmail() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const [campaigns, setCampaigns] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [activeTemplates, setActiveTemplates] = useState([]);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [customTemplates, setCustomTemplates] = useState([]);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');
  const headers = { headers: { Authorization: `Bearer ${token}` } };

  const fetchData = async () => {
    const [campRes, tenRes, indRes, actRes, custRes] = await Promise.allSettled([
      axios.get(`${API_URL}/email-services/campaigns?scope=tenant`, headers),
      axios.get(`${API_URL}/email-services/tenants`, headers),
      axios.get(`${API_URL}/email-services/industries`, headers),
      axios.get(`${API_URL}/super-admin/active-templates/tenant`, headers),
      axios.get(`${API_URL}/super-admin/custom-templates?scope=tenant`, headers),
    ]);

    if (campRes.status === 'fulfilled') setCampaigns(campRes.value.data);
    if (tenRes.status === 'fulfilled') setTenants(tenRes.value.data);
    if (indRes.status === 'fulfilled') setIndustries(indRes.value.data);
    if (actRes.status === 'fulfilled') setActiveTemplates(actRes.value.data.active_ids || []);
    if (custRes.status === 'fulfilled') setCustomTemplates(custRes.value.data || []);

    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [token]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this campaign?')) return;
    try {
      await axios.delete(`${API_URL}/email-services/campaigns/${id}`, headers);
      fetchData();
    } catch (err) { alert('Failed to delete.'); }
  };

  const getAudienceLabel = (c) => {
    const a = c.audience;
    if (!a || !a.type || a.type === 'all') return 'All Tenants';
    const t = (a.tenant_ids || []).length;
    const i = (a.industry_ids || []).length;
    const parts = [];
    if (t) parts.push(`${t} Tenant${t > 1 ? 's' : ''}`);
    if (i) parts.push(`${i} Industr${i > 1 ? 'ies' : 'y'}`);
    return parts.length ? parts.join(' + ') : 'No Recipients Selected';
  };

  const handleSaveActive = async () => {
    try {
      await axios.put(`${API_URL}/super-admin/active-templates/tenant`, { active_ids: activeTemplates }, headers);
      setMessage({ type: 'success', text: 'Active templates saved!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save active templates.' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  if (editingCampaign) {
    return (
      <EmailBuilder
        campaign={editingCampaign}
        tenants={tenants || []}
        industries={industries || []}
        customTemplates={customTemplates}
        onBack={() => setEditingCampaign(null)}
        onSave={fetchData}
        isTenantView={true}
        activeTemplateIds={activeTemplates}
      />
    );
  }

  return (
    <div className="w-full space-y-4">
      {message.text && (
        <div className={`p-3 rounded-lg flex items-center gap-2 text-sm border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-500' : 'bg-red-500/10 border-red-500/40 text-red-500'}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />} {message.text}
        </div>
      )}
      <CampaignGrid
        campaigns={campaigns}
        loading={loading}
        isDark={isDark}
        onCreate={() => setEditingCampaign({})}
        onEdit={setEditingCampaign}
        onDelete={handleDelete}
        getAudienceLabel={getAudienceLabel}
        createLabel="New Custom Email"
        emptyTitle="No tenant emails yet"
        emptyText="Send a targeted message to just one tenant or an entire industry."
        activeTemplateIds={activeTemplates}
        onActiveTemplatesChange={setActiveTemplates}
        onSaveActiveTemplates={handleSaveActive}
        customTemplates={customTemplates}
      />
    </div>
  );
}
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import EmailBuilder from './EmailBuilder';
import CampaignGrid from './CampaignGrid';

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
  const headers = { headers: { Authorization: `Bearer ${token}` } };

  const fetchData = async () => {
    // allSettled: one failing request must not blank out the others
    const [campRes, tenRes, indRes] = await Promise.allSettled([
      axios.get(`${API_URL}/email-services/campaigns?scope=tenant`, headers),
      axios.get(`${API_URL}/email-services/tenants`, headers),
      axios.get(`${API_URL}/email-services/industries`, headers),
    ]);

    if (campRes.status === 'fulfilled') setCampaigns(campRes.value.data);
    else console.error('Failed to load campaigns:', campRes.reason);
    if (tenRes.status === 'fulfilled') setTenants(tenRes.value.data);
    else console.error('Failed to load tenants:', tenRes.reason);
    if (indRes.status === 'fulfilled') setIndustries(indRes.value.data);
    else console.error('Failed to load industries:', indRes.reason);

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

  // Shows both tenants and industries when a campaign targets a mix of the two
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
    <div className="max-w-6xl">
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
      />
    </div>
  );
}

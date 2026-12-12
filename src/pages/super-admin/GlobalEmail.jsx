import { useState, useEffect } from 'react';
import axios from 'axios';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import EmailBuilder from './EmailBuilder';
import CampaignGrid from './CampaignGrid';

export default function GlobalEmail() {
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
    // allSettled: a failing tenants/industries call must not stop the campaign list from loading
    const [campRes, tenRes, indRes] = await Promise.allSettled([
      axios.get(`${API_URL}/email-services/campaigns?scope=global`, headers),
      axios.get(`${API_URL}/email-services/tenants`, headers),
      axios.get(`${API_URL}/email-services/industries`, headers),
    ]);

    if (campRes.status === 'fulfilled') setCampaigns(campRes.value.data);
    else console.error('Failed to load campaigns:', campRes.reason);

    if (tenRes.status === 'fulfilled') setTenants(tenRes.value.data);
    if (indRes.status === 'fulfilled') setIndustries(indRes.value.data);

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

  if (editingCampaign) {
    return (
      <EmailBuilder
        campaign={editingCampaign}
        tenants={tenants}
        industries={industries}
        onBack={() => setEditingCampaign(null)}
        onSave={fetchData}
        isTenantView={false}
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
        createLabel="New Broadcast"
        emptyTitle="No broadcasts yet"
        emptyText="Create your first global newsletter to reach all your tenants."
      />
    </div>
  );
}

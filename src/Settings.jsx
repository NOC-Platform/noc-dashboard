import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';
import { User, Building, Shield, CheckCircle, Upload } from 'lucide-react';

export default function Settings() {
  const [companyName, setCompanyName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [zabbixKey, setZabbixKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  // Load current tenant info
  useEffect(() => {
    const fetchTenant = async () => {
      try {
        const res = await axios.get(`${API_URL}/tenants/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setCompanyName(res.data.company_name || '');
        setLogoUrl(res.data.logo_url || '');
        setZabbixKey(res.data.zabbix_api_key || '');
      } catch (err) {
        console.error('Failed to load tenant settings:', err);
        setMessage({ type: 'error', text: 'Failed to load tenant settings.' });
      } finally {
        setLoading(false);
      }
    };
    fetchTenant();
  }, [token]);

  // Handle logo upload (file → base64)
  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file size (max 500KB)
    if (file.size > 500 * 1024) {
      setMessage({ type: 'error', text: 'Logo must be smaller than 500KB.' });
      return;
    }
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Save branding changes
  const handleSave = async () => {
    setSaving(true);
    setMessage({ type: '', text: '' });
    
    try {
      const meRes = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const tenantId = meRes.data.tenant_id;
      
      await axios.put(`${API_URL}/tenants/${tenantId}`, 
        { company_name: companyName, logo_url: logoUrl },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setMessage({ type: 'success', text: 'Branding saved successfully! Refresh the login page to see the update.' });
      
      // Auto-clear message after 4 seconds
      setTimeout(() => setMessage({ type: '', text: '' }), 4000);
    } catch (err) {
      console.error('Save error:', err);
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to save branding.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Layout role="admin">
        <div className="flex items-center justify-center h-full">
          <p className="text-gray-500">Loading settings...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout role="admin">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-500 dark:text-gray-400">Manage your account and system preferences.</p>
      </div>

      {message.text && (
        <div className={`mb-6 p-4 rounded-lg flex items-center gap-2 ${
          message.type === 'success' 
            ? 'bg-green-100 dark:bg-green-900/30 border border-green-500 text-green-700 dark:text-green-300' 
            : 'bg-red-100 dark:bg-red-900/30 border border-red-500 text-red-700 dark:text-red-300'
        }`}>
          {message.type === 'success' && <CheckCircle size={16} />}
          <span className="text-sm font-medium">{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Card */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            <User size={20} /> Profile
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Full Name</label>
              <input 
                type="text" 
                defaultValue="Test Admin" 
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Email</label>
              <input 
                type="email" 
                defaultValue="admin@testisp.com" 
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Role</label>
              <input 
                type="text" 
                defaultValue="Administrator" 
                disabled
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 cursor-not-allowed" 
              />
            </div>
          </div>
        </div>

        {/* Company Branding Card */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            <Building size={20} /> Company Branding
          </h2>
          <div className="space-y-4">
            {/* Logo Upload */}
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Company Logo</label>
              <div className="flex items-center gap-4">
                {logoUrl ? (
                  <img 
                    src={logoUrl} 
                    alt="Company logo" 
                    className="w-16 h-16 rounded-xl object-cover border-2 border-gray-200 dark:border-gray-600"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                    <Building size={24} className="text-gray-400" />
                  </div>
                )}
                <label className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition">
                  <Upload size={14} /> Upload Logo
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleLogoUpload} 
                    className="hidden" 
                  />
                </label>
              </div>
              <p className="text-xs text-gray-500 mt-2">PNG or JPG, max 500KB. Appears on your login page.</p>
            </div>

            {/* Company Name */}
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Company Name</label>
              <input 
                type="text" 
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., Apex Networks Ghana"
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" 
              />
            </div>

            {/* Zabbix API Key */}
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Zabbix API Key</label>
              <input 
                type="password" 
                value={zabbixKey}
                disabled
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 cursor-not-allowed font-mono text-xs" 
              />
              <p className="text-xs text-gray-500 mt-1">Used by Zabbix to send alerts. Contact support to rotate.</p>
            </div>

            {/* Save Button */}
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white py-2.5 rounded-lg font-bold transition"
            >
              {saving ? 'Saving...' : 'Save Branding Changes'}
            </button>
          </div>
        </div>

        {/* Security Card */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm lg:col-span-2">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            <Shield size={20} /> Security
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Current Password</label>
              <input 
                type="password" 
                placeholder="Enter current password"
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">New Password</label>
              <input 
                type="password" 
                placeholder="Enter new password"
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" 
              />
            </div>
          </div>
          <button className="mt-4 bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded-lg text-sm font-medium">
            Update Password
          </button>
        </div>
      </div>
    </Layout>
  );
}
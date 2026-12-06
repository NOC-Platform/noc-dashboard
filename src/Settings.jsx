import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';
import { User, Building, Shield, CheckCircle, Upload, Clock, Sun, Moon, Key } from 'lucide-react';

export default function Settings() {
  const [companyName, setCompanyName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [zabbixKey, setZabbixKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Theme and session preferences (persisted in localStorage)
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [autoLogoutTimeout, setAutoLogoutTimeout] = useState(() => {
    return localStorage.getItem('autoLogoutTimeout') || '60';
  });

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
      setTimeout(() => setMessage({ type: '', text: '' }), 4000);
    } catch (err) {
      console.error('Save error:', err);
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to save branding.' });
    } finally {
      setSaving(false);
    }
  };

  // Theme toggle — applies instantly, no reload
  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Auto-logout timeout change
  const handleTimeoutChange = (value) => {
    setAutoLogoutTimeout(value);
    localStorage.setItem('autoLogoutTimeout', value);
    setMessage({ type: 'success', text: `Auto-logout set to ${value} minutes. Will take effect on next page load.` });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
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
        <div className={`mb-6 p-4 rounded-lg flex items-center gap-2 ${message.type === 'success'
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

            {/* Appearance / Theme */}
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Appearance</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleThemeChange('light')}
                  className={`flex-1 py-2 px-4 rounded border text-sm font-medium flex items-center justify-center gap-2 transition ${theme === 'light'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                >
                  <Sun size={16} /> Light
                </button>
                <button
                  type="button"
                  onClick={() => handleThemeChange('dark')}
                  className={`flex-1 py-2 px-4 rounded border text-sm font-medium flex items-center justify-center gap-2 transition ${theme === 'dark'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                >
                  <Moon size={16} /> Dark
                </button>
              </div>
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
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  value={zabbixKey}
                  disabled
                  className="flex-1 p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 cursor-not-allowed font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(zabbixKey);
                    setMessage({ type: 'success', text: 'API key copied!' });
                    setTimeout(() => setMessage({ type: '', text: '' }), 2000);
                  }}
                  className="px-3 py-2 text-sm bg-gray-200 dark:bg-gray-700 rounded text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition"
                >
                  Copy
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Used by Zabbix to send alerts.</p>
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

        {/* Session & Security */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm lg:col-span-2">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            <Clock size={20} /> Session & Security
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Auto Logout Timeout</label>
              <select
                value={autoLogoutTimeout}
                onChange={(e) => handleTimeoutChange(e.target.value)}
                className="w-full md:w-64 p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white"
              >
                <option value="10">10 minutes</option>
                <option value="20">20 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">Default (1 hour)</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">
                You'll be warned 1 minute before auto-logout, with 10 seconds to stay logged in.
              </p>
            </div>
          </div>
        </div>

        {/* Password Change */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm lg:col-span-2">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            <Key size={20} /> Change Password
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

        {/* MFA Card (ScaFFolded for future) */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm lg:col-span-2">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            <Shield size={20} /> Multi-Factor Authentication (Coming Soon)
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            MFA (Authenticator App, Email, SMS) will be available in the next release.
          </p>
        </div>
      </div>
    </Layout>
  );
}
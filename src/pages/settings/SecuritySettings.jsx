import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Shield, Clock, Eye, EyeOff, CheckCircle, Building, Upload, ShieldAlert, ShieldCheck, Copy, CreditCard } from 'lucide-react';
import { useTheme } from '../../ThemeContext';

export default function SecuritySettings() {
  const { isDark } = useTheme();
  const token = localStorage.getItem('token');
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  const [message, setMessage] = useState({ type: '', text: '' });
  const [autoLogoutTimeout, setAutoLogoutTimeout] = useState(() => localStorage.getItem('autoLogoutTimeout') || '60');
  const [savedTimeout, setSavedTimeout] = useState(() => localStorage.getItem('autoLogoutTimeout') || '60');

  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSetupData, setMfaSetupData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [loading, setLoading] = useState(true);

  const [companyName, setCompanyName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [originalCompanyName, setOriginalCompanyName] = useState('');
  const [originalLogoUrl, setOriginalLogoUrl] = useState('');
  const [zabbixKey, setZabbixKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);

  const [plans, setPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);

  const stateRef = useRef({ companyName });
  stateRef.current = { companyName };

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [meRes, tenantRes] = await Promise.all([
          axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/tenants/me`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        setMfaEnabled(meRes.data.mfa_enabled || false);
        setCompanyName(tenantRes.data.company_name || '');
        setOriginalCompanyName(tenantRes.data.company_name || '');
        setLogoUrl(tenantRes.data.logo_url || '');
        setOriginalLogoUrl(tenantRes.data.logo_url || '');
        setZabbixKey(tenantRes.data.zabbix_api_key || '');
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [token]);

  // Fetch subscription plans dynamically from the backend
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const res = await axios.get(`${API_URL}/super-admin/public/subscription-plans`);
        setPlans(res.data || []);
      } catch (err) {
        console.error('Failed to load subscription plans:', err);
      } finally {
        setLoadingPlans(false);
      }
    };
    fetchPlans();
  }, []);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleTimeoutSave = () => {
    localStorage.setItem('autoLogoutTimeout', autoLogoutTimeout);
    setSavedTimeout(autoLogoutTimeout);
    flash('success', 'Auto-logout timeout saved!');
  };

  const startMfaSetup = async () => {
    try {
      const res = await axios.get(`${API_URL}/mfa/setup`, { headers: { Authorization: `Bearer ${token}` } });
      setMfaSetupData(res.data);
    } catch (err) {
      flash('error', 'Failed to initiate MFA setup.');
    }
  };

  const verifyMfaSetup = async () => {
    try {
      await axios.post(`${API_URL}/mfa/enable`, { code: mfaCode }, { headers: { Authorization: `Bearer ${token}` } });
      setMfaEnabled(true);
      setMfaSetupData(null);
      setMfaCode('');
      flash('success', 'MFA enabled!');
    } catch (err) {
      flash('error', 'Invalid code.');
    }
  };

  const disableMfa = async () => {
    if (!window.confirm('Disable MFA? This makes your account less secure.')) return;
    try {
      await axios.post(`${API_URL}/mfa/disable`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setMfaEnabled(false);
      flash('success', 'MFA disabled.');
    } catch (err) {
      flash('error', 'Failed to disable MFA.');
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) return flash('error', 'Logo must be smaller than 500KB.');
    const reader = new FileReader();
    reader.onloadend = () => setLogoUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleBrandingSave = async () => {
    setSavingBranding(true);
    try {
      const meRes = await axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      await axios.put(`${API_URL}/tenants/${meRes.data.tenant_id}`, { company_name: companyName, logo_url: logoUrl }, { headers: { Authorization: `Bearer ${token}` } });
      localStorage.setItem('tenant_branding', JSON.stringify({ company_name: companyName, logo_url: logoUrl }));
      setOriginalCompanyName(companyName);
      setOriginalLogoUrl(logoUrl);
      flash('success', 'Branding saved!');
    } catch (err) {
      flash('error', 'Failed to save branding.');
    } finally {
      setSavingBranding(false);
    }
  };

  const handleUpgrade = async (tier) => {
    try {
      const res = await axios.post(`${API_URL}/payments/initialize`, { tier }, { headers: { Authorization: `Bearer ${token}` } });
      window.location.href = res.data.authorization_url;
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to start checkout.');
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  const isApiKeyActive = !!zabbixKey;
  const hasBrandingChanges = companyName !== originalCompanyName || logoUrl !== originalLogoUrl;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Security & Settings</h1>
        <p className="text-gray-500 dark:text-gray-400">Manage MFA, session timeout, company branding, and subscription.</p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg border flex items-center gap-2 ${message.type === 'success' ? 'bg-green-100 border-green-500 text-green-700' : 'bg-red-100 border-red-500 text-red-700'}`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* MFA */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm lg:col-span-2">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-xl font-bold flex items-center gap-2 text-gray-900 dark:text-white"><Shield size={20} /> Multi-Factor Authentication</h2>
            {!mfaEnabled
              ? <span className="px-3 py-1 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-xs font-bold rounded-full">DISABLED</span>
              : <span className="px-3 py-1 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs font-bold rounded-full">ENABLED</span>}
          </div>

          {!mfaEnabled ? (
            <div>
              {!mfaSetupData ? (
                <button onClick={startMfaSetup} className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-bold">Setup MFA</button>
              ) : (
                <div className="flex flex-col md:flex-row gap-6 items-start mt-4">
                  <div className="bg-white p-2 rounded-lg border border-gray-200">
                    <img src={mfaSetupData.qr_code_base64} alt="MFA QR Code" className="w-40 h-40" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
                      1. Open your Authenticator app.<br />
                      2. Scan the QR code.<br />
                      3. Enter the 6-digit code below to verify.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="000000"
                        maxLength="6"
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        className="w-32 p-2 text-center tracking-widest text-lg font-mono rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white"
                      />
                      <button onClick={verifyMfaSetup} disabled={mfaCode.length !== 6} className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-bold transition disabled:opacity-50">
                        Verify & Enable
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <p className="text-sm text-green-600 dark:text-green-400 font-medium flex-1">
                Your account is protected by Multi-Factor Authentication.
              </p>
              <button onClick={disableMfa} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg font-bold transition">
                Disable MFA
              </button>
            </div>
          )}
        </div>

        {/* SESSION */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><Clock size={20} /> Session & Appearance</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Auto Logout Timeout</label>
              <select value={autoLogoutTimeout} onChange={(e) => setAutoLogoutTimeout(e.target.value)} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900">
                <option value="5">5 minutes</option>
                <option value="10">10 minutes</option>
                <option value="20">20 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">1 hour</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">You will be warned 15 seconds before automatic logout.</p>
            </div>
            <button onClick={handleTimeoutSave} disabled={autoLogoutTimeout === savedTimeout} className={`w-full py-2 rounded-lg font-bold ${autoLogoutTimeout === savedTimeout ? 'bg-gray-200 dark:bg-gray-700 text-gray-500' : 'bg-blue-600 text-white'}`}>
              {autoLogoutTimeout === savedTimeout ? 'No Changes' : 'Save Session Settings'}
            </button>
          </div>
        </div>

        {/* COMPANY BRANDING */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><Building size={20} /> Company Branding</h2>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              {logoUrl
                ? <img src={logoUrl} className="w-16 h-16 rounded-xl object-contain border-2 border-gray-200" />
                : <div className="w-16 h-16 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center"><Building size={24} className="text-gray-400" /></div>}
              <label className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition">
                <Upload size={14} /> Upload Logo
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Company Name</label>
              <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Zabbix API Key</label>
                {isApiKeyActive ? (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 uppercase tracking-wider">
                    <ShieldCheck size={12} /> Active
                  </span>
                ) : (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 uppercase tracking-wider">
                    <ShieldAlert size={12} /> Revoked
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className={`relative flex-1 flex items-center px-3 py-2 rounded-lg border ${isDark ? 'bg-gray-900 border-gray-600 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'}`}>
                  <input type={showApiKey ? 'text' : 'password'} value={isApiKeyActive ? zabbixKey : '—'} readOnly className="w-full bg-transparent outline-none font-mono text-sm pr-8" />
                  {isApiKeyActive && (
                    <button type="button" onClick={() => setShowApiKey(!showApiKey)} className="absolute right-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                      {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  )}
                </div>

                {isApiKeyActive && (
                  <button onClick={() => { navigator.clipboard.writeText(zabbixKey); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors ${isDark ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}>
                    {copied ? <CheckCircle size={16} className="text-green-500" /> : <Copy size={16} />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {isApiKeyActive ? 'Used by Zabbix to send alerts. Keep this key secret.' : 'This key has been revoked by the platform admin. Contact support to restore access.'}
              </p>
            </div>

            <button onClick={handleBrandingSave} disabled={!hasBrandingChanges || savingBranding} className={`w-full py-2 rounded-lg font-bold ${!hasBrandingChanges ? 'bg-gray-200 dark:bg-gray-700 text-gray-500' : 'bg-blue-600 text-white'}`}>
              {savingBranding ? 'Saving...' : 'Save Branding'}
            </button>
          </div>
        </div>

        {/* SUBSCRIPTION */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm lg:col-span-2">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><CreditCard size={20} /> Subscription Plan</h2>
          <p className="text-gray-500 dark:text-gray-400 mb-4">Choose a plan that fits your organization. Pricing and features are set by the platform administrator.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {loadingPlans && (
              <p className="text-sm text-gray-500 col-span-3">Loading plans...</p>
            )}
            {!loadingPlans && plans.length === 0 && (
              <p className="text-sm text-gray-500 col-span-3">No plans available. Please contact support.</p>
            )}
            {!loadingPlans && plans.map(plan => (
              <div key={plan.key} className="p-4 rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800 shadow-sm">
                <h3 className="font-bold text-lg text-gray-900 dark:text-white">{plan.name}</h3>
                <p className="text-2xl font-black my-2 text-gray-900 dark:text-white">${plan.price}<span className="text-sm font-normal text-gray-500">/mo</span></p>
                <ul className="text-xs space-y-1 mb-4 text-gray-500 dark:text-gray-400">
                  {(plan.features || []).map((f, i) => <li key={i}>✓ {f}</li>)}
                </ul>
                <button onClick={() => handleUpgrade(plan.key)} className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-sm transition-colors">Upgrade</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
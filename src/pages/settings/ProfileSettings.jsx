import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { User, Building, Upload, CheckCircle, Camera, Eye, EyeOff, Copy, ShieldAlert, ShieldCheck, Type } from 'lucide-react';
import { useTheme } from '../../ThemeContext';

export default function ProfileSettings() {
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  const [fullName, setFullName] = useState('');
  const [originalFullName, setOriginalFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));

  const [companyName, setCompanyName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [originalCompanyName, setOriginalCompanyName] = useState('');
  const [originalLogoUrl, setOriginalLogoUrl] = useState('');
  
  // Login Page Content State
  const [loginHeading, setLoginHeading] = useState('');
  const [loginSubheading, setLoginSubheading] = useState('');
  const [loginFeatures, setLoginFeatures] = useState([{ title: '', description: '' }, { title: '', description: '' }, { title: '', description: '' }]);
  const [originalLoginContent, setOriginalLoginContent] = useState({ heading: '', subheading: '', features: [] });
  const [savingLoginContent, setSavingLoginContent] = useState(false);

  // API Key State
  const [zabbixKey, setZabbixKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [copied, setCopied] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');
  
  const stateRef = useRef({ companyName, fullName, zabbixKey });
  stateRef.current = { companyName, fullName, zabbixKey };

  const fetchData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const [meRes, tenantRes] = await Promise.all([
        axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/tenants/me`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (!isSilent || stateRef.current.fullName === originalFullName) {
        setFullName(meRes.data.full_name || '');
        setOriginalFullName(meRes.data.full_name || '');
      }
      
      setEmail(meRes.data.email || '');
      setRole(meRes.data.role === 'admin' ? 'Administrator' : (meRes.data.role || ''));
      
      if (meRes.data.avatar_url) {
        setAvatar(meRes.data.avatar_url);
        localStorage.setItem('avatar', meRes.data.avatar_url);
      }

      if (!isSilent || stateRef.current.companyName === originalCompanyName) {
        setCompanyName(tenantRes.data.company_name || '');
        setOriginalCompanyName(tenantRes.data.company_name || '');
      }
      
      setLogoUrl(tenantRes.data.logo_url || '');
      setOriginalLogoUrl(tenantRes.data.logo_url || '');
      setZabbixKey(tenantRes.data.zabbix_api_key || '');

      // Load Login Content
      if (!isSilent) {
        const heading = tenantRes.data.login_heading || '';
        const subheading = tenantRes.data.login_subheading || '';
        const features = tenantRes.data.login_features || [];
        setLoginHeading(heading);
        setLoginSubheading(subheading);
        setLoginFeatures(
          features.length > 0
            ? [...features, { title: '', description: '' }, { title: '', description: '' }, { title: '', description: '' }].slice(0, 3)
            : [{ title: '', description: '' }, { title: '', description: '' }, { title: '', description: '' }]
        );
        setOriginalLoginContent({ heading, subheading, features });
      }
      
    } catch (err) {
      console.error(err);
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(false);
    const interval = setInterval(() => fetchData(true), 2000);
    return () => clearInterval(interval);
  }, [token]);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) return flash('error', 'Picture must be smaller than 500KB.');
    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result;
      setAvatar(dataUrl);
      try {
        await axios.put(`${API_URL}/auth/me/avatar`, { avatar_url: dataUrl }, { headers: { Authorization: `Bearer ${token}` } });
        localStorage.setItem('avatar', dataUrl);
        window.dispatchEvent(new Event('storage'));
        flash('success', 'Profile picture updated!');
      } catch (err) { flash('error', 'Failed to save picture.'); }
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSave = async () => {
    setSavingProfile(true);
    try {
      await axios.put(`${API_URL}/auth/me`, { full_name: fullName }, { headers: { Authorization: `Bearer ${token}` } });
      setOriginalFullName(fullName);
      flash('success', 'Profile updated!');
    } catch (err) { flash('error', 'Failed to update profile.'); }
    finally { setSavingProfile(false); }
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
    } catch (err) { flash('error', 'Failed to save branding.'); }
    finally { setSavingBranding(false); }
  };

  const handleLoginContentSave = async () => {
    setSavingLoginContent(true);
    try {
      const meRes = await axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      const tenantId = meRes.data.tenant_id;
      const cleanedFeatures = loginFeatures.filter(f => f.title.trim() !== '' || f.description.trim() !== '');
      await axios.put(`${API_URL}/tenants/${tenantId}`, {
        login_heading: loginHeading,
        login_subheading: loginSubheading,
        login_features: cleanedFeatures,
      }, { headers: { Authorization: `Bearer ${token}` } });
      setOriginalLoginContent({ heading: loginHeading, subheading: loginSubheading, features: cleanedFeatures });
      flash('success', 'Login page content saved!');
    } catch (err) { flash('error', 'Failed to save login content.'); }
    finally { setSavingLoginContent(false); }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  const isApiKeyActive = !!zabbixKey;

  const hasProfileChanges = fullName !== originalFullName;
  const hasBrandingChanges = companyName !== originalCompanyName || logoUrl !== originalLogoUrl;
  const hasLoginContentChanges =
    loginHeading !== originalLoginContent.heading ||
    loginSubheading !== originalLoginContent.subheading ||
    JSON.stringify(loginFeatures) !== JSON.stringify(
      originalLoginContent.features.length > 0
        ? [...originalLoginContent.features, { title: '', description: '' }, { title: '', description: '' }, { title: '', description: '' }].slice(0, 3)
        : [{ title: '', description: '' }, { title: '', description: '' }, { title: '', description: '' }]
    );

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile & Company Branding</h1>
        <p className="text-gray-500 dark:text-gray-400">Manage your personal details, company logo, and login page text.</p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg border flex items-center gap-2 ${message.type === 'success' ? 'bg-green-100 border-green-500 text-green-700' : 'bg-red-100 border-red-500 text-red-700'}`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PROFILE CARD */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><User size={20} /> Profile</h2>
          <div className="flex items-center gap-4 pb-4 mb-4 border-b border-gray-200 dark:border-gray-700">
            <div className="relative">
              {avatar ? <img src={avatar} className="w-20 h-20 rounded-full object-cover border-4 border-blue-500" /> : <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-bold">{fullName.charAt(0)}</div>}
              <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 w-7 h-7 bg-white dark:bg-gray-700 rounded-full flex items-center justify-center cursor-pointer border-2 border-gray-200"><Camera size={14} /><input id="avatar-upload" type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" /></label>
            </div>
            <div><h3 className="font-bold text-gray-900 dark:text-white">{fullName}</h3><p className="text-sm text-gray-500">{role}</p></div>
          </div>
          <div className="space-y-4">
            <div><label className="block text-sm font-medium mb-1">Full Name</label><input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900" /></div>
            <div><label className="block text-sm font-medium mb-1">Email</label><input type="email" value={email} disabled className="w-full p-2 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 cursor-not-allowed" /></div>
            <button onClick={handleProfileSave} disabled={!hasProfileChanges || savingProfile} className={`w-full py-2 rounded-lg font-bold ${!hasProfileChanges ? 'bg-gray-200 dark:bg-gray-700 text-gray-500' : 'bg-blue-600 text-white'}`}>{savingProfile ? 'Saving...' : 'Save Profile'}</button>
          </div>
        </div>

        {/* BRANDING CARD */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><Building size={20} /> Company Branding</h2>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              {logoUrl ? <img src={logoUrl} className="w-16 h-16 rounded-xl object-contain border-2 border-gray-200" /> : <div className="w-16 h-16 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center"><Building size={24} className="text-gray-400" /></div>}
              <label className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition"><Upload size={14} /> Upload Logo<input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" /></label>
            </div>
            <div><label className="block text-sm font-medium mb-1">Company Name</label><input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900" /></div>
            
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
                  <input type={showApiKey ? "text" : "password"} value={isApiKeyActive ? zabbixKey : "—"} readOnly className="w-full bg-transparent outline-none font-mono text-sm pr-8" />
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
                {isApiKeyActive ? "Used by Zabbix to send alerts. Keep this key secret." : "This key has been revoked by the platform admin. Contact support to restore access."}
              </p>
            </div>

            <button onClick={handleBrandingSave} disabled={!hasBrandingChanges || savingBranding} className={`w-full py-2 rounded-lg font-bold ${!hasBrandingChanges ? 'bg-gray-200 dark:bg-gray-700 text-gray-500' : 'bg-blue-600 text-white'}`}>{savingBranding ? 'Saving...' : 'Save Branding'}</button>
          </div>
        </div>

        {/* LOGIN PAGE CONTENT CARD */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm lg:col-span-2">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><Type size={20} /> Login Page Content</h2>
          <p className="text-sm text-gray-500 mb-4">Customize the text shown on your login page. If left blank, default NOC Platform copy is used.</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Heading</label>
              <input type="text" value={loginHeading} onChange={(e) => setLoginHeading(e.target.value)} placeholder="e.g., Welcome back." className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Subheading</label>
              <textarea rows="2" value={loginSubheading} onChange={(e) => setLoginSubheading(e.target.value)} placeholder="e.g., Sign in to manage alerts..." className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Feature Bullets (up to 3)</label>
              <div className="space-y-3">
                {loginFeatures.map((f, i) => (
                  <div key={i} className="grid grid-cols-2 gap-2">
                    <input type="text" value={f.title} onChange={(e) => {
                      const updated = [...loginFeatures]; updated[i].title = e.target.value; setLoginFeatures(updated);
                    }} placeholder={`Feature ${i + 1} title`} className="p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
                    <input type="text" value={f.description} onChange={(e) => {
                      const updated = [...loginFeatures]; updated[i].description = e.target.value; setLoginFeatures(updated);
                    }} placeholder="Short description" className="p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
                  </div>
                ))}
              </div>
            </div>
            <button onClick={handleLoginContentSave} disabled={!hasLoginContentChanges || savingLoginContent} className={`w-full py-2 rounded-lg font-bold ${!hasLoginContentChanges ? 'bg-gray-200 dark:bg-gray-700 text-gray-500' : 'bg-blue-600 text-white'}`}>
              {savingLoginContent ? 'Saving...' : 'Save Login Content'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
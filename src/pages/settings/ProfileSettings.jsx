import { useState, useEffect } from 'react';
import axios from 'axios';
import { User, Building, Upload, CheckCircle, Camera } from 'lucide-react';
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
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [meRes, tenantRes] = await Promise.all([
          axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/tenants/me`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        setFullName(meRes.data.full_name || '');
        setOriginalFullName(meRes.data.full_name || '');
        setEmail(meRes.data.email || '');
        setRole(meRes.data.role === 'admin' ? 'Administrator' : (meRes.data.role || ''));
        if (meRes.data.avatar_url) {
          setAvatar(meRes.data.avatar_url);
          localStorage.setItem('avatar', meRes.data.avatar_url);
        }
        setCompanyName(tenantRes.data.company_name || '');
        setOriginalCompanyName(tenantRes.data.company_name || '');
        setLogoUrl(tenantRes.data.logo_url || '');
        setOriginalLogoUrl(tenantRes.data.logo_url || '');
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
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

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile & Company Branding</h1>
        <p className="text-gray-500 dark:text-gray-400">Manage your personal details and company logo.</p>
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
            <button onClick={handleProfileSave} disabled={fullName === originalFullName || savingProfile} className={`w-full py-2 rounded-lg font-bold ${fullName === originalFullName ? 'bg-gray-200 dark:bg-gray-700 text-gray-500' : 'bg-blue-600 text-white'}`}>{savingProfile ? 'Saving...' : 'Save Profile'}</button>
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
            <button onClick={handleBrandingSave} disabled={companyName === originalCompanyName && logoUrl === originalLogoUrl || savingBranding} className={`w-full py-2 rounded-lg font-bold ${companyName === originalCompanyName && logoUrl === originalLogoUrl ? 'bg-gray-200 dark:bg-gray-700 text-gray-500' : 'bg-blue-600 text-white'}`}>{savingBranding ? 'Saving...' : 'Save Branding'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
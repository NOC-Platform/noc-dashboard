import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { User, Upload, CheckCircle, Camera, Type, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../ThemeContext';

export default function ProfileSettings() {
  const { isDark, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [fullName, setFullName] = useState('');
  const [originalFullName, setOriginalFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));

  const [loginHeading, setLoginHeading] = useState('');
  const [loginSubheading, setLoginSubheading] = useState('');
  const [loginFeatures, setLoginFeatures] = useState([
    { title: '', description: '' },
    { title: '', description: '' },
    { title: '', description: '' },
  ]);
  const [originalLoginContent, setOriginalLoginContent] = useState({ heading: '', subheading: '', features: [] });
  const [savingLoginContent, setSavingLoginContent] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const stateRef = useRef({ fullName });
  stateRef.current = { fullName };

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
    const interval = setInterval(() => fetchData(true), 5000);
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
      } catch (err) {
        flash('error', 'Failed to save picture.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSave = async () => {
    setSavingProfile(true);
    try {
      await axios.put(`${API_URL}/auth/me`, { full_name: fullName }, { headers: { Authorization: `Bearer ${token}` } });
      setOriginalFullName(fullName);
      flash('success', 'Profile updated!');
    } catch (err) {
      flash('error', 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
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
    } catch (err) {
      flash('error', 'Failed to save login content.');
    } finally {
      setSavingLoginContent(false);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  const hasProfileChanges = fullName !== originalFullName;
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
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile & Branding</h1>
        <p className="text-gray-500 dark:text-gray-400">Manage your personal details, login page content, and appearance.</p>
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

        {/* APPEARANCE CARD */}
        <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            {isDark ? <Moon size={20} /> : <Sun size={20} />} Appearance
          </h2>
          <p className="text-sm text-gray-500 mb-4">Choose how the dashboard looks to you. Your preference is saved for this browser.</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => { if (isDark && toggleTheme) toggleTheme(); }}
              className={`p-4 rounded-lg border-2 flex flex-col items-center gap-2 transition ${!isDark ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'}`}
            >
              <Sun size={24} className={!isDark ? 'text-blue-600' : 'text-gray-400'} />
              <span className={`text-sm font-bold ${!isDark ? 'text-blue-600' : 'text-gray-600 dark:text-gray-400'}`}>Light</span>
            </button>
            <button
              onClick={() => { if (!isDark && toggleTheme) toggleTheme(); }}
              className={`p-4 rounded-lg border-2 flex flex-col items-center gap-2 transition ${isDark ? 'border-blue-500 bg-blue-900/20' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'}`}
            >
              <Moon size={24} className={isDark ? 'text-blue-400' : 'text-gray-400'} />
              <span className={`text-sm font-bold ${isDark ? 'text-blue-400' : 'text-gray-600 dark:text-gray-400'}`}>Dark</span>
            </button>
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
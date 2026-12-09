import { useState, useEffect } from 'react';
import axios from 'axios';
import { User, Shield, Settings, ChevronDown, CheckCircle, Save } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function PlatformSettings() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Accordion State
  const [openSection, setOpenSection] = useState('profile');

  // Profile State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Global Config State
  const [supportEmail, setSupportEmail] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  // Defaults State
  const [defaultTier, setDefaultTier] = useState('starter');
  const [defaultMaxUsers, setDefaultMaxUsers] = useState(5);
  const [savingDefaults, setSavingDefaults] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, settingsRes] = await Promise.all([
          axios.get(`${API_URL}/super-admin/profile`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/super-admin/settings`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        
        setFullName(profileRes.data.full_name || 'Platform Owner');
        setEmail(profileRes.data.email || '');
        
        setSupportEmail(settingsRes.data.support_email);
        setMaintenanceMode(settingsRes.data.maintenance_mode);
        setDefaultTier(settingsRes.data.default_tier);
        setDefaultMaxUsers(settingsRes.data.default_max_users);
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

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      await axios.put(`${API_URL}/super-admin/profile`, {
        full_name: fullName,
        email: email,
        password: password || null
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      setPassword(''); // Clear password field after save
      flash('success', 'Admin profile updated successfully!');
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      await axios.put(`${API_URL}/super-admin/settings`, {
        support_email: supportEmail,
        maintenance_mode: maintenanceMode,
        default_tier: defaultTier,
        default_max_users: defaultMaxUsers
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      flash('success', 'Global configuration saved!');
    } catch (err) {
      flash('error', 'Failed to save configuration.');
    } finally {
      setSavingConfig(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading settings...</div>;

  const AccordionItem = ({ id, title, icon, children }) => (
    <div className={`rounded-xl border mb-4 overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
      <button 
        onClick={() => setOpenSection(openSection === id ? '' : id)}
        className={`w-full flex items-center justify-between p-4 font-bold text-lg transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'}`}
      >
        <div className="flex items-center gap-3">
          {icon}
          {title}
        </div>
        <ChevronDown className={`transition-transform duration-200 ${openSection === id ? 'rotate-180' : ''}`} />
      </button>
      {openSection === id && (
        <div className={`p-6 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          {children}
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Platform Settings</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Manage your admin account and global SaaS parameters.
        </p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg flex items-center gap-2 border ${
          message.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' 
            : 'bg-red-500/10 border-red-500/50 text-red-500'
        }`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      {/* 1. ADMIN PROFILE */}
      <AccordionItem id="profile" title="Admin Profile & Security" icon={<User size={20} className="text-indigo-500" />}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input 
              type="text" 
              value={fullName} 
              onChange={(e) => setFullName(e.target.value)} 
              className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} 
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email Address</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} 
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">New Password <span className="text-slate-400 font-normal">(Leave blank to keep current)</span></label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              placeholder="••••••••"
              className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} 
            />
          </div>
          <button onClick={handleSaveProfile} disabled={savingProfile} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 disabled:opacity-50">
            <Save size={16} /> {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </AccordionItem>

      {/* 2. GLOBAL CONFIGURATION */}
      <AccordionItem id="config" title="Global Configuration" icon={<Settings size={20} className="text-amber-500" />}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Support Email Address</label>
            <input 
              type="email" 
              value={supportEmail} 
              onChange={(e) => setSupportEmail(e.target.value)} 
              className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} 
            />
            <p className="text-xs text-slate-500 mt-1">This email is displayed to tenants when they need help.</p>
          </div>
          
          <div className={`p-4 rounded-lg border flex items-start gap-3 ${maintenanceMode ? 'bg-red-500/10 border-red-500/30' : (isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200')}`}>
            <input 
              type="checkbox" 
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="mt-1 w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
            />
            <div>
              <p className={`font-bold ${maintenanceMode ? 'text-red-500' : ''}`}>Enable Maintenance Mode</p>
              <p className="text-xs text-slate-500 mt-1">Blocks all tenant logins and displays a maintenance page. Super Admin access remains active.</p>
            </div>
          </div>

          <button onClick={handleSaveConfig} disabled={savingConfig} className="bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 disabled:opacity-50">
            <Save size={16} /> {savingConfig ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </AccordionItem>

      {/* 3. PLATFORM DEFAULTS */}
      <AccordionItem id="defaults" title="Platform Defaults" icon={<Shield size={20} className="text-emerald-500" />}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Default Subscription Tier</label>
            <select 
              value={defaultTier} 
              onChange={(e) => setDefaultTier(e.target.value)}
              className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
            >
              <option value="starter">Starter</option>
              <option value="growth">Growth</option>
              <option value="enterprise">Enterprise</option>
            </select>
            <p className="text-xs text-slate-500 mt-1">The plan applied when you click "Onboard New Tenant".</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Default Max Users</label>
            <input 
              type="number" 
              value={defaultMaxUsers} 
              onChange={(e) => setDefaultMaxUsers(parseInt(e.target.value))} 
              className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} 
            />
          </div>
          <button onClick={handleSaveConfig} disabled={savingConfig} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 disabled:opacity-50">
            <Save size={16} /> {savingConfig ? 'Saving...' : 'Save Defaults'}
          </button>
        </div>
      </AccordionItem>

    </div>
  );
}
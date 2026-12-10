import { useState, useEffect } from 'react';
import axios from 'axios';
import { Save, CheckCircle, Settings, Users, Mail, MapPin, Server, Zap } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function PlatformSettingsDefaults() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Platform Defaults
  const [defaultTier, setDefaultTier] = useState('starter');
  const [defaultMaxUsers, setDefaultMaxUsers] = useState(5);
  const [defaultSupportEmail, setDefaultSupportEmail] = useState('support@nocplatform.com');
  const [defaultCountry, setDefaultCountry] = useState('');
  const [defaultRegion, setDefaultRegion] = useState('');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(`${API_URL}/super-admin/defaults`, { headers: { Authorization: `Bearer ${token}` } });
        setDefaultTier(res.data.default_tier || 'starter');
        setDefaultMaxUsers(res.data.default_max_users || 5);
        setDefaultSupportEmail(res.data.default_support_email || 'support@nocplatform.com');
        setDefaultCountry(res.data.default_country || '');
        setDefaultRegion(res.data.default_region || '');
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, [token]);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/super-admin/defaults`, {
        default_tier: defaultTier,
        default_max_users: parseInt(defaultMaxUsers),
        default_support_email: defaultSupportEmail,
        default_country: defaultCountry,
        default_region: defaultRegion,
      }, { headers: { Authorization: `Bearer ${token}` } });
      flash('success', 'Platform defaults saved! They will apply to all new tenants.');
    } catch (err) {
      flash('error', err.response?.data?.detail || 'Failed to save defaults.');
    } finally { setSaving(false); }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading defaults...</div>;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Platform Defaults</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Configure what every new tenant automatically inherits when you onboard them.
        </p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      {/* CARD 1: Subscription Defaults */}
      <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Settings size={18} className="text-indigo-500"/> Subscription Defaults</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Default Subscription Tier</label>
            <select value={defaultTier} onChange={(e) => setDefaultTier(e.target.value)} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}>
              <option value="starter">Starter ($199/mo)</option>
              <option value="growth">Growth ($499/mo)</option>
              <option value="enterprise">Enterprise ($999/mo)</option>
            </select>
            <p className="text-xs text-slate-500 mt-1">Applied when you onboard a new tenant.</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 flex items-center gap-2"><Users size={14}/> Default Max Users</label>
            <input type="number" min="1" max="500" value={defaultMaxUsers} onChange={(e) => setDefaultMaxUsers(e.target.value)} className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
            <p className="text-xs text-slate-500 mt-1">Maximum user seats for new tenants.</p>
          </div>
        </div>
      </div>

      {/* CARD 2: Contact Defaults */}
      <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Mail size={18} className="text-emerald-500"/> Contact Defaults</h2>
        <div>
          <label className="block text-sm font-medium mb-2 flex items-center gap-2"><Mail size={14}/> Default Support Email</label>
          <input type="email" value={defaultSupportEmail} onChange={(e) => setDefaultSupportEmail(e.target.value)} placeholder="support@yourcompany.com" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          <p className="text-xs text-slate-500 mt-1">Shown to tenants on their dashboard and in support replies.</p>
        </div>
      </div>

      {/* CARD 3: Location Defaults */}
      <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><MapPin size={18} className="text-blue-500"/> Location Defaults</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Default Country</label>
            <input type="text" value={defaultCountry} onChange={(e) => setDefaultCountry(e.target.value)} placeholder="e.g. Ghana" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Default Region / State</label>
            <input type="text" value={defaultRegion} onChange={(e) => setDefaultRegion(e.target.value)} placeholder="e.g. Greater Accra" className={`w-full border rounded-lg p-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>
        </div>
        <p className="text-xs text-slate-500 mt-2">New tenants will start with these values pre-filled.</p>
      </div>

      {/* CARD 4: Info */}
      <div className={`p-4 rounded-xl border flex items-start gap-3 ${isDark ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-indigo-50 border-indigo-200'}`}>
        <Zap size={20} className="text-indigo-500 mt-0.5 shrink-0" />
        <div>
          <p className={`text-sm font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-900'}`}>How defaults work</p>
          <p className={`text-xs mt-1 ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
            When you click <strong>Onboard New Tenant</strong>, the modal pre-fills these values. You can still override them for a specific tenant during onboarding.
          </p>
        </div>
      </div>

      <button onClick={handleSave} disabled={saving} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-colors">
        <Save size={16} /> {saving ? 'Saving...' : 'Save Platform Defaults'}
      </button>
    </div>
  );
}
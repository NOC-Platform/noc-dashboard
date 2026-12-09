import { useState, useEffect } from 'react';
import axios from 'axios';
import { Settings, Save, CheckCircle } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function PlatformSettingsConfig() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [supportEmail, setSupportEmail] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [saving, setSaving] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/super-admin/settings`, { headers: { Authorization: `Bearer ${token}` } });
        setSupportEmail(res.data.support_email);
        setMaintenanceMode(res.data.maintenance_mode);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchData();
  }, [token]);

  const flash = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/super-admin/settings`, { support_email: supportEmail, maintenance_mode: maintenanceMode }, { headers: { Authorization: `Bearer ${token}` } });
      flash('success', 'Global configuration saved!');
    } catch (err) { flash('error', 'Failed to save configuration.'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Global Configuration</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage platform-wide settings.</p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
          {message.type === 'success' && <CheckCircle size={16} />} {message.text}
        </div>
      )}

      <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Support Email Address</label>
            <input type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>
          <div className={`p-4 rounded-lg border flex items-start gap-3 ${maintenanceMode ? 'bg-red-500/10 border-red-500/30' : (isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200')}`}>
            <input type="checkbox" checked={maintenanceMode} onChange={(e) => setMaintenanceMode(e.target.checked)} className="mt-1 w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500" />
            <div>
              <p className={`font-bold ${maintenanceMode ? 'text-red-500' : ''}`}>Enable Maintenance Mode</p>
              <p className="text-xs text-slate-500 mt-1">Blocks all tenant logins. Super Admin access remains active.</p>
            </div>
          </div>
          <button onClick={handleSave} disabled={saving} className="bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 disabled:opacity-50">
            <Save size={16} /> {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>
    </div>
  );
}
import { Settings, Save } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function PlatformSettings() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold">Platform Settings</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Configure global SaaS parameters.</p>
      </div>

      <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <h2 className="text-lg font-bold mb-4">Global Configuration</h2>
        <div className="space-y-4">
          <div>
            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Support Email</label>
            <input type="email" defaultValue="support@nocplatform.com" className={`w-full max-w-md border rounded-lg p-2 outline-none focus:border-indigo-500 ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
          </div>
          <div className="flex items-center gap-3 pt-2">
            <input type="checkbox" id="maintenance" className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500" defaultChecked />
            <label htmlFor="maintenance" className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Enable Maintenance Mode (Blocks all tenant logins)</label>
          </div>
        </div>
        
        <div className={`mt-6 pt-6 border-t flex justify-end ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <button className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 transition-colors">
            <Save size={18}/> Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
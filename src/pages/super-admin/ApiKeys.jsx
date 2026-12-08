import { Key, Copy, Plus } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function ApiKeys() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Platform API Keys</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage keys for third-party integrations (e.g. Stripe, Resend).</p>
        </div>
        <button className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 text-sm transition-colors">
          <Plus size={16}/> Generate Key
        </button>
      </div>

      <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`p-4 rounded-lg border flex items-center justify-between ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
           <div className="flex items-center gap-3">
             <Key size={20} className="text-indigo-500"/>
             <div>
               <p className="font-bold text-sm">Production API Key</p>
               <p className={`text-xs font-mono mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>sk_live_51Nz...9x2A</p>
             </div>
           </div>
           <button className={`p-2 rounded border ${isDark ? 'border-slate-600 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-200'}`}><Copy size={16}/></button>
        </div>
      </div>
    </div>
  );
}
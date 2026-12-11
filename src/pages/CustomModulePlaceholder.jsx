import { useParams, useNavigate } from 'react-router-dom';
import { Boxes, ArrowLeft, Construction } from 'lucide-react';
import { useTheme } from '../ThemeContext';

export default function CustomModulePlaceholder() {
  const { moduleKey } = useParams();
  const navigate = useNavigate();
  const { isDark } = useTheme();

  // Format key: "custom_inventory" -> "Inventory"
  const moduleName = moduleKey
    ? moduleKey.replace(/^custom_/, '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
    : 'Module';

  return (
    <div className={`min-h-[60vh] flex items-center justify-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
      <div className={`max-w-lg w-full p-8 rounded-2xl border text-center ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="w-16 h-16 mx-auto mb-6 rounded-full flex items-center justify-center bg-indigo-500/10 text-indigo-500">
          <Boxes size={32} />
        </div>
        
        <h1 className="text-2xl font-bold mb-2">{moduleName}</h1>
        <p className={`text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          This is a custom module added by your platform administrator. The specific features for this module are currently being built.
        </p>

        <div className={`p-4 rounded-lg mb-6 flex items-start gap-3 text-left ${isDark ? 'bg-slate-950 border border-slate-800' : 'bg-slate-50 border border-slate-200'}`}>
          <Construction className={`shrink-0 mt-0.5 ${isDark ? 'text-amber-400' : 'text-amber-500'}`} size={18} />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider mb-1">Status: Coming Soon</p>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Module Key: <code className="font-mono">{moduleKey}</code>
            </p>
          </div>
        </div>

        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-500 transition-colors"
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>
    </div>
  );
}
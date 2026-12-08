import { LifeBuoy, MessageSquare } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function SupportTickets() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const tickets = [
    { id: 'TCK-102', tenant: 'Tizeti', subject: 'Zabbix integration failing', priority: 'High', status: 'Open', time: '2 hrs ago' },
    { id: 'TCK-101', tenant: 'Ecoband', subject: 'Need help adding 10 more engineers', priority: 'Normal', status: 'Resolved', time: '1 day ago' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Support Tickets</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage tenant helpdesk requests.</p>
        </div>
        <button className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors">
          Create Ticket
        </button>
      </div>

      <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
          {tickets.map(t => (
             <div key={t.id} className={`p-4 flex items-center justify-between ${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
               <div className="flex items-center gap-4">
                 <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                   <MessageSquare size={18} className="text-indigo-500" />
                 </div>
                 <div>
                   <p className="font-bold text-sm">{t.subject}</p>
                   <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{t.tenant} • {t.id} • {t.time}</p>
                 </div>
               </div>
               <div className="flex gap-2">
                 <span className={`px-2 py-1 rounded text-xs font-bold ${t.priority === 'High' ? 'bg-red-500/10 text-red-500' : 'bg-slate-500/10 text-slate-500'}`}>{t.priority}</span>
                 <span className={`px-2 py-1 rounded text-xs font-bold ${t.status === 'Open' ? 'bg-orange-500/10 text-orange-500' : 'bg-emerald-500/10 text-emerald-500'}`}>{t.status}</span>
               </div>
             </div>
          ))}
        </div>
      </div>
    </div>
  );
}
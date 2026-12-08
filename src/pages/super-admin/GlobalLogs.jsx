import { FileText, AlertTriangle, Info } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function GlobalLogs() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const logs = [
    { id: 1, level: 'error', service: 'Zabbix Webhook', message: 'Failed to parse payload from Tenant: Ecoband', time: '10 mins ago' },
    { id: 2, level: 'info', service: 'Auth Service', message: 'Super Admin logged in from IP 192.168.1.1', time: '1 hour ago' },
    { id: 3, level: 'warning', service: 'Database', message: 'High CPU usage detected on Database Cluster', time: '2 hours ago' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Global System Logs</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Monitor platform-wide events and errors.</p>
      </div>

      <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
          {logs.map(log => (
            <div key={log.id} className={`p-4 flex items-start gap-4 ${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
              <div className={`mt-1 ${log.level === 'error' ? 'text-red-500' : log.level === 'warning' ? 'text-orange-500' : 'text-blue-500'}`}>
                {log.level === 'error' ? <AlertTriangle size={18}/> : log.level === 'warning' ? <AlertTriangle size={18}/> : <Info size={18}/>}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <p className="font-bold text-sm">{log.service}</p>
                  <span className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{log.time}</span>
                </div>
                <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{log.message}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
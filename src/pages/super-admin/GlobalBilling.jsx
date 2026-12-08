import { useState } from 'react';
import { CreditCard, Download, CheckCircle, Search } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function GlobalBilling() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const [search, setSearch] = useState('');

  const invoices = [
    { id: 'INV-001', tenant: 'Test ISP', amount: '$499.00', date: 'Dec 01, 2023', status: 'Paid', plan: 'Enterprise' },
    { id: 'INV-002', tenant: 'Test ISP', amount: '$199.00', date: 'Nov 01, 2023', status: 'Paid', plan: 'Growth' },
    { id: 'INV-003', tenant: 'Ecoband Networks', amount: '$199.00', date: 'Dec 01, 2023', status: 'Pending', plan: 'Starter' },
  ];

  const filtered = invoices.filter(i => i.tenant.toLowerCase().includes(search.toLowerCase()) || i.id.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Global Tenant Billing</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage subscriptions, invoices, and billing history across all tenants.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Revenue (MTD)</p>
          <h3 className="text-3xl font-bold mt-2 text-emerald-500">$12,450.00</h3>
        </div>
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Pending Invoices</p>
          <h3 className="text-3xl font-bold mt-2 text-orange-500">$2,100.00</h3>
        </div>
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Active Subscriptions</p>
          <h3 className="text-3xl font-bold mt-2 text-indigo-500">24</h3>
        </div>
      </div>

      <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="relative w-full max-w-sm">
             <Search className={`absolute left-3 top-2.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} size={18} />
             <input type="text" placeholder="Search invoices..." value={search} onChange={(e) => setSearch(e.target.value)} className={`w-full pl-10 pr-4 py-2 rounded-lg border outline-none focus:border-indigo-500 ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
          </div>
        </div>
        <table className="w-full text-left text-sm">
          <thead className={`uppercase text-xs border-b ${isDark ? 'bg-slate-900 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
            <tr>
              <th className="px-6 py-4 font-semibold">Invoice ID</th>
              <th className="px-6 py-4 font-semibold">Tenant</th>
              <th className="px-6 py-4 font-semibold">Plan</th>
              <th className="px-6 py-4 font-semibold">Amount</th>
              <th className="px-6 py-4 font-semibold">Date</th>
              <th className="px-6 py-4 font-semibold">Status</th>
              <th className="px-6 py-4 text-right">Download</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
            {filtered.map(inv => (
              <tr key={inv.id} className={`${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
                <td className="px-6 py-4 font-mono text-xs">{inv.id}</td>
                <td className="px-6 py-4 font-medium">{inv.tenant}</td>
                <td className="px-6 py-4 capitalize">{inv.plan}</td>
                <td className="px-6 py-4 font-bold">{inv.amount}</td>
                <td className="px-6 py-4">{inv.date}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-xs font-bold flex items-center gap-1 w-fit ${inv.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-orange-500/10 text-orange-500'}`}>
                    {inv.status === 'Paid' && <CheckCircle size={12} />} {inv.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button className={`p-2 rounded ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-200'}`}><Download size={16}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
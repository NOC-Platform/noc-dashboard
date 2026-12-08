import { useState, useEffect } from 'react';
import axios from 'axios';
import { Building2, Search, MoreVertical, Globe, Phone } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function TenantDirectory() {
  const { theme } = useSuperAdminTheme();
  const [tenants, setTenants] = useState([]);
  const [search, setSearch] = useState('');
  const isDark = theme === 'dark';

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const res = await axios.get(`${API_URL}/super-admin/tenants`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTenants(res.data);
      } catch (err) { console.error(err); }
    };
    fetchTenants();
  }, [token]);

  const filtered = tenants.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Tenant Directory</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage all ISPs and their subscriptions.</p>
        </div>
      </div>

      <div className={`rounded-xl border shadow-sm overflow-hidden transition-colors duration-300 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`p-4 border-b flex items-center justify-between ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="relative w-full max-w-sm">
            <Search className={`absolute left-3 top-2.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} size={18} />
            <input
              type="text" placeholder="Search tenants..." value={search} onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-lg border outline-none focus:border-indigo-500 transition-colors ${isDark ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
            />
          </div>
          <span className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total: {tenants.length}</span>
        </div>

        <table className="w-full text-left text-sm">
          <thead className={`uppercase text-xs border-b ${isDark ? 'bg-slate-900 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
            <tr>
              <th className="px-6 py-4 font-semibold">Company</th>
              <th className="px-6 py-4 font-semibold">Contact Info</th>
              <th className="px-6 py-4 font-semibold">Tier</th>
              <th className="px-6 py-4 font-semibold">Status</th>
              <th className="px-6 py-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
            {filtered.map((tenant) => (
              <tr key={tenant.id} className={`transition-colors ${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                      <Building2 size={20} />
                    </div>
                    <div>
                      <div className="font-bold">{tenant.name}</div>
                      <div className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>ID: {tenant.id.slice(0, 8)}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className={`flex items-center gap-1.5 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}><Globe size={14}/> {tenant.website || 'N/A'}</div>
                  <div className={`flex items-center gap-1.5 text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}><Phone size={14}/> {tenant.contact_phone || 'N/A'}</div>
                </td>
                <td className="px-6 py-4 capitalize font-medium">{tenant.subscription_tier}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${tenant.subscription_status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                    {tenant.subscription_status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button className={`p-2 rounded-lg ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-200'}`}><MoreVertical size={18} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
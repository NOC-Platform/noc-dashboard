import { useState, useEffect } from 'react';
import axios from 'axios';
import { Building2, Search, MoreVertical } from 'lucide-react';
import { useSuperAdminTheme } from './SuperAdminThemeContext';

export default function SuperAdminDashboard() {
  const { theme } = useSuperAdminTheme();
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');
  const isDark = theme === 'dark';

  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const res = await axios.get(`${API_URL}/super-admin/tenants`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTenants(res.data);
      } catch (err) {
        console.error('Failed to fetch tenants', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTenants();
  }, [token]);

  const filteredTenants = tenants.filter(t => 
    t.name.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusColor = (status) => {
    if (status === 'active') return 'bg-green-500/10 text-green-500 border-green-500/20';
    if (status === 'past_due') return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
    return 'bg-red-500/10 text-red-500 border-red-500/20';
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Tenant Directory</h1>
        <p className={`mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Manage all ISPs using your platform.</p>
      </div>

      <div className={`rounded-xl border shadow-xl overflow-hidden transition-colors duration-300 ${isDark ? 'bg-gray-950 border-gray-800' : 'bg-white border-gray-200'}`}>
        <div className={`p-4 border-b flex items-center gap-4 ${isDark ? 'bg-gray-900/50 border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
          <div className="relative flex-1 max-w-md">
            <Search className={`absolute left-3 top-2.5 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} size={18} />
            <input
              type="text"
              placeholder="Search tenants by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-lg border outline-none focus:border-purple-500 ${isDark ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'}`}
            />
          </div>
          <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Total Tenants: <span className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{tenants.length}</span>
          </div>
        </div>

        <table className="w-full text-left text-sm">
          <thead className={`uppercase text-xs border-b ${isDark ? 'bg-gray-900 text-gray-400 border-gray-800' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
            <tr>
              <th className="px-6 py-4 font-semibold">ISP Name</th>
              <th className="px-6 py-4 font-semibold">Subscription Plan</th>
              <th className="px-6 py-4 font-semibold">Status</th>
              <th className="px-6 py-4 font-semibold">Max Users</th>
              <th className="px-6 py-4 font-semibold">Date Joined</th>
              <th className="px-6 py-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-gray-800' : 'divide-gray-200'}`}>
            {loading ? (
              <tr><td colSpan="6" className={`text-center py-12 animate-pulse ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Loading tenants...</td></tr>
            ) : filteredTenants.length === 0 ? (
              <tr><td colSpan="6" className={`text-center py-12 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>No tenants found.</td></tr>
            ) : (
              filteredTenants.map((tenant) => (
                <tr key={tenant.id} className={`transition-colors ${isDark ? 'hover:bg-gray-900/50' : 'hover:bg-gray-50'}`}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isDark ? 'bg-gray-800 text-purple-400' : 'bg-purple-100 text-purple-600'}`}>
                        <Building2 size={20} />
                      </div>
                      <span className="font-bold">{tenant.name}</span>
                    </div>
                  </td>
                  <td className={`capitalize font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{tenant.subscription_tier}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase border ${getStatusColor(tenant.subscription_status)}`}>
                      {tenant.subscription_status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className={`font-mono ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{tenant.max_users}</td>
                  <td className={`${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{new Date(tenant.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-right">
                    <button className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-200 text-gray-500'}`}>
                      <MoreVertical size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
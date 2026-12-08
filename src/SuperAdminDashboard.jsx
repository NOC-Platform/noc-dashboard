import { useState, useEffect } from 'react';
import axios from 'axios';
import { Building2, Search, Plus, MoreVertical } from 'lucide-react';

export default function SuperAdminDashboard() {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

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
    if (status === 'active') return 'bg-green-500/10 text-green-400 border-green-500/20';
    if (status === 'past_due') return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
    return 'bg-red-500/10 text-red-400 border-red-500/20';
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Tenant Directory</h1>
          <p className="text-gray-400 mt-1">Manage all ISPs using your platform.</p>
        </div>
        <button className="bg-purple-600 hover:bg-purple-500 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 shadow-lg shadow-purple-500/20 transition-all">
          <Plus size={18} /> Onboard New Tenant
        </button>
      </div>

      <div className="bg-gray-950 rounded-xl border border-gray-800 shadow-xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-gray-800 flex items-center gap-4 bg-gray-900/50">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 text-gray-500" size={18} />
            <input
              type="text"
              placeholder="Search tenants by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
          </div>
          <div className="text-sm text-gray-400">
            Total Tenants: <span className="font-bold text-white">{tenants.length}</span>
          </div>
        </div>

        {/* Table */}
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-900 text-gray-400 uppercase text-xs border-b border-gray-800">
            <tr>
              <th className="px-6 py-4 font-semibold">ISP Name</th>
              <th className="px-6 py-4 font-semibold">Subscription Plan</th>
              <th className="px-6 py-4 font-semibold">Status</th>
              <th className="px-6 py-4 font-semibold">Max Users</th>
              <th className="px-6 py-4 font-semibold">Date Joined</th>
              <th className="px-6 py-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {loading ? (
              <tr><td colSpan="6" className="text-center py-12 text-gray-500 animate-pulse">Loading tenants...</td></tr>
            ) : filteredTenants.length === 0 ? (
              <tr><td colSpan="6" className="text-center py-12 text-gray-500">No tenants found.</td></tr>
            ) : (
              filteredTenants.map((tenant) => (
                <tr key={tenant.id} className="hover:bg-gray-900/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center text-purple-400">
                        <Building2 size={20} />
                      </div>
                      <span className="font-bold text-white">{tenant.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="capitalize text-gray-300 font-medium">{tenant.subscription_tier}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase border ${getStatusColor(tenant.subscription_status)}`}>
                      {tenant.subscription_status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-400 font-mono">{tenant.max_users}</td>
                  <td className="px-6 py-4 text-gray-400">
                    {new Date(tenant.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 transition-colors">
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
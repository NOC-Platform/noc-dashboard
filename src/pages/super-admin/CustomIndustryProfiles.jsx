import { useState, useEffect } from 'react';
import axios from 'axios';
import { Briefcase, Building2, ChevronRight, LayoutGrid, Search } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import TenantSidebarCustomizer from './TenantSidebarCustomizer';

export default function CustomIndustryProfiles() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const [industries, setIndustries] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedIndustry, setSelectedIndustry] = useState(null);
  const [customizingTenant, setCustomizingTenant] = useState(null);
  const [search, setSearch] = useState('');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  useEffect(() => {
    (async () => {
      try {
        const [indRes, tenRes] = await Promise.all([
          axios.get(`${API_URL}/super-admin/industries`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/super-admin/tenants`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setIndustries(indRes.data);
        setTenants(tenRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const filteredTenants = tenants.filter(t => 
    t.industry_profile_id === selectedIndustry?.id &&
    (t.name.toLowerCase().includes(search.toLowerCase()) || (t.company_name || '').toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) return <div className="p-8 text-center text-slate-500">Loading data...</div>;

  return (
    <div className="max-w-6xl space-y-6">
      <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <LayoutGrid className="text-indigo-500" /> Custom Industry Profiles
        </h1>
        <p className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Select an industry to view its assigned tenants, then customize their specific sidebars, submenus, and layouts.
        </p>
      </div>

      <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <h2 className="font-bold mb-4 flex items-center gap-2">
          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-500 text-white text-xs">1</span> 
          Select Industry
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {industries.map(ind => (
            <button
              key={ind.id}
              onClick={() => { setSelectedIndustry(ind); setSearch(''); }}
              className={`p-4 rounded-lg border text-left transition-all ${
                selectedIndustry?.id === ind.id
                  ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/20'
                  : isDark ? 'border-slate-700 hover:border-slate-600 bg-slate-800' : 'border-slate-200 hover:border-slate-300 bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Briefcase size={16} className={selectedIndustry?.id === ind.id ? 'text-indigo-500' : 'text-slate-400'} />
                <span className="font-bold text-sm">{ind.name}</span>
              </div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {tenants.filter(t => t.industry_profile_id === ind.id).length} tenants
              </p>
            </button>
          ))}
        </div>
      </div>

      {selectedIndustry && (
        <div className={`p-6 rounded-xl border animate-fade-in ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-500 text-white text-xs">2</span> 
              Select Tenant under {selectedIndustry.name}
            </h2>
            <div className="relative w-64">
              <Search className={`absolute left-3 top-2.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} size={16} />
              <input
                type="text"
                placeholder="Search tenants..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`w-full pl-9 pr-4 py-2 rounded-lg border text-sm outline-none focus:border-indigo-500 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
              />
            </div>
          </div>

          {filteredTenants.length === 0 ? (
            <p className={`text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No tenants assigned to this industry.</p>
          ) : (
            <div className="space-y-2">
              {filteredTenants.map(tenant => (
                <div key={tenant.id} className={`flex items-center justify-between p-4 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                      <Building2 size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-sm">{tenant.company_name}</p>
                      <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{tenant.name}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setCustomizingTenant(tenant)}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-lg transition"
                  >
                    Customize Sidebar <ChevronRight size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {customizingTenant && (
        <TenantSidebarCustomizer
          tenant={customizingTenant}
          onClose={() => setCustomizingTenant(null)}
        />
      )}
    </div>
  );
}
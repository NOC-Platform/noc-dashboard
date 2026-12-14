import { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import {
  Wifi, Radio, ShieldCheck, Server, Network, Zap, Flame, Camera, Building,
  Sun, BatteryCharging, HeartPulse, Landmark, Cpu, Truck, TrainFront,
  GraduationCap, Store, Factory, RadioTower, Briefcase,
  Building2, ChevronRight, Search, SearchX, Users, AlertTriangle, RefreshCw, PanelLeft,
} from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import TenantSidebarCustomizer from './TenantSidebarCustomizer';

const ICON_MAP = {
  Wifi, Radio, ShieldCheck, Server, Network, Zap, Flame, Camera, Building,
  Sun, BatteryCharging, HeartPulse, Landmark, Cpu, Truck, TrainFront,
  GraduationCap, Store, Factory, RadioTower, Briefcase,
};

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const HEX = /^#[0-9a-f]{6}$/i;
const safeHex = (v, fb) => (HEX.test(v || '') ? v : fb);

export default function CustomIndustryProfiles() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const [industries, setIndustries] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedId, setSelectedId] = useState(null);
  const [customizingTenant, setCustomizingTenant] = useState(null);
  const [industrySearch, setIndustrySearch] = useState('');
  const [tenantSearch, setTenantSearch] = useState('');

  const token = localStorage.getItem('super_admin_token');

  /* ---------- theme tokens ---------- */
  const t = {
    surface: isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
    divider: isDark ? 'border-slate-800' : 'border-slate-200',
    muted: isDark ? 'text-slate-400' : 'text-slate-500',
    faint: isDark ? 'text-slate-500' : 'text-slate-400',
    heading: isDark ? 'text-white' : 'text-slate-900',
    hover: isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100',
    input: isDark
      ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-600'
      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400',
  };
  const inputCls = `w-full rounded-lg border py-2 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 ${t.input}`;

  /* ---------- data ---------- */
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [indRes, tenRes] = await Promise.all([
        axios.get(`${API_URL}/super-admin/industries`, { headers }),
        axios.get(`${API_URL}/super-admin/tenants`, { headers }),
      ]);
      setIndustries(indRes.data);
      setTenants(tenRes.data);
      // Open on the first industry that has tenants so the page is never empty.
      setSelectedId((current) => {
        if (current) return current;
        const withTenants = indRes.data.find((i) => tenRes.data.some((tn) => tn.industry_profile_id === i.id));
        return (withTenants || indRes.data[0])?.id ?? null;
      });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Could not load industries and tenants. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  /* ---------- derived ---------- */
  const tenantCounts = useMemo(() => {
    const map = {};
    tenants.forEach((tn) => { map[tn.industry_profile_id] = (map[tn.industry_profile_id] || 0) + 1; });
    return map;
  }, [tenants]);

  const selectedIndustry = industries.find((i) => i.id === selectedId) || null;

  const visibleIndustries = industries.filter((i) =>
    i.name.toLowerCase().includes(industrySearch.toLowerCase())
  );

  const industryTenants = tenants.filter((tn) => tn.industry_profile_id === selectedId);
  const filteredTenants = industryTenants.filter((tn) => {
    const q = tenantSearch.toLowerCase();
    return (tn.name || '').toLowerCase().includes(q) || (tn.company_name || '').toLowerCase().includes(q);
  });

  const selectIndustry = (id) => {
    setSelectedId(id);
    setTenantSearch('');
  };

  /* ---------- loading ---------- */
  if (loading) {
    const bar = isDark ? 'bg-slate-800' : 'bg-slate-200';
    return (
      <div className="max-w-full space-y-6" aria-busy="true">
        <div className={`h-16 w-80 animate-pulse rounded-lg ${bar}`} />
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <div className={`h-96 animate-pulse rounded-xl ${bar}`} />
          <div className={`h-96 animate-pulse rounded-xl ${bar}`} />
        </div>
      </div>
    );
  }

  /* ---------- error ---------- */
  if (error) {
    return (
      <div className={`mx-auto mt-10 max-w-md rounded-xl border p-8 text-center ${t.surface}`}>
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-500/10 text-red-500">
          <AlertTriangle size={20} />
        </div>
        <h2 className={`font-semibold ${t.heading}`}>Couldn't load this page</h2>
        <p className={`mt-1 text-sm ${t.muted}`}>{error}</p>
        <button
          onClick={load}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
        >
          <RefreshCw size={15} /> Try again
        </button>
      </div>
    );
  }

  const SelectedIcon = ICON_MAP[selectedIndustry?.icon] || Briefcase;
  const selectedColor = safeHex(selectedIndustry?.default_colors?.primary_color, '#2563EB');

  return (
    <div className="max-w-full space-y-6">
      {/* Header */}
      <header className="space-y-3">
{/*         <nav aria-label="Breadcrumb" className={`flex flex-wrap items-center gap-1.5 text-xs ${t.faint}`}>
          <span>Super Admin</span>
          <ChevronRight size={12} />
          <span className={selectedIndustry ? '' : t.muted}>Custom Industry Profile</span>
          {selectedIndustry && (
            <>
              <ChevronRight size={12} />
              <span className={t.muted}>{selectedIndustry.name}</span>
            </>
          )}
        </nav> */}
 {/*        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className={`text-2xl font-bold tracking-tight ${t.heading}`}>Custom Industry Profile</h1>
            <p className={`mt-1 max-w-xl text-sm ${t.muted}`}>
              Pick an industry, then choose a tenant to customize its sidebar menus and submenus.
            </p>
          </div>
          <dl className="flex items-center gap-6">
            {[
              ['Industries', industries.length],
              ['Tenants', tenants.length],
            ].map(([label, value]) => (
              <div key={label} className="text-right">
                <dd className={`text-xl font-semibold tabular-nums ${t.heading}`}>{value}</dd>
                <dt className={`text-xs ${t.faint}`}>{label}</dt>
              </div>
            ))}
          </dl>
        </div> */}
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[300px_1fr]">
        {/* ---------------- Industry rail ---------------- */}
        <aside className={`overflow-hidden rounded-xl border lg:sticky lg:top-4 ${t.surface}`}>
          <div className={`border-b p-3 ${t.divider}`}>
            <div className="relative">
              <Search className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${t.faint}`} size={15} />
              <input
                type="search"
                aria-label="Search industries"
                placeholder="Search industries"
                value={industrySearch}
                onChange={(e) => setIndustrySearch(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <nav aria-label="Industries" className="max-h-[28rem] overflow-y-auto p-2 lg:max-h-[calc(100vh-14rem)]">
            {visibleIndustries.length === 0 ? (
              <p className={`px-3 py-6 text-center text-sm ${t.muted}`}>No industries match "{industrySearch}".</p>
            ) : (
              <ul className="space-y-0.5">
                {visibleIndustries.map((ind) => {
                  const Icon = ICON_MAP[ind.icon] || Briefcase;
                  const color = safeHex(ind.default_colors?.primary_color, '#2563EB');
                  const active = ind.id === selectedId;
                  const count = tenantCounts[ind.id] || 0;
                  return (
                    <li key={ind.id}>
                      <button
                        onClick={() => selectIndustry(ind.id)}
                        aria-current={active ? 'true' : undefined}
                        className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                          active
                            ? isDark ? 'bg-blue-500/15' : 'bg-blue-50'
                            : t.hover
                        }`}
                      >
                        {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-blue-500" />}
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                          style={{ backgroundColor: `${color}1F`, color }}
                        >
                          <Icon size={16} />
                        </span>
                        <span className={`min-w-0 flex-1 truncate text-sm ${active ? 'font-semibold text-blue-500' : `font-medium ${t.heading}`}`}>
                          {ind.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                            active
                              ? 'bg-blue-500/15 text-blue-500'
                              : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'
                          }`}
                          title={`${count} ${count === 1 ? 'tenant' : 'tenants'}`}
                        >
                          {count}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </nav>
        </aside>

        {/* ---------------- Tenant panel ---------------- */}
        <section className={`overflow-hidden rounded-xl border ${t.surface}`} aria-live="polite">
          {!selectedIndustry ? (
            <div className="flex flex-col items-center px-6 py-20 text-center">
              <PanelLeft size={32} className={t.faint} />
              <h2 className={`mt-3 font-semibold ${t.heading}`}>Select an industry</h2>
              <p className={`mt-1 max-w-xs text-sm ${t.muted}`}>
                Choose an industry from the list to see the tenants you can customize.
              </p>
            </div>
          ) : (
            <>
              {/* Panel header */}
              <div className={`flex flex-wrap items-center justify-between gap-4 border-b p-5 ${t.divider}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${selectedColor}1F`, color: selectedColor }}
                  >
                    <SelectedIcon size={22} />
                  </div>
                  <div className="min-w-0">
                    <h2 className={`truncate font-semibold ${t.heading}`}>{selectedIndustry.name}</h2>
                    <p className={`flex items-center gap-1.5 text-xs ${t.muted}`}>
                      <Users size={13} />
                      {industryTenants.length} {industryTenants.length === 1 ? 'tenant' : 'tenants'}
                    </p>
                  </div>
                </div>

                {industryTenants.length > 0 && (
                  <div className="relative w-full sm:w-64">
                    <Search className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${t.faint}`} size={15} />
                    <input
                      type="search"
                      aria-label="Search tenants"
                      placeholder="Search tenants"
                      value={tenantSearch}
                      onChange={(e) => setTenantSearch(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                )}
              </div>

              {/* Tenant list */}
              {industryTenants.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-16 text-center">
                  <Building2 size={32} className={t.faint} />
                  <h3 className={`mt-3 font-semibold ${t.heading}`}>No tenants yet</h3>
                  <p className={`mt-1 max-w-sm text-sm ${t.muted}`}>
                    Assign this industry to a tenant from the Tenants page and it will appear here.
                  </p>
                </div>
              ) : filteredTenants.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-16 text-center">
                  <SearchX size={32} className={t.faint} />
                  <h3 className={`mt-3 font-semibold ${t.heading}`}>No tenants match</h3>
                  <p className={`mt-1 text-sm ${t.muted}`}>Try a different company or tenant name.</p>
                  <button
                    onClick={() => setTenantSearch('')}
                    className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <ul className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
                  {filteredTenants.map((tenant) => (
                    <li
                      key={tenant.id}
                      className={`flex items-center justify-between gap-4 px-5 py-4 transition ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                          style={{ backgroundColor: `${selectedColor}1F`, color: selectedColor }}
                        >
                          <Building2 size={19} />
                        </div>
                        <div className="min-w-0">
                          <p className={`truncate text-sm font-semibold ${t.heading}`}>
                            {tenant.company_name || tenant.name}
                          </p>
                          {tenant.company_name && (
                            <p className={`truncate text-xs ${t.muted}`}>{tenant.name}</p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => setCustomizingTenant(tenant)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                      >
                        Customize sidebar <ChevronRight size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      </div>

      {customizingTenant && (
        <TenantSidebarCustomizer
          tenant={customizingTenant}
          onClose={() => setCustomizingTenant(null)}
        />
      )}
    </div>
  );
}

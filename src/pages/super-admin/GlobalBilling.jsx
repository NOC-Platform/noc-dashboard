import { useState, useEffect } from 'react';
import axios from 'axios';
import { CreditCard, Download, CheckCircle, Search, RefreshCw } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

// Exchange Rates (Mocked for now, can be swapped with real API later)
const EXCHANGE_RATES = {
  USD: 1,
  GHS: 12.50,
  GBP: 0.79,
  EUR: 0.92
};

const CURRENCY_SYMBOLS = {
  USD: '$',
  GHS: 'GH₵',
  GBP: '£',
  EUR: '€'
};

export default function GlobalBilling() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const [search, setSearch] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [metrics, setMetrics] = useState({ total_revenue: 0, pending_amount: 0, active_subscriptions: 0 });
  const [loading, setLoading] = useState(true);

  // Filter & Sort States
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currency, setCurrency] = useState('USD');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  const fetchBillingData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/super-admin/billing`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInvoices(res.data.invoices || []);
      setMetrics({
        total_revenue: res.data.total_revenue || 0,
        pending_amount: res.data.pending_amount || 0,
        active_subscriptions: res.data.active_subscriptions || 0
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBillingData(); }, []);

  const handleGenerateInvoices = async () => {
    try {
      await axios.post(`${API_URL}/super-admin/billing/generate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchBillingData();
    } catch (err) { alert("Failed to generate invoices"); }
  };

  // Filter & Sort Logic
  const filteredInvoices = invoices
    .filter(inv => {
      const matchesSearch = inv.tenant_name.toLowerCase().includes(search.toLowerCase()) || inv.invoice_number.toLowerCase().includes(search.toLowerCase());
      const matchesPlan = planFilter === 'all' || inv.plan.toLowerCase() === planFilter.toLowerCase();
      const matchesStatus = statusFilter === 'all' || inv.status.toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesPlan && matchesStatus;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  // Currency Converter Helper
  const formatCurrency = (amount) => {
    const converted = amount * EXCHANGE_RATES[currency];
    return `${CURRENCY_SYMBOLS[currency]}${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Date & Time Formatter Helper
  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Global Tenant Billing</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage subscriptions, invoices, and billing history across all tenants.</p>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Revenue (MTD)</p>
          <h3 className="text-3xl font-bold mt-2 text-emerald-500">{formatCurrency(metrics.total_revenue)}</h3>
        </div>
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Pending Invoices</p>
          <h3 className="text-3xl font-bold mt-2 text-orange-500">{formatCurrency(metrics.pending_amount)}</h3>
        </div>
        <div className={`p-6 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Active Subscriptions</p>
          <h3 className="text-3xl font-bold mt-2 text-indigo-500">{metrics.active_subscriptions}</h3>
        </div>
      </div>

      {/* CONTROLS */}
      <div className={`p-4 rounded-xl border flex flex-col md:flex-row gap-4 justify-between items-center ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          <div className="relative">
            <Search className={`absolute left-3 top-2.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} size={16} />
            <input type="text" placeholder="Search invoices..." value={search} onChange={(e) => setSearch(e.target.value)} className={`pl-9 pr-3 py-2 rounded-lg border text-sm outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} />
          </div>
          <select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)} className={`px-3 py-2 rounded-lg border text-sm outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}>
            <option value="all">All Plans</option>
            <option value="starter">Starter</option>
            <option value="growth">Growth</option>
            <option value="enterprise">Enterprise</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`px-3 py-2 rounded-lg border text-sm outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}>
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
          </select>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <button onClick={handleGenerateInvoices} className={`text-xs flex items-center gap-1 px-3 py-2 rounded-lg border ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
            <RefreshCw size={14}/> Generate Invoices
          </button>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={`px-3 py-2 rounded-lg border text-sm font-bold outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}>
            <option value="USD">USD ($)</option>
            <option value="GHS">GHS (GH₵)</option>
            <option value="GBP">GBP (£)</option>
            <option value="EUR">EUR (€)</option>
          </select>
        </div>
      </div>

      {/* DATA TABLE */}
      <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <table className="w-full text-left text-sm">
          <thead className={`uppercase text-xs border-b ${isDark ? 'bg-slate-900 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
            <tr>
              <th className="px-6 py-4 font-semibold">Invoice ID</th>
              <th className="px-6 py-4 font-semibold">Tenant</th>
              <th className="px-6 py-4 font-semibold">Plan</th>
              <th className="px-6 py-4 font-semibold">Amount</th>
              <th className="px-6 py-4 font-semibold">Date Issued / Paid</th>
              <th className="px-6 py-4 font-semibold">Status</th>
              <th className="px-6 py-4 text-right">Download</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
            {loading ? (
              <tr><td colSpan="7" className="text-center py-12 text-slate-500">Loading billing data...</td></tr>
            ) : filteredInvoices.length === 0 ? (
              <tr><td colSpan="7" className="text-center py-12 text-slate-500">No invoices found. Click "Generate Invoices" to create real billing records.</td></tr>
            ) : (
              filteredInvoices.map(inv => (
                <tr key={inv.id} className={`${isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}`}>
                  <td className="px-6 py-4 font-mono text-xs">{inv.invoice_number}</td>
                  <td className="px-6 py-4 font-medium">{inv.tenant_name}</td>
                  <td className="px-6 py-4 capitalize">{inv.plan}</td>
                  <td className="px-6 py-4 font-bold">{formatCurrency(inv.amount)}</td>
                  <td className="px-6 py-4 text-xs">
                    {formatDateTime(inv.date)}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold flex items-center gap-1 w-fit ${inv.status === 'paid' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-orange-500/10 text-orange-500'}`}>
                      {inv.status === 'paid' && <CheckCircle size={12} />} {inv.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className={`p-2 rounded ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-200'}`}><Download size={16}/></button>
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
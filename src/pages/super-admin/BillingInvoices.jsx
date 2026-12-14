import { useState, useMemo } from 'react';
import { CreditCard, Download, CheckCircle, Clock, Search, DollarSign, Building2, FileText } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

/*
  Sample data — swap this for your API response. Everything on the page (KPIs, filters, export)
  is derived from this one list, so nothing else needs to change.
  amount = number (USD), date = ISO string, status = 'Paid' | 'Pending'.
*/
const INVOICES = [
  { id: 'INV-2023-001', tenant: 'Ecoband Networks', amount: 199, date: '2023-12-01', status: 'Paid' },
  { id: 'INV-2023-002', tenant: 'Tizeti', amount: 499, date: '2023-12-01', status: 'Paid' },
  { id: 'INV-2023-003', tenant: 'Comsys', amount: 199, date: '2023-11-28', status: 'Pending' },
];

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const fmtDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

const surface = (isDark) => (isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200 shadow-sm');

function downloadCsv(filename, rows) {
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const header = ['Invoice ID', 'Tenant', 'Amount (USD)', 'Date', 'Status'];
  const lines = [header, ...rows.map((r) => [r.id, r.tenant, r.amount.toFixed(2), r.date, r.status])].map((l) => l.map(esc).join(','));
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function KpiCard({ isDark, label, value, icon: Icon, accent, tint, valueClass, footer }) {
  return (
    <div className={`relative overflow-hidden p-5 rounded-xl border ${surface(isDark)}`}>
      <span className="absolute inset-x-0 top-0 h-0.5" style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }} />
      <div className="flex justify-between items-start">
        <div className="min-w-0">
          <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</p>
          <h3 className={`text-3xl font-bold mt-2 tabular-nums ${valueClass}`}>{value}</h3>
          {footer && <div className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{footer}</div>}
        </div>
        <div className={`p-2 rounded-lg ${tint}`}><Icon size={20} /></div>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const paid = status === 'Paid';
  return (
    <span className={`px-2 py-1 rounded text-xs font-bold inline-flex items-center gap-1 w-fit ${paid ? 'bg-emerald-500/10 text-emerald-500' : 'bg-orange-500/10 text-orange-500'}`}>
      {paid ? <CheckCircle size={12} /> : <Clock size={12} />} {status}
    </span>
  );
}

export default function BillingInvoices() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const stats = useMemo(() => {
    const paid = INVOICES.filter((i) => i.status === 'Paid');
    const pending = INVOICES.filter((i) => i.status !== 'Paid');
    const paidTotal = paid.reduce((s, i) => s + i.amount, 0);
    const pendingTotal = pending.reduce((s, i) => s + i.amount, 0);
    const billed = paidTotal + pendingTotal;
    return {
      paidTotal, pendingTotal, billed,
      paidCount: paid.length, pendingCount: pending.length,
      tenants: new Set(INVOICES.map((i) => i.tenant)).size,
      collectedPct: billed ? (paidTotal / billed) * 100 : 0,
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INVOICES.filter((inv) => {
      const matchesStatus = statusFilter === 'all' || inv.status.toLowerCase() === statusFilter;
      const matchesSearch = !q || inv.id.toLowerCase().includes(q) || inv.tenant.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [search, statusFilter]);

  const filteredTotal = filtered.reduce((s, i) => s + i.amount, 0);

  return (
    <div className="flex flex-col gap-4 h-full min-h-0 lg:overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-2xl font-bold">Billing & Invoices</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage tenant subscriptions and payments.</p>
        </div>
        <button
          onClick={() => downloadCsv(`invoices_${new Date().toISOString().split('T')[0]}.csv`, filtered)}
          disabled={filtered.length === 0}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors self-start"
        >
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 shrink-0">
        <KpiCard
          isDark={isDark} label="Total Revenue" value={money.format(stats.paidTotal)} icon={DollarSign}
          accent="#10b981" tint="bg-emerald-500/10 text-emerald-500" valueClass="text-emerald-500"
          footer={`${stats.paidCount} paid invoice${stats.paidCount === 1 ? '' : 's'}`}
        />
        <KpiCard
          isDark={isDark} label="Pending Invoices" value={money.format(stats.pendingTotal)} icon={Clock}
          accent="#f97316" tint="bg-orange-500/10 text-orange-500" valueClass="text-orange-500"
          footer={`${stats.pendingCount} awaiting payment`}
        />
        <KpiCard
          isDark={isDark} label="Billed Tenants" value={stats.tenants} icon={Building2}
          accent="#6366f1" tint="bg-indigo-500/10 text-indigo-500" valueClass="text-indigo-500"
          footer={`${INVOICES.length} invoice${INVOICES.length === 1 ? '' : 's'} issued`}
        />
        <div className={`p-5 rounded-xl border ${surface(isDark)}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Collection Rate</p>
              <h3 className="text-3xl font-bold mt-2 tabular-nums">{stats.collectedPct.toFixed(0)}%</h3>
            </div>
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-500"><CreditCard size={20} /></div>
          </div>
          <div className={`mt-4 flex h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
            <div className="bg-emerald-500" style={{ width: `${stats.collectedPct}%` }} />
            <div className="bg-orange-500" style={{ width: `${stats.billed ? 100 - stats.collectedPct : 0}%` }} />
          </div>
          <div className={`mt-2 flex justify-between text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-emerald-500" />Paid</span>
            <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-orange-500" />Pending</span>
          </div>
        </div>
      </div>

      {/* INVOICE TABLE */}
      <div className={`rounded-xl border overflow-hidden flex flex-col flex-1 min-h-[320px] lg:min-h-0 ${surface(isDark)}`}>
        <div className={`p-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="relative w-full sm:max-w-sm">
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} size={16} />
            <input
              type="text"
              placeholder="Search invoice ID or tenant..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-9 pr-4 py-2 rounded-lg border text-sm outline-none focus:border-indigo-500 transition-colors ${isDark ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
            />
          </div>
          <div className={`flex gap-0.5 p-1 rounded-lg border self-start ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
            {['all', 'paid', 'pending'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 text-xs font-bold uppercase rounded-md transition-colors ${
                  statusFilter === s ? 'bg-indigo-600 text-white shadow-sm' : isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className={`sticky top-0 z-10 uppercase text-xs border-b ${isDark ? 'bg-slate-900 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
              <tr>
                <th className="px-6 py-4 font-semibold">Invoice ID</th>
                <th className="px-6 py-4 font-semibold">Tenant</th>
                <th className="px-6 py-4 font-semibold">Amount</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Download</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {filtered.map((inv) => (
                <tr key={inv.id} className={isDark ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50'}>
                  <td className="px-6 py-4 font-mono text-xs">{inv.id}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}><Building2 size={16} /></div>
                      <span className="font-medium">{inv.tenant}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold tabular-nums">{money.format(inv.amount)}</td>
                  <td className={`px-6 py-4 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{fmtDate(inv.date)}</td>
                  <td className="px-6 py-4"><StatusPill status={inv.status} /></td>
                  <td className="px-6 py-4 text-right">
                    <button
                      title="Download invoice (CSV)"
                      onClick={() => downloadCsv(`${inv.id}.csv`, [inv])}
                      className={`p-2 rounded transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-200'}`}
                    >
                      <Download size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className={`p-3 rounded-xl mb-3 ${isDark ? 'bg-slate-900 text-slate-500' : 'bg-slate-100 text-slate-400'}`}><FileText size={22} /></div>
              <p className="font-bold">No invoices found</p>
              <p className="text-sm text-slate-500 mt-1">Try a different search or status filter.</p>
            </div>
          )}
        </div>

        <div className={`px-6 py-2 border-t text-xs font-medium shrink-0 flex justify-between ${isDark ? 'bg-slate-900/50 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
          <span>Showing {filtered.length} of {INVOICES.length} invoices</span>
          <span className="tabular-nums">Total: {money.format(filteredTotal)}</span>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Leaf, Loader2, RefreshCw, Ticket as TicketIcon, ArrowRight } from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  CREATED: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  ASSIGNED: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
  RESOLVED: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  FAILED: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
};

export default function ProjectGreenLeads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/tickets/green-leads`, { headers });
      setLeads(res.data || []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load leads');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const convert = async (lead) => {
    if (!window.confirm(`Convert ${lead.customer_name} into a ticket?`)) return;
    setBusyId(lead.id);
    setError('');
    try {
      const res = await axios.post(`${API_URL}/tickets/from-green/${lead.id}`, {}, { headers });
      setToast(res.data?.message || 'Converted to ticket');
      await load();
      setTimeout(() => setToast(''), 3000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Conversion failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Project Green Leads</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Field-captured prospects ready to convert into tickets.</p>
        </div>
        <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {toast && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-800">
          <Loader2 className="mx-auto animate-spin text-slate-400" size={26} />
        </div>
      ) : leads.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-800">
          <Leaf className="mx-auto mb-2 text-emerald-500" size={26} />
          <p className="text-sm text-slate-500 dark:text-slate-400">No leads yet.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-900 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Order / Request</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {leads.map((l) => {
                const already = (l.fault_status || '').toUpperCase() === 'CREATED';
                return (
                  <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-white">{l.customer_name}</p>
                      {l.account_number && <p className="text-xs text-slate-500 dark:text-slate-400">Acct: {l.account_number}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {l.contact_info || '—'}
                      {l.fixed_line_number && <p className="text-xs text-slate-500">Fixed: {l.fixed_line_number}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {l.order_type && <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">{l.order_type}</span>}
                        {l.request_type && <span className="rounded bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">{l.request_type}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${STATUS_STYLES[l.fault_status] || 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                        {l.fault_status || 'PENDING'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {already ? (
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Ticket created</span>
                      ) : (
                        <button disabled={busyId === l.id} onClick={() => convert(l)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50">
                          {busyId === l.id ? <Loader2 size={13} className="animate-spin" /> : <TicketIcon size={13} />}
                          Convert to Ticket <ArrowRight size={12} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
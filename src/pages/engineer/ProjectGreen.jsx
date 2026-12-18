import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Plus, Loader2, AlertTriangle, User, Phone, X,
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'text-slate-900 dark:text-white';
const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';

const ORDER_TYPES = ['FTTH', 'DSL', 'MOBILE'];
const REQUEST_TYPES = ['DATA', 'GENERAL', 'RELOCATION', 'FAULT'];
const FAULT_STATUSES = ['PENDING', 'CREATED', 'ASSIGNED', 'RESOLVED', 'FAILED'];

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  CREATED: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  ASSIGNED: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
  RESOLVED: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  FAILED: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
};

export default function ProjectGreen() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    customer_name: '', contact_info: '', account_number: '', fixed_line_number: '',
    comments: '', order_type: '', request_type: '', fault_status: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');

  const load = async () => {
    try {
      const res = await axios.get(`${API_URL}/engineer/project-green`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLeads(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.customer_name.trim()) { setError('Customer name is required'); return; }
    setError('');
    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/engineer/project-green`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setForm({
        customer_name: '', contact_info: '', account_number: '', fixed_line_number: '',
        comments: '', order_type: '', request_type: '', fault_status: '',
      });
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full pb-24">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className={`text-2xl font-bold ${heading}`}>Project Green</h1>
          <p className={`mt-1 text-sm ${muted}`}>Customer prospects you've captured.</p>
        </div>
        <button onClick={() => setShowForm(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 ${focusRing}`}>
          <Plus size={18} /> Add customer
        </button>
      </div>

      {loading ? (
        <div className={`${card} p-10 text-center`}>
          <Loader2 size={28} className="mx-auto animate-spin text-slate-400" />
        </div>
      ) : leads.length === 0 ? (
        <div className={`${card} flex flex-col items-center px-6 py-16 text-center`}>
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10">
            <User size={26} />
          </div>
          <p className={`font-semibold ${heading}`}>No prospects yet</p>
          <p className={`mt-1 text-sm ${muted}`}>Tap "Add customer" to capture a new lead.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {leads.map((l) => (
            <div key={l.id} className={`${card} p-5`}>
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <User size={18} />
                </div>
                {l.fault_status && (
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STATUS_STYLES[l.fault_status] || 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                    {l.fault_status}
                  </span>
                )}
              </div>

              <p className={`truncate text-base font-bold ${heading}`}>{l.customer_name}</p>

              <div className={`mt-2 space-y-1 text-xs ${muted}`}>
                {l.contact_info && (
                  <div className="flex items-center gap-1.5"><Phone size={12} /> {l.contact_info}</div>
                )}
                {l.account_number && <div>Acct: {l.account_number}</div>}
                {l.fixed_line_number && <div>Fixed: {l.fixed_line_number}</div>}
              </div>

              {(l.order_type || l.request_type) && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {l.order_type && (
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                      {l.order_type}
                    </span>
                  )}
                  {l.request_type && (
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                      {l.request_type}
                    </span>
                  )}
                </div>
              )}

              {l.comments && (
                <p className={`mt-3 line-clamp-2 text-xs ${muted}`}>{l.comments}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm sm:items-center sm:justify-center">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl dark:bg-slate-800 sm:rounded-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className={`text-lg font-bold ${heading}`}>New customer prospect</h3>
              <button onClick={() => setShowForm(false)} aria-label="Close"
                className={`rounded-lg p-2 ${muted} hover:bg-slate-100 dark:hover:bg-slate-700 ${focusRing}`}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Customer Name" required value={form.customer_name} onChange={(v) => setForm(f => ({ ...f, customer_name: v }))} />
                <Field label="Contact Info" value={form.contact_info} onChange={(v) => setForm(f => ({ ...f, contact_info: v }))} />
                <Field label="Account Number" value={form.account_number} onChange={(v) => setForm(f => ({ ...f, account_number: v }))} />
                <Field label="Fixed Line Number" value={form.fixed_line_number} onChange={(v) => setForm(f => ({ ...f, fixed_line_number: v }))} />
              </div>

              <div>
                <label className={`mb-1.5 block text-sm font-medium ${muted}`}>Comments</label>
                <textarea value={form.comments} onChange={(e) => setForm(f => ({ ...f, comments: e.target.value }))}
                  rows={2}
                  className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm ${heading} outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <SelectField label="Order Type" value={form.order_type} onChange={(v) => setForm(f => ({ ...f, order_type: v }))} options={ORDER_TYPES} />
                <SelectField label="Request Type" value={form.request_type} onChange={(v) => setForm(f => ({ ...f, request_type: v }))} options={REQUEST_TYPES} />
                <SelectField label="Fault Status" value={form.fault_status} onChange={(v) => setForm(f => ({ ...f, fault_status: v }))} options={FAULT_STATUSES} />
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setShowForm(false)}
                  className={`rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold ${heading} hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 ${focusRing}`}>
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50 ${focusRing}`}>
                  {submitting ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, required, type = 'text' }) {
  return (
    <div>
      <label className={`mb-1.5 block text-sm font-medium ${muted}`}>
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm ${heading} outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`} />
    </div>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <div>
      <label className={`mb-1.5 block text-sm font-medium ${muted}`}>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm ${heading} outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`}>
        <option value="">Select…</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
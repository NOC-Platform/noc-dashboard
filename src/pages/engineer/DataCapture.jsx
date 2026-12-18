import { useState } from 'react';
import axios from 'axios';
import { ArrowLeft, CheckCircle, Loader2, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'text-slate-900 dark:text-white';
const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';

const FIELDS = [
  { key: 'account_number', label: 'Account Number', required: true },
  { key: 'phone_number', label: 'Phone Number', required: true },
  { key: 'user_id', label: 'User ID', required: true },
  { key: 'contact_no_1', label: 'Contact No 1', required: true },
  { key: 'contact_no_2', label: 'Contact No 2', required: false },
  { key: 'email', label: 'Email', required: true, type: 'email' },
  { key: 'first_name', label: 'First Name', required: true },
  { key: 'last_name', label: 'Last Name', required: true },
  { key: 'address', label: 'Address', required: true, multiline: true },
  { key: 'postal_address', label: 'Postal Address', required: true },
  { key: 'street_name', label: 'Street Name', required: true },
  { key: 'location_address', label: 'Location Address', required: true, multiline: true },
  { key: 'note', label: 'Note', required: true, multiline: true },
];

export default function DataCapture() {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map(f => [f.key, ''])));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState('');
  const token = localStorage.getItem('token');

  const validate = () => {
    const errs = {};
    FIELDS.forEach((f) => {
      const v = (form[f.key] || '').trim();
      if (f.required && !v) errs[f.key] = `Please enter ${f.label.toLowerCase()}`;
      if (f.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errs[f.key] = 'Invalid email';
    });
    return errs;
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setServerError('');
    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/engineer/data-capture`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDone(true);
      setTimeout(() => navigate('/engineer'), 1500);
    } catch (err) {
      setServerError(err.response?.data?.detail || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-500/20">
            <CheckCircle size={40} className="text-emerald-500" />
          </div>
          <h2 className={`text-2xl font-bold ${heading}`}>Data Captured</h2>
          <p className={muted}>Redirecting…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl pb-24">
      <div className="mb-6">
        <h1 className={`text-xl font-bold ${heading}`}>Data Capture</h1>
        <p className={`mt-1 text-sm ${muted}`}>Capture new customer details from the field.</p>
      </div>

      <form onSubmit={submit} className={`${card} space-y-4 p-5`} noValidate>
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className={`mb-1.5 block text-sm font-medium ${muted}`}>
              {f.label} {f.required && <span className="text-rose-500">*</span>}
            </label>
            {f.multiline ? (
              <textarea
                value={form[f.key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                rows={2}
                className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm ${heading} placeholder-slate-400 outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`}
              />
            ) : (
              <input
                type={f.type || 'text'}
                value={form[f.key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm ${heading} placeholder-slate-400 outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`}
              />
            )}
            {errors[f.key] && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors[f.key]}</p>
            )}
          </div>
        ))}

        {serverError && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            {serverError}
          </div>
        )}

        <button type="submit" disabled={submitting}
          className={`w-full rounded-xl py-3 font-semibold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-50 ${focusRing}`}
          style={{ backgroundColor: 'var(--tenant-primary)' }}>
          {submitting ? <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Submitting…</span> : 'Submit'}
        </button>
      </form>
    </div>
  );
}
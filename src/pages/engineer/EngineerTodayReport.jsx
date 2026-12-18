import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle, Clock, MapPin, Package, Route, FileText, Loader2, AlertTriangle,
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'text-slate-900 dark:text-white';
const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';

const SEVERITY = {
  disaster: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300',
  high: 'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-300',
  average: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300',
  warning: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300',
};
const sevClass = (s) => SEVERITY[(s || '').toLowerCase()] || SEVERITY.warning;

const PRODUCT_LINE_LABELS = {
  ftth: 'FTTH',
  copper: 'Copper',
  radio: 'Radio',
  unknown: 'Other',
};

export default function EngineerTodayReport() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');

  const load = async () => {
    try {
      setError('');
      const res = await axios.get(`${API_URL}/engineer/today-report`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(res.data || null);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not load report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <div className="w-full space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />)}
        </div>
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full">
        <button onClick={() => navigate('/engineer')}
          className={`mb-4 flex items-center gap-2 text-sm font-medium ${muted} hover:text-slate-900 dark:hover:text-white ${focusRing}`}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 dark:border-rose-500/30 dark:bg-rose-500/10">
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle className="text-rose-500" size={20} />
            <h2 className="text-lg font-bold text-rose-700 dark:text-rose-300">Could not load report</h2>
          </div>
          <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>
        </div>
      </div>
    );
  }

  const resolvedCount = data?.resolved_count || 0;
  const totalDistance = data?.total_distance_km || 0;
  const materials = data?.materials_summary || [];
  const tickets = data?.tickets || [];
  const date = data?.date ? new Date(data.date).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Today';

  return (
    <div className="w-full pb-24">
      <button onClick={() => navigate('/engineer')}
        className={`mb-4 flex items-center gap-2 text-sm font-medium ${muted} hover:text-slate-900 dark:hover:text-white ${focusRing}`}>
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className={`text-2xl font-bold ${heading}`}>Today's Report</h1>
          <p className={`mt-1 text-sm ${muted}`}>{date}</p>
        </div>
      </div>

      {/* Summary stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className={`${card} p-4`}>
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle size={18} />
          </div>
          <p className={`text-3xl font-extrabold leading-none tabular-nums ${heading}`}>{resolvedCount}</p>
          <p className={`mt-1 text-xs font-medium ${muted}`}>Jobs resolved</p>
        </div>

        <div className={`${card} p-4`}>
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Route size={18} />
          </div>
          <p className={`text-3xl font-extrabold leading-none tabular-nums ${heading}`}>
            {totalDistance > 0 ? totalDistance.toFixed(1) : '0'}
          </p>
          <p className={`mt-1 text-xs font-medium ${muted}`}>Distance (km)</p>
        </div>

        <div className={`${card} p-4`}>
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300">
            <Package size={18} />
          </div>
          <p className={`text-3xl font-extrabold leading-none tabular-nums ${heading}`}>{materials.length}</p>
          <p className={`mt-1 text-xs font-medium ${muted}`}>Material types used</p>
        </div>

        <div className={`${card} p-4`}>
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300">
            <FileText size={18} />
          </div>
          <p className={`text-3xl font-extrabold leading-none tabular-nums ${heading}`}>{tickets.length}</p>
          <p className={`mt-1 text-xs font-medium ${muted}`}>Tickets in report</p>
        </div>
      </div>

      {/* Materials summary */}
      <section className="mb-6">
        <h2 className={`mb-3 text-base font-bold ${heading}`}>Materials summary</h2>
        {materials.length === 0 ? (
          <div className={`${card} p-6 text-center`}>
            <p className={`text-sm ${muted}`}>No materials recorded today.</p>
          </div>
        ) : (
          <ul className={`${card} divide-y divide-slate-100 dark:divide-slate-700`}>
            {materials.map((m) => (
              <li key={m.name} className="flex items-center justify-between p-4">
                <span className={`text-sm font-medium ${heading}`}>{m.name}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums dark:bg-slate-700 dark:text-slate-200">
                  × {m.total_quantity}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Resolved tickets list */}
      <section>
        <h2 className={`mb-3 text-base font-bold ${heading}`}>Resolved tickets</h2>
        {tickets.length === 0 ? (
          <div className={`${card} flex flex-col items-center px-6 py-12 text-center`}>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10">
              <CheckCircle size={24} />
            </div>
            <p className={`font-medium ${heading}`}>Nothing resolved yet today</p>
            <p className={`mt-1 text-sm ${muted}`}>Jobs you resolve will show here.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {tickets.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => navigate(`/engineer/jobs/${t.id}`)}
                  className={`${card} ${focusRing} flex w-full items-start justify-between gap-3 p-4 text-left transition hover:border-indigo-400`}>
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${sevClass(t.severity)}`}>
                        {t.severity || 'Warning'}
                      </span>
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                        {PRODUCT_LINE_LABELS[t.product_line] || 'Other'}
                      </span>
                      {t.resolved_at && (
                        <span className={`ml-auto flex items-center gap-1 text-xs ${muted}`}>
                          <Clock size={12} /> {new Date(t.resolved_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    <p className={`truncate text-sm font-bold ${heading}`}>{t.title}</p>
                    {t.region && (
                      <p className={`mt-1 flex items-center gap-1 text-xs ${muted}`}>
                        <MapPin size={12} /> {t.region}
                      </p>
                    )}
                    {t.reason_label && (
                      <p className={`mt-1 text-xs ${muted}`}>Reason: <span className="font-medium text-slate-700 dark:text-slate-300">{t.reason_label}</span></p>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
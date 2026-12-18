import { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  CheckCircle, Clock, Calendar, Pencil, X, MapPin, Package, Plus, Trash2,
} from 'lucide-react';

const MATERIAL_CATALOG = [
  'Optical Patch Cords', 'Pigtails', 'Optical Fiber Connectors',
  'Optical Fiber Adapters (SC/LC)', 'Drop Cable', 'Indoor Optical Cable',
  'Outdoor Optical Cable', 'ONT', 'Optical Modem', 'SFP Optical Module',
  'Heat Shrink Tubing', 'Insulation Tape', 'Cable Ties',
];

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

const timeAgo = (value) => {
  if (!value) return '';
  const s = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export default function EngineerHistory() {
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState('today');
  const [loading, setLoading] = useState(true);
  const [editJob, setEditJob] = useState(null);
  const [materialDraft, setMaterialDraft] = useState([]);
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem('token');

  const fetchHistory = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/engineer/tickets/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setHistory(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const filtered = useMemo(() => history.filter((t) => {
    if (!t.resolved_at) return false;
    const date = new Date(t.resolved_at);
    const now = new Date();
    if (filter === 'today') return date.toDateString() === now.toDateString();
    if (filter === 'week') return (now - date) < 7 * 24 * 60 * 60 * 1000;
    if (filter === 'month') return (now - date) < 30 * 24 * 60 * 60 * 1000;
    return true;
  }), [history, filter]);

  const openEdit = (job) => {
    setEditJob(job);
    setMaterialDraft((job.materials_used || job.materials || []).map((m) => ({ ...m })));
  };

  const saveMaterials = async () => {
    if (!editJob) return;
    setSaving(true);
    try {
      await axios.patch(`${API_URL}/engineer/tickets/${editJob.id}/materials`, {
        materials: materialDraft,
      }, { headers: { Authorization: `Bearer ${token}` } });
      setEditJob(null);
      fetchHistory();
    } catch (err) {
      console.error(err);
      alert('Could not save materials.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className={`${card} h-24 animate-pulse`} />
        <div className={`${card} h-32 animate-pulse`} />
        <div className={`${card} h-32 animate-pulse`} />
      </div>
    );
  }

  const FILTERS = [
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'This week' },
    { id: 'month', label: 'This month' },
    { id: 'all', label: 'All' },
  ];

  return (
    <div className="mx-auto max-w-5xl pb-24 md:pb-6">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`text-xl font-bold sm:text-2xl ${heading}`}>My History</h1>
          <p className={`mt-1 text-xs sm:text-sm ${muted}`}>Resolved jobs you've completed.</p>
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-700" role="group" aria-label="Time filter">
          {FILTERS.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${focusRing} ${
                filter === f.id
                  ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary card */}
      <div className={`${card} mb-4 flex items-center gap-4 p-5`}>
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle size={22} />
        </div>
        <div>
          <p className={`text-xs font-medium uppercase tracking-wide ${muted}`}>Resolved · {filter === 'today' ? 'Today' : filter === 'week' ? 'This week' : filter === 'month' ? 'This month' : 'All time'}</p>
          <p className={`text-3xl font-extrabold tabular-nums leading-tight ${heading}`}>{filtered.length}</p>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className={`${card} flex flex-col items-center px-6 py-16 text-center`}>
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500">
            <Calendar size={26} />
          </div>
          <p className={`font-medium ${heading}`}>No jobs resolved yet</p>
          <p className={`mt-1 text-sm ${muted}`}>Nothing completed in this period.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((t) => (
            <li key={t.id} className={`${card} overflow-hidden`}>
              <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${sevClass(t.severity)}`}>
                      {t.severity || 'Warning'}
                    </span>
                    {t.status === 'resolved' && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                        <CheckCircle size={11} /> Resolved
                      </span>
                    )}
                    {t.status === 'cancelled' && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        Cancelled
                      </span>
                    )}
                    {t.resolved_at && (
                      <span className={`ml-auto flex items-center gap-1 text-xs ${muted}`}>
                        <Clock size={12} /> {timeAgo(t.resolved_at)}
                      </span>
                    )}
                  </div>

                  <h3 className={`text-base font-bold leading-snug ${heading} sm:text-lg`}>{t.title}</h3>

                  {t.description && (
                    <p className={`mt-1 line-clamp-2 text-sm ${muted}`}>{t.description}</p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    {t.region && (
                      <span className={`flex items-center gap-1.5 text-xs ${muted}`}>
                        <MapPin size={13} /> {t.region}
                      </span>
                    )}
                    {t.resolved_at && (
                      <span className={`text-xs ${muted}`}>{new Date(t.resolved_at).toLocaleString()}</span>
                    )}
                  </div>
                </div>

                {t.status === 'resolved' && (
                  <button onClick={() => openEdit(t)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500 ${focusRing}`}>
                    <Pencil size={13} /> Edit
                  </button>
                )}
              </div>

              {(t.materials_used || t.materials)?.length > 0 && (
                <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-700/60 dark:bg-slate-900/50 sm:px-5">
                  <p className={`mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
                    <Package size={12} /> Materials used
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(t.materials_used || t.materials).map((m, i) => (
                      <span key={i} className={`inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700`}>
                        {m.name} <span className={muted}>× {m.quantity}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Edit Materials Modal */}
      {editJob && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm sm:items-center sm:justify-center">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl dark:bg-slate-800 sm:rounded-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className={`text-lg font-bold ${heading}`}>Edit Materials</h3>
                <p className={`mt-1 truncate text-xs ${muted}`}>{editJob.title}</p>
              </div>
              <button onClick={() => setEditJob(null)}
                className={`rounded-lg p-1.5 ${muted} hover:bg-slate-100 dark:hover:bg-slate-700 ${focusRing}`}>
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2 mb-3">
              {materialDraft.length === 0 && (
                <p className={`py-4 text-center text-sm italic ${muted}`}>No materials added yet.</p>
              )}
              {materialDraft.map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <select value={m.name}
                    onChange={(e) => { const next = [...materialDraft]; next[i] = { ...next[i], name: e.target.value }; setMaterialDraft(next); }}
                    className={`flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white ${focusRing}`}>
                    <option value="">Select material…</option>
                    {MATERIAL_CATALOG.map((name) => <option key={name} value={name}>{name}</option>)}
                    {m.name && !MATERIAL_CATALOG.includes(m.name) && <option value={m.name}>{m.name}</option>}
                  </select>
                  <input type="number" min={1} value={m.quantity}
                    onChange={(e) => { const next = [...materialDraft]; next[i] = { ...next[i], quantity: parseInt(e.target.value || '1', 10) }; setMaterialDraft(next); }}
                    className={`w-20 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white ${focusRing}`} />
                  <button onClick={() => setMaterialDraft(materialDraft.filter((_, j) => j !== i))}
                    className={`rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 ${focusRing}`}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <button onClick={() => setMaterialDraft([...materialDraft, { name: '', quantity: 1 }])}
              className={`mb-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300 ${focusRing}`}>
              <Plus size={14} /> Add material
            </button>

            <div className="flex gap-2">
              <button onClick={() => setEditJob(null)}
                className={`flex-1 rounded-xl bg-slate-200 py-3 font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200 ${focusRing}`}>
                Cancel
              </button>
              <button onClick={saveMaterials} disabled={saving}
                className={`flex-1 rounded-xl bg-indigo-600 py-3 font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 ${focusRing}`}>
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
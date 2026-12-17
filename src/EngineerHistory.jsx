import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { CheckCircle, Clock, Calendar, Pencil, X } from 'lucide-react';

const MATERIAL_CATALOG = [
  'Optical Patch Cords', 'Pigtails', 'Optical Fiber Connectors',
  'Optical Fiber Adapters (SC/LC)', 'Drop Cable', 'Indoor Optical Cable',
  'Outdoor Optical Cable', 'ONT', 'Optical Modem', 'SFP Optical Module',
  'Heat Shrink Tubing', 'Insulation Tape', 'Cable Ties',
];

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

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
      const res = await axios.get(`${API_URL}/engineer/tickets/history`, { headers: { Authorization: `Bearer ${token}` } });
      setHistory(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const filtered = history.filter(t => {
    if (!t.resolved_at) return false;
    const date = new Date(t.resolved_at);
    const now = new Date();
    if (filter === 'today') return date.toDateString() === now.toDateString();
    if (filter === 'week') return (now - date) < 7 * 24 * 60 * 60 * 1000;
    if (filter === 'month') return (now - date) < 30 * 24 * 60 * 60 * 1000;
    return true;
  });

  const openEdit = (job) => {
    setEditJob(job);
    setMaterialDraft((job.materials || []).map(m => ({ ...m })));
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

  if (loading) return <p className="text-gray-500">Loading...</p>;

  return (
    <div>
      <div className="mb-4 md:mb-6">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">My History</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">All your resolved jobs.</p>
      </div>

      <div className="flex gap-2 mb-4">
        {['today', 'week', 'month'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-bold capitalize ${
              filter === f
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'
            }`}
          >
            {f === 'today' ? 'Today' : f === 'week' ? 'This Week' : 'This Month'}
          </button>
        ))}
      </div>

      <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
            <CheckCircle size={20} />
          </div>
          <div>
            <p className="text-xs text-gray-500">Resolved</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{filtered.length}</p>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <Calendar size={48} className="mx-auto mb-3 text-gray-400" />
          <p className="text-sm text-gray-500">No jobs resolved in this period.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(t => (
            <div key={t.id} className="p-3 md:p-4 rounded-lg border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-gray-900 dark:text-white">{t.title}</p>
                  <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                    <span>{t.region}</span>
                    <span className="flex items-center gap-1"><Clock size={10} /> {new Date(t.resolved_at).toLocaleString()}</span>
                  </div>
                </div>
                {t.status === 'resolved' && (
                  <button
                    onClick={() => openEdit(t)}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
                  >
                    <Pencil size={12} /> Edit Materials
                  </button>
                )}
              </div>
              {t.materials && t.materials.length > 0 && (
                <div className="mt-2 rounded-lg bg-gray-50 p-2 text-xs text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                  {t.materials.map((m, i) => (
                    <span key={i} className="mr-3 inline-block">{m.name} × {m.quantity}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {editJob && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60 sm:items-center sm:justify-center">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl bg-white p-5 dark:bg-gray-800 sm:rounded-2xl">
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Edit Materials</h3>
              <button onClick={() => setEditJob(null)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-gray-500 mb-3">{editJob.title}</p>

            <div className="space-y-2 mb-3">
              {materialDraft.map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <select
                    value={m.name}
                    onChange={(e) => {
                      const next = [...materialDraft];
                      next[i] = { ...next[i], name: e.target.value };
                      setMaterialDraft(next);
                    }}
                    className="flex-1 rounded-lg border border-gray-300 px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="">Select material…</option>
                    {MATERIAL_CATALOG.map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                    {m.name && !MATERIAL_CATALOG.includes(m.name) && (
                      <option value={m.name}>{m.name}</option>
                    )}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={m.quantity}
                    onChange={(e) => {
                      const next = [...materialDraft];
                      next[i] = { ...next[i], quantity: parseInt(e.target.value || '1', 10) };
                      setMaterialDraft(next);
                    }}
                    className="w-20 rounded-lg border border-gray-300 px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                  />
                  <button
                    onClick={() => setMaterialDraft(materialDraft.filter((_, j) => j !== i))}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              <button
                onClick={() => setMaterialDraft([...materialDraft, { name: '', quantity: 1 }])}
                className="text-sm font-bold text-blue-600 hover:underline"
              >
                + Add material
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setEditJob(null)}
                className="flex-1 rounded-lg bg-gray-200 py-2.5 font-bold text-gray-700 dark:bg-gray-700 dark:text-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={saveMaterials}
                disabled={saving}
                className="flex-1 rounded-lg bg-blue-600 py-2.5 font-bold text-white disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
import { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Clock, AlertTriangle, MessageSquare, MapPin,
  Camera, X, Plus, Trash2, Package, CheckCircle, Search,
} from 'lucide-react';
import {
  JOB_STATUSES, RESOLUTION_REASONS, CANCEL_REASONS, PENDING_REASONS,
  filterReasons, resolutionRequiresProof,
} from './config/jobStatusReasons';
import ProofCapture from './components/ProofCapture';
import VoiceTextarea from './components/VoiceTextarea';

const MATERIAL_CATALOG = [
  'Optical Patch Cords',
  'Pigtails',
  'Optical Fiber Connectors',
  'Optical Fiber Adapters (SC/LC)',
  'Drop Cable',
  'Indoor Optical Cable',
  'Outdoor Optical Cable',
  'ONT',
  'Optical Modem',
  'SFP Optical Module',
  'Heat Shrink Tubing',
  'Insulation Tape',
  'Cable Ties',
];

export default function EngineerJobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const [panel, setPanel] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedReason, setSelectedReason] = useState(null);
  const [reasonQuery, setReasonQuery] = useState('');

  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [originalMaterials, setOriginalMaterials] = useState([]);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const getPosition = () => new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  });

  const sendLocationPing = async (lat, lng, accuracy, ticketId = null) => {
    try {
      await axios.post(
        `${API_URL}/engineer/location`,
        {
          lat,
          lng,
          accuracy_m: accuracy,
          ticket_id: ticketId,
          is_tracking: true,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      console.warn('Location ping failed:', err);
    }
  };

  const loadTicket = async () => {
    try {
      const res = await axios.get(`${API_URL}/engineer/tickets/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTicket(res.data.ticket);
      setHistory(res.data.comments || []);
      const existingMaterials = res.data.ticket.materials_used || [];
      setMaterials(existingMaterials.map((m) => ({ ...m })));
      setOriginalMaterials(existingMaterials.map((m) => ({ ...m })));
    } catch (err) {
      console.error('Error fetching ticket:', err);
      setError(err.response?.data?.detail || 'Could not load ticket');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const reasonsForPanel = useMemo(() => {
    let list = [];
    if (panel === 'resolution') list = RESOLUTION_REASONS;
    else if (panel === 'cancel') list = CANCEL_REASONS;
    else if (panel === 'pending') list = PENDING_REASONS;
    return filterReasons(list, reasonQuery);
  }, [panel, reasonQuery]);

  const requiresProof = useMemo(() => {
    if (panel === 'resolution' && selectedReason) {
      return resolutionRequiresProof(selectedReason);
    }
    return false;
  }, [panel, selectedReason]);

  const addMaterial = () => setMaterials((prev) => [...prev, { name: '', quantity: 1 }]);

  const updateMaterial = (index, field, value) => {
    setMaterials((prev) =>
      prev.map((m, i) =>
        i === index
          ? { ...m, [field]: field === 'quantity' ? parseInt(value, 10) || 1 : value }
          : m
      )
    );
  };

  const removeMaterial = (index) => {
    setMaterials((prev) => prev.filter((_, i) => i !== index));
  };

  const handleStatusTap = async (status) => {
    if (submitting) return;
    setError(null);
    setSelectedStatus(status);
    setSelectedReason(null);
    setReasonQuery('');
    setComment('');
    setPhotos([]);

    if (status === 'resolved') setPanel('resolution');
    else if (status === 'cancelled') setPanel('cancel');
    else if (status === 'pending') setPanel('pending');
    else {
      // Capture GPS before submitting en_route / on_site / acknowledged
      let pos = null;
      if (status === 'en_route' || status === 'on_site') {
        pos = await getPosition();
        if (pos) {
          await sendLocationPing(pos.lat, pos.lng, pos.accuracy, id);
          // Also send transition with coordinates so tickets table stores lat/lng
          try {
            await axios.post(
              `${API_URL}/tickets/${id}/transition`,
              { status: status === 'on_site' ? 'on_site' : status, lat: pos.lat, lng: pos.lng },
              { headers: { Authorization: `Bearer ${token}` } }
            );
          } catch (e) {
            console.warn('Transition with GPS failed, falling through to resolve endpoint:', e);
          }
        }
      }
      submitStatus(status, pos ? { lat: pos.lat, lng: pos.lng } : {});
    }
  };

  const submitStatus = async (status, extra = {}) => {
    setSubmitting(true);
    setError(null);
    try {
      await axios.post(
        `${API_URL}/engineer/tickets/${id}/resolve`,
        {
          status,
          comment: comment.trim(),
          photos: photos.map((p) => p.dataUrl),
          materials,
          ...extra,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (status === 'pending' || status === 'cancelled' || status === 'resolved') {
        window.dispatchEvent(new CustomEvent('job-pending', { detail: id }));
      }

      setShowSuccess(true);
      setTimeout(() => navigate('/engineer/jobs'), 1500);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmReasonStatus = async () => {
    if (!selectedReason) {
      setError('Please select a reason.');
      return;
    }
    if (selectedStatus === 'resolved') {
      if (requiresProof && photos.length === 0) {
        setError('This resolution needs at least one photo as proof of work.');
        return;
      }
      if (comment.trim().length < 10) {
        setError('Please write a comment of at least 10 characters describing what you did.');
        return;
      }
    }
    const invalidMaterials = materials.filter((m) => !m.name || m.quantity < 1);
    if (invalidMaterials.length > 0 && selectedStatus === 'resolved') {
      setError('Please complete all material entries or remove empty ones.');
      return;
    }

    const allReasons = [...RESOLUTION_REASONS, ...CANCEL_REASONS, ...PENDING_REASONS];
    const reasonObj = allReasons.find((r) => r.code === selectedReason);

    submitStatus(selectedStatus, {
      reason_code: selectedReason,
      reason_label: reasonObj?.label || selectedReason,
    });
  };

  const saveMaterialCorrection = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await axios.patch(
        `${API_URL}/engineer/tickets/${id}/materials`,
        { materials },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOriginalMaterials(materials.map((m) => ({ ...m })));
      setShowSuccess(true);
      setTimeout(() => navigate('/engineer/history'), 1500);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save materials.');
    } finally {
      setSubmitting(false);
    }
  };

  const materialsDirty = useMemo(
    () => JSON.stringify(materials) !== JSON.stringify(originalMaterials),
    [materials, originalMaterials]
  );

  const getSeverityColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DISASTER': return 'bg-red-500/20 text-red-500 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-500 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
    }
  };

  if (loading) return <p className="p-6 text-gray-500">Loading ticket…</p>;

  if (error && !ticket) return (
    <div className="p-6">
      <button onClick={() => navigate('/engineer/jobs')} className="mb-4 flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 dark:hover:text-white">
        <ArrowLeft size={16} /> Back to Jobs
      </button>
      <div className="rounded-xl border border-red-500/50 bg-red-50 p-6 dark:bg-red-900/20">
        <h2 className="mb-2 text-lg font-bold text-red-600 dark:text-red-400">Could not load ticket</h2>
        <p className="text-sm text-red-500">{error}</p>
      </div>
    </div>
  );

  if (showSuccess) return (
    <div className="flex h-96 items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
          <CheckCircle size={40} className="text-green-500" />
        </div>
        <h2 className="mb-2 text-2xl font-bold text-gray-900 dark:text-white">Ticket Updated!</h2>
        <p className="text-gray-500">Redirecting…</p>
      </div>
    </div>
  );

  const isClosed = ticket.status === 'resolved' || ticket.status === 'closed' || ticket.status === 'cancelled';

  return (
    <div className="mx-auto max-w-4xl pb-8">
      <button onClick={() => navigate('/engineer/jobs')} className="mb-4 flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 dark:hover:text-white">
        <ArrowLeft size={16} /> Back to Jobs
      </button>

      {/* Ticket Header */}
      <div className="mb-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800 md:p-6">
        <div className="mb-3 flex flex-wrap gap-2">
          <span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${getSeverityColor(ticket.severity)}`}>
            {ticket.severity}
          </span>
          <span className="flex items-center gap-1 rounded bg-orange-100 px-2 py-0.5 text-[10px] font-bold uppercase text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
            <AlertTriangle size={10} /> SLA: {ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'N/A'}
          </span>
          <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase text-gray-700 dark:bg-gray-700 dark:text-gray-300">
            {ticket.status.replace('_', ' ')}
          </span>
        </div>
        <h1 className="mb-2 text-lg font-bold text-gray-900 dark:text-white md:text-2xl">{ticket.title}</h1>
        <div className="mb-3 flex items-center gap-2 text-xs text-gray-500">
          <MapPin size={12} /> {ticket.region}
        </div>
        <pre className="whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 p-3 font-mono text-xs text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 md:text-sm">
          {ticket.description}
        </pre>
        {ticket.reason_label && (
          <div className="mt-3 rounded-lg bg-blue-50 p-3 text-xs text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
            <span className="font-bold">Recorded reason:</span> {ticket.reason_label}
          </div>
        )}
      </div>

      {/* Status Buttons */}
      {!isClosed && (
        <div className="mb-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800 md:p-6">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white md:text-base">
            <MessageSquare size={16} /> Update Status
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {JOB_STATUSES.map((s) => {
              const active = ticket.status === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  disabled={active || submitting}
                  onClick={() => handleStatusTap(s.value)}
                  className={`flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-bold transition ${
                    active
                      ? 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                      : 'bg-blue-600 text-white hover:bg-blue-500 active:scale-95 disabled:opacity-50'
                  }`}
                >
                  <span>{s.icon}</span> {s.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">{error}</p>}

      {/* Materials */}
      <div className="mb-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800 md:p-6">
        <div className="mb-3 flex items-start justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white md:text-base">
              <Package size={16} /> Materials Used
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {isClosed
                ? 'Edit to correct any mistake in material selection or quantity.'
                : 'Optional. List any parts/materials consumed.'}
            </p>
          </div>
          <button
            type="button"
            onClick={addMaterial}
            className="flex items-center gap-1 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
          >
            <Plus size={14} /> Add
          </button>
        </div>

        {materials.length === 0 ? (
          <p className="py-4 text-center text-sm italic text-gray-500">No materials added yet.</p>
        ) : (
          <div className="space-y-2">
            {materials.map((m, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select
                  value={m.name}
                  onChange={(e) => updateMaterial(idx, 'name', e.target.value)}
                  className="flex-1 rounded-lg border border-gray-300 bg-gray-50 p-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">Select material…</option>
                  {MATERIAL_CATALOG.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                  {m.name && !MATERIAL_CATALOG.includes(m.name) && (
                    <option value={m.name}>{m.name}</option>
                  )}
                </select>
                <input
                  type="number"
                  min="1"
                  value={m.quantity}
                  onChange={(e) => updateMaterial(idx, 'quantity', e.target.value)}
                  className="w-20 rounded-lg border border-gray-300 bg-gray-50 p-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => removeMaterial(idx)}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {isClosed && materialsDirty && (
          <button
            type="button"
            onClick={saveMaterialCorrection}
            disabled={submitting}
            className="mt-4 w-full rounded-lg bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {submitting ? 'Saving…' : 'Save Material Correction'}
          </button>
        )}
      </div>

      {/* History */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800 md:p-6">
        <h2 className="mb-4 text-sm font-bold text-gray-900 dark:text-white md:text-base">History & Comments</h2>
        {history.length === 0 ? (
          <p className="text-xs italic text-gray-500">No comments yet.</p>
        ) : (
          <div className="space-y-3">
            {history.map((h, i) => (
              <div key={i} className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900">
                <p className="text-xs text-gray-700 dark:text-gray-300 md:text-sm">{h.comment}</p>
                <p className="mt-1 text-[10px] text-gray-500">{new Date(h.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reason Picker Panel */}
      {panel && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60 sm:items-center sm:justify-center">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 dark:bg-gray-800 sm:rounded-2xl">
            <h3 className="mb-3 text-lg font-bold text-gray-900 dark:text-white">
              {panel === 'resolution' ? 'Resolution Reason' :
               panel === 'cancel' ? 'Cancellation Reason' : 'Pending / Hold Reason'}
            </h3>

            <div className="relative mb-3">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={reasonQuery}
                onChange={(e) => setReasonQuery(e.target.value)}
                placeholder="Type to filter reasons…"
                className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div className="mb-3 max-h-64 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700">
              {reasonsForPanel.length === 0 ? (
                <p className="p-4 text-center text-sm text-gray-500">No matches.</p>
              ) : reasonsForPanel.map((r) => {
                const sel = selectedReason === r.code;
                return (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => setSelectedReason(r.code)}
                    className={`flex w-full items-center justify-between gap-2 border-b border-gray-100 px-3 py-2.5 text-left text-sm last:border-0 dark:border-gray-700 ${
                      sel
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                        : 'text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    <span>{r.label}</span>
                    {r.requiresProof && (
                      <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                        📷 Proof
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mb-3">
              <label className="mb-1 block text-xs font-bold text-gray-500 dark:text-gray-400">
                {panel === 'resolution' ? 'Work Description (min 10 chars)' : 'Comments (optional)'}
              </label>
              <VoiceTextarea
                value={comment}
                onChange={setComment}
                rows={3}
                minLength={panel === 'resolution' ? 10 : undefined}
                placeholder={
                  panel === 'resolution'
                    ? 'Describe exactly what you did to fix the issue…'
                    : 'Add any notes (optional)…'
                }
              />
            </div>

            {requiresProof && (
              <div className="mb-3">
                <label className="mb-1 block text-xs font-bold text-amber-600">
                  Proof of work (required)
                </label>
                <ProofCapture photos={photos} onChange={setPhotos} max={3} />
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setPanel(null);
                  setSelectedStatus(null);
                  setSelectedReason(null);
                  setReasonQuery('');
                  setPhotos([]);
                  setComment('');
                }}
                className="flex-1 rounded-lg bg-gray-200 py-3 font-bold text-gray-700 dark:bg-gray-700 dark:text-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmReasonStatus}
                disabled={submitting || !selectedReason}
                className="flex-1 rounded-lg bg-blue-600 py-3 font-bold text-white disabled:opacity-50"
              >
                {submitting ? 'Saving…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Clock, AlertTriangle, MapPin, Plus, Trash2, Package,
  CheckCircle, Search, Loader2, ShieldAlert, FileText, MessageSquare, X,
  ChevronDown, Phone, Mail, User, Wifi, Lock, Eye, EyeOff, History, Hash,
  Users, KeyRound, Calendar, Activity,
} from 'lucide-react';
import {
  JOB_STATUSES, RESOLUTION_REASONS, CANCEL_REASONS, PENDING_REASONS,
  filterReasons, resolutionRequiresProof,
} from './config/jobStatusReasons';
import ProofCapture from './components/ProofCapture';
import VoiceTextarea from './components/VoiceTextarea';
import { cacheShiftActive, getCachedShiftActive } from './utils/workday';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const MATERIAL_CATALOG = [
  'Optical Patch Cords', 'Pigtails', 'Optical Fiber Connectors',
  'Optical Fiber Adapters (SC/LC)', 'Drop Cable', 'Indoor Optical Cable',
  'Outdoor Optical Cable', 'ONT', 'Optical Modem', 'SFP Optical Module',
  'Heat Shrink Tubing', 'Insulation Tape', 'Cable Ties',
];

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

const fmt = (v) => {
  if (v === null || v === undefined || v === '') return '—';
  return String(v);
};
const fmtDate = (v) => (v ? new Date(v).toLocaleString() : '—');

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <span className={`text-xs ${muted}`}>{label}</span>
      <span className={`text-right text-sm font-medium ${heading}`}>{fmt(value)}</span>
    </div>
  );
}

function PhoneRow({ label, value }) {
  if (!value) return <Row label={label} value="—" />;
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <span className={`text-xs ${muted}`}>{label}</span>
      <a href={`tel:${String(value).replace(/\s+/g, '')}`}
         className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2 py-1 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300">
        <Phone size={13} /> {value}
      </a>
    </div>
  );
}

function AccordionSection({ id, title, icon: Icon, count, open, onToggle, children, defaultOpen = false }) {
  const isOpen = open === undefined ? defaultOpen : open;
  return (
    <div className={`${card} overflow-hidden`}>
      <button type="button" onClick={() => onToggle(id)}
        className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left ${focusRing}`}>
        <span className={`flex items-center gap-2 text-sm font-bold ${heading}`}>
          {Icon && <Icon size={16} className="text-indigo-500" />}
          {title}
          {typeof count === 'number' && (
            <span className={`ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold ${muted} dark:bg-slate-700`}>
              {count}
            </span>
          )}
        </span>
        <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="border-t border-slate-100 px-4 pb-4 pt-2 dark:border-slate-700/60">
          {children}
        </div>
      )}
    </div>
  );
}

export default function EngineerJobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [history, setHistory] = useState([]);       // comments (existing)
  const [timeline, setTimeline] = useState([]);     // event timeline from /history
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

  const [openSections, setOpenSections] = useState({ basic: true });
  const [showPassword, setShowPassword] = useState(false);

  const token = localStorage.getItem('token');
  const cached = getCachedShiftActive();

  useEffect(() => { if (cached !== null) cacheShiftActive(cached); }, [cached]);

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
      await axios.post(`${API_URL}/engineer/location`,
        { lat, lng, accuracy_m: accuracy, ticket_id: ticketId, is_tracking: true },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch { /* silent */ }
  };

  const loadTicket = async () => {
    try {
      const [detailRes, histRes] = await Promise.all([
        axios.get(`${API_URL}/engineer/tickets/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/engineer/tickets/${id}/history`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: null })),
      ]);
      setTicket(detailRes.data.ticket);
      setHistory(detailRes.data.comments || []);
      setTimeline(histRes.data?.history || []);
      const existingMaterials = detailRes.data.ticket.materials_used || [];
      setMaterials(existingMaterials.map((m) => ({ ...m })));
      setOriginalMaterials(existingMaterials.map((m) => ({ ...m })));
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not load ticket');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (id) loadTicket(); /* eslint-disable-next-line */ }, [id]);

  const toggleSection = (key) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const reasonsForPanel = useMemo(() => {
    let list = [];
    if (panel === 'resolution') list = RESOLUTION_REASONS;
    else if (panel === 'cancel') list = CANCEL_REASONS;
    else if (panel === 'pending') list = PENDING_REASONS;
    return filterReasons(list, reasonQuery);
  }, [panel, reasonQuery]);

  const requiresProof = useMemo(() => {
    if (panel === 'resolution' && selectedReason) return resolutionRequiresProof(selectedReason);
    return false;
  }, [panel, selectedReason]);

  const addMaterial = () => setMaterials((prev) => [...prev, { name: '', quantity: 1 }]);
  const updateMaterial = (index, field, value) => {
    setMaterials((prev) => prev.map((m, i) => i === index
      ? { ...m, [field]: field === 'quantity' ? parseInt(value, 10) || 1 : value } : m));
  };
  const removeMaterial = (index) => setMaterials((prev) => prev.filter((_, i) => i !== index));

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
      let pos = null;
      if (status === 'en_route' || status === 'on_site') {
        pos = await getPosition();
        if (pos) {
          await sendLocationPing(pos.lat, pos.lng, pos.accuracy, id);
          try {
            await axios.post(`${API_URL}/tickets/${id}/transition`,
              { status: status === 'on_site' ? 'on_site' : status, lat: pos.lat, lng: pos.lng },
              { headers: { Authorization: `Bearer ${token}` } }
            );
          } catch { /* silent */ }
        }
      }
      submitStatus(status, pos ? { lat: pos.lat, lng: pos.lng } : {});
    }
  };

  const submitStatus = async (status, extra = {}) => {
    setSubmitting(true);
    setError(null);
    try {
      await axios.post(`${API_URL}/engineer/tickets/${id}/resolve`,
        {
          status, comment: comment.trim(),
          photos: photos.map((p) => p.dataUrl),
          materials, ...extra,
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
    if (!selectedReason) { setError('Please select a reason.'); return; }
    if (selectedStatus === 'resolved') {
      if (requiresProof && photos.length === 0) { setError('This resolution needs at least one photo as proof of work.'); return; }
      if (comment.trim().length < 10) { setError('Please write a comment of at least 10 characters describing what you did.'); return; }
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
      await axios.patch(`${API_URL}/engineer/tickets/${id}/materials`,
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

  if (cached === false) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <Loader2 size={32} className="animate-spin text-slate-400 mb-3" />
        <p className={`text-sm ${muted}`}>Checking your shift…</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-8 w-32 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (error && !ticket) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <button onClick={() => navigate('/engineer/jobs')}
          className={`mb-4 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white ${focusRing}`}>
          <ArrowLeft size={16} /> Back to Jobs
        </button>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 dark:border-rose-500/30 dark:bg-rose-500/10">
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle className="text-rose-500" size={20} />
            <h2 className="text-lg font-bold text-rose-700 dark:text-rose-300">Could not load ticket</h2>
          </div>
          <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>
        </div>
      </div>
    );
  }

  if (showSuccess) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-500/20">
            <CheckCircle size={40} className="text-emerald-500" />
          </div>
          <h2 className={`mb-2 text-2xl font-bold ${heading}`}>Ticket Updated!</h2>
          <p className={muted}>Redirecting…</p>
        </div>
      </div>
    );
  }

  const isClosed = ticket.status === 'resolved' || ticket.status === 'closed' || ticket.status === 'cancelled';

  // Telecel fields (fall back to Ticket fields where not stored)
  const taskNo = ticket.source_alert_id || ticket.id?.slice(0, 8)?.toUpperCase();
  const jobId = ticket.id;
  const serviceNo = ticket.customer_id ? String(ticket.customer_id).slice(0, 8).toUpperCase() : '—';

  return (
    <div className="mx-auto max-w-4xl pb-24 md:pb-8">
      <button onClick={() => navigate('/engineer/jobs')}
        className={`mb-4 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white ${focusRing}`}>
        <ArrowLeft size={16} /> Back to Jobs
      </button>

      {/* Header Card */}
      <div className={`${card} mb-4 p-5 md:p-6`}>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className={`rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${sevClass(ticket.severity)}`}>
            {ticket.severity}
          </span>
          {ticket.status && (
            <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              {ticket.status.replace(/_/g, ' ')}
            </span>
          )}
          {ticket.sla_deadline && (
            <span className="flex items-center gap-1.5 rounded-md bg-orange-50 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-orange-700 ring-1 ring-inset ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-300">
              <Clock size={12} /> SLA: {new Date(ticket.sla_deadline).toLocaleString()}
            </span>
          )}
          {ticket.sla_breached && (
            <span className="flex items-center gap-1.5 rounded-md bg-rose-50 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-rose-700 ring-1 ring-inset ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300">
              <ShieldAlert size={12} /> SLA breached
            </span>
          )}
        </div>

        <h1 className={`mb-3 text-xl font-bold leading-snug md:text-2xl ${heading}`}>{ticket.title}</h1>

        {ticket.region && (
          <div className={`mb-4 flex items-center gap-2 text-sm ${muted}`}>
            <MapPin size={14} /> {ticket.region}
          </div>
        )}

        {ticket.description && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
            <p className={`text-xs font-medium uppercase tracking-wide mb-2 ${muted}`}>Description</p>
            <p className={`whitespace-pre-wrap text-sm leading-relaxed ${heading}`}>{ticket.description}</p>
          </div>
        )}

        {ticket.reason_label && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700 ring-1 ring-inset ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-300">
            <FileText size={16} className="mt-0.5 shrink-0" />
            <div><span className="font-semibold">Recorded reason:</span> {ticket.reason_label}</div>
          </div>
        )}
      </div>

      {/* Status Update Buttons */}
      {!isClosed && (
        <div className={`${card} mb-4 p-5 md:p-6`}>
          <h2 className={`mb-4 flex items-center gap-2 text-sm font-bold ${heading} md:text-base`}>
            <MessageSquare size={16} className="text-indigo-500" /> Update Status
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {JOB_STATUSES.map((s) => {
              const active = ticket.status === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  disabled={active || submitting}
                  onClick={() => handleStatusTap(s.value)}
                  className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition active:scale-[0.98] ${focusRing} ${
                    active
                      ? 'cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500'
                      : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50'
                  }`}
                >
                  <span>{s.icon}</span> {s.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ─── ACCORDION: Job Details ─── */}
      <div className="mb-4 space-y-2.5">
        {/* Basic */}
        <AccordionSection id="basic" title="Basic Information" icon={FileText}
          open={openSections.basic} onToggle={toggleSection}>
          <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
            <Row label="Task No" value={taskNo} />
            <Row label="Job ID" value={jobId} />
            <Row label="Service No" value={serviceNo} />
            <Row label="Task Title" value={ticket.title} />
            <Row label="Product Line" value={ticket.product_line} />
            <Row label="Priority / Severity" value={ticket.severity} />
            <Row label="Status" value={(ticket.status || '').replace(/_/g, ' ')} />
            <Row label="Source" value={ticket.source} />
            <Row label="Region" value={ticket.region} />
            <Row label="Escalated" value={ticket.is_escalated ? 'Yes' : 'No'} />
          </div>
        </AccordionSection>

        {/* Customer */}
        <AccordionSection id="customer" title="Customer" icon={User}
          open={openSections.customer} onToggle={toggleSection}>
          <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
            <Row label="Customer / Account Name" value={ticket.customer_name} />
            <PhoneRow label="Contact Number" value={ticket.customer_phone} />
            <PhoneRow label="Alternate Contact" value={ticket.customer_alt_phone} />
            <Row label="Customer No" value={ticket.customer_id ? String(ticket.customer_id).slice(0, 8).toUpperCase() : null} />
            <Row label="Email" value={ticket.customer_email} />
            <Row label="Tier / Segment" value={ticket.customer_tier} />
          </div>
        </AccordionSection>

        {/* Technical */}
        <AccordionSection id="technical" title="Technical Details" icon={Wifi}
          open={openSections.technical} onToggle={toggleSection}>
          <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
            <Row label="Exchange" value={ticket.exchange} />
            <Row label="Area" value={ticket.area} />
            <Row label="DP" value={ticket.dp} />
            <Row label="Splitter" value={ticket.splitter} />
            <Row label="Workarea Code" value={ticket.workarea_code} />
            <Row label="Workarea Description" value={ticket.workarea_description} />
            <Row label="Service Point ID" value={ticket.service_point_id} />
            <Row label="OLT / ONT" value={ticket.olt} />
          </div>
          {!ticket.exchange && !ticket.dp && (
            <p className={`mt-2 text-xs italic ${muted}`}>
              Technical fields not populated for this ticket yet. They will appear once linked to SDFA / Telecel data.
            </p>
          )}
        </AccordionSection>

        {/* Team */}
        <AccordionSection id="team" title="Team & Assignment" icon={Users}
          open={openSections.team} onToggle={toggleSection}>
          <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
            <Row label="Assigned Team" value={ticket.assigned_team_name} />
            <Row label="Team ID" value={ticket.assigned_team_id} />
            <Row label="Assigned By" value={ticket.assigned_by} />
            <Row label="Created By" value={ticket.created_by} />
            <Row label="Created At" value={fmtDate(ticket.created_at)} />
            <Row label="UNIK Notes" value={ticket.unik_notes} />
          </div>
        </AccordionSection>

        {/* SLA & Metadata */}
        <AccordionSection id="sla" title="SLA & Metadata" icon={Calendar}
          open={openSections.sla} onToggle={toggleSection}>
          <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
            <Row label="SLA Deadline" value={fmtDate(ticket.sla_deadline)} />
            <Row label="SLA Breached" value={ticket.sla_breached ? 'Yes' : 'No'} />
            <Row label="Acknowledged At" value={fmtDate(ticket.acknowledged_at)} />
            <Row label="En Route At" value={fmtDate(ticket.en_route_at)} />
            <Row label="On Site At" value={fmtDate(ticket.on_job_at)} />
            <Row label="Resolved At" value={fmtDate(ticket.resolved_at)} />
            <Row label="Reason" value={ticket.reason_label || ticket.reason_code} />
            <Row label="Hazard" value={ticket.hazard} />
            <Row label="Medium" value={ticket.medium} />
            <Row label="Task Type" value={ticket.task_type} />
            <Row label="Order Type Code" value={ticket.order_type_code} />
          </div>
        </AccordionSection>

        {/* Credentials */}
        <AccordionSection id="credentials" title="Credentials" icon={KeyRound}
          open={openSections.credentials} onToggle={toggleSection}>
          <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
            <Row label="Username" value={ticket.username} />
            <div className="flex items-start justify-between gap-3 py-1.5">
              <span className={`text-xs ${muted}`}>Password</span>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-mono font-medium ${heading}`}>
                  {ticket.password ? (showPassword ? ticket.password : '•'.repeat(ticket.password.length)) : '—'}
                </span>
                {ticket.password && (
                  <button type="button" onClick={() => setShowPassword((v) => !v)}
                    className={`rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 ${focusRing}`}>
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                )}
              </div>
            </div>
          </div>
          {!ticket.username && !ticket.password && (
            <p className={`mt-2 text-xs italic ${muted}`}>
              No credentials stored. For SDFA services, username/password are shown when the subscriber record is linked.
            </p>
          )}
        </AccordionSection>
      </div>

      {/* Materials */}
      <div className={`${card} mb-4 p-5 md:p-6`}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className={`flex items-center gap-2 text-sm font-bold ${heading} md:text-base`}>
              <Package size={16} className="text-indigo-500" /> Materials Used
            </h2>
            <p className={`mt-1 text-xs ${muted}`}>
              {isClosed ? 'Edit to correct any mistake in material selection or quantity.' : 'Optional. List any parts/materials consumed.'}
            </p>
          </div>
          <button type="button" onClick={addMaterial}
            className={`inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 ${focusRing}`}>
            <Plus size={14} /> Add
          </button>
        </div>

        {materials.length === 0 ? (
          <p className={`py-6 text-center text-sm italic ${muted}`}>No materials added yet.</p>
        ) : (
          <div className="space-y-2">
            {materials.map((m, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select value={m.name} onChange={(e) => updateMaterial(idx, 'name', e.target.value)}
                  className={`flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white ${focusRing}`}>
                  <option value="">Select material…</option>
                  {MATERIAL_CATALOG.map((name) => <option key={name} value={name}>{name}</option>)}
                  {m.name && !MATERIAL_CATALOG.includes(m.name) && <option value={m.name}>{m.name}</option>}
                </select>
                <input type="number" min="1" value={m.quantity}
                  onChange={(e) => updateMaterial(idx, 'quantity', e.target.value)}
                  className={`w-20 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white ${focusRing}`} />
                <button type="button" onClick={() => removeMaterial(idx)}
                  className={`rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 ${focusRing}`}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {isClosed && materialsDirty && (
          <button type="button" onClick={saveMaterialCorrection} disabled={submitting}
            className={`mt-4 w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50 ${focusRing}`}>
            {submitting ? 'Saving…' : 'Save Material Correction'}
          </button>
        )}
      </div>

      {/* ─── JOB HISTORY TIMELINE ─── */}
      <div className={`${card} mb-4 p-5 md:p-6`}>
        <h2 className={`mb-4 flex items-center gap-2 text-sm font-bold ${heading} md:text-base`}>
          <History size={16} className="text-indigo-500" /> Job History Timeline
          {timeline.length > 0 && (
            <span className="ml-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              {timeline.length}
            </span>
          )}
        </h2>

        {timeline.length === 0 ? (
          <p className={`text-sm italic ${muted}`}>No history events yet.</p>
        ) : (
          <ol className="relative space-y-3 border-l-2 border-slate-200 pl-5 dark:border-slate-700">
            {timeline.map((item) => {
              const isComment = item.kind === 'comment';
              return (
                <li key={item.id} className="relative">
                  <span className={`absolute -left-[27px] top-1 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-800 ${
                    isComment ? 'bg-sky-500' : 'bg-indigo-500'
                  }`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  </span>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {(item.status || 'UPDATE').replace(/_/g, ' ')}
                      </span>
                      <span className={`ml-auto flex items-center gap-1 text-[11px] ${muted}`}>
                        <Clock size={11} /> {fmtDate(item.changed_at)}
                      </span>
                    </div>
                    {item.notes && (
                      <p className={`mb-1.5 whitespace-pre-wrap text-sm leading-relaxed ${heading}`}>{item.notes}</p>
                    )}
                    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] ${muted}`}>
                      {item.changed_by && (
                        <span className="inline-flex items-center gap-1">
                          <User size={11} /> {item.changed_by}
                        </span>
                      )}
                      {item.team_name && (
                        <span className="inline-flex items-center gap-1">
                          <Users size={11} /> {item.team_name}
                        </span>
                      )}
                      {item.reason_label && (
                        <span className="inline-flex items-center gap-1">
                          <Activity size={11} /> {item.reason_label}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* Comments */}
      <div className={`${card} p-5 md:p-6`}>
        <h2 className={`mb-4 flex items-center gap-2 text-sm font-bold ${heading} md:text-base`}>
          <MessageSquare size={16} className="text-indigo-500" /> Comments
        </h2>
        {history.length === 0 ? (
          <p className={`text-sm italic ${muted}`}>No comments yet.</p>
        ) : (
          <div className="space-y-3">
            {history.map((h, i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
                <p className={`text-sm leading-relaxed ${heading}`}>{h.comment}</p>
                <p className={`mt-1.5 text-xs ${muted}`}>{new Date(h.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reason Picker Panel */}
      {panel && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm sm:items-center sm:justify-center">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl dark:bg-slate-800 sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className={`text-lg font-bold ${heading}`}>
                {panel === 'resolution' ? 'Resolution Reason' : panel === 'cancel' ? 'Cancellation Reason' : 'Pending / Hold Reason'}
              </h3>
              <button onClick={() => setPanel(null)} className={`rounded-lg p-1.5 ${muted} hover:bg-slate-100 dark:hover:bg-slate-700`}>
                <X size={18} />
              </button>
            </div>

            <div className="relative mb-3">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" value={reasonQuery} onChange={(e) => setReasonQuery(e.target.value)}
                placeholder="Type to filter reasons…"
                className={`w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white ${focusRing}`} />
            </div>

            <div className="mb-4 max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700">
              {reasonsForPanel.length === 0 ? (
                <p className={`p-4 text-center text-sm ${muted}`}>No matches.</p>
              ) : reasonsForPanel.map((r) => {
                const sel = selectedReason === r.code;
                return (
                  <button key={r.code} type="button" onClick={() => setSelectedReason(r.code)}
                    className={`flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3 py-2.5 text-left text-sm last:border-0 dark:border-slate-700 ${
                      sel
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}>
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
              <label className={`mb-1 block text-xs font-bold ${muted}`}>
                {panel === 'resolution' ? 'Work Description (min 10 chars)' : 'Comments (optional)'}
              </label>
              <VoiceTextarea value={comment} onChange={setComment} rows={3}
                minLength={panel === 'resolution' ? 10 : undefined}
                placeholder={panel === 'resolution' ? 'Describe exactly what you did to fix the issue…' : 'Add any notes (optional)…'}
              />
            </div>

            {requiresProof && (
              <div className="mb-3">
                <label className="mb-1 block text-xs font-bold text-amber-600">Proof of work (required)</label>
                <ProofCapture photos={photos} onChange={setPhotos} max={3} />
              </div>
            )}

            <div className="flex gap-2">
              <button type="button"
                onClick={() => { setPanel(null); setSelectedStatus(null); setSelectedReason(null); setReasonQuery(''); setPhotos([]); setComment(''); }}
                className={`flex-1 rounded-xl bg-slate-200 py-3 font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200 ${focusRing}`}>
                Cancel
              </button>
              <button type="button" onClick={confirmReasonStatus} disabled={submitting || !selectedReason}
                className={`flex-1 rounded-xl bg-indigo-600 py-3 font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 ${focusRing}`}>
                {submitting ? 'Saving…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
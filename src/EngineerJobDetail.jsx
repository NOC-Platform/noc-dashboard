import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Clock, AlertTriangle, MessageSquare, MapPin,
  Camera, X, Plus, Trash2, Package, CheckCircle
} from 'lucide-react';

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
  const fileInputRef = useRef(null);

  const [ticket, setTicket] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Form state
  const [status, setStatus] = useState('in_progress');
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState([]); // Array of base64 data URLs
  const [materials, setMaterials] = useState([]); // Array of { name, quantity }

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/tickets/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTicket(res.data.ticket);
        setHistory(res.data.comments || []);
      } catch (err) {
        console.error("Error fetching ticket:", err);
        setError(err.response?.data?.detail || "Could not load ticket");
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchData();
  }, [id]);

  // ─── PHOTO HANDLING ───
  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files);
    const remaining = 3 - photos.length;
    const toProcess = files.slice(0, remaining);

    if (files.length > remaining) {
      alert(`You can only add ${remaining} more photo${remaining === 1 ? '' : 's'}. Only the first ${remaining} will be added.`);
    }

    toProcess.forEach(file => {
      if (file.size > 500 * 1024) {
        alert(`"${file.name}" is larger than 500KB and will be skipped.`);
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotos(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });

    e.target.value = ''; // Reset input so same file can be selected again if needed
  };

  const removePhoto = (index) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  // ─── MATERIALS HANDLING ───
  const addMaterial = () => {
    setMaterials(prev => [...prev, { name: '', quantity: 1 }]);
  };

  const updateMaterial = (index, field, value) => {
    setMaterials(prev => prev.map((m, i) =>
      i === index ? { ...m, [field]: field === 'quantity' ? parseInt(value) || 1 : value } : m
    ));
  };

  const removeMaterial = (index) => {
    setMaterials(prev => prev.filter((_, i) => i !== index));
  };

  // ─── SUBMIT ───
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (photos.length === 0) {
      alert('You must upload at least 1 photo of the completed work.');
      return;
    }
    if (comment.trim().length < 10) {
      alert('Please write a comment of at least 10 characters describing what you did.');
      return;
    }
    const invalidMaterials = materials.filter(m => !m.name || m.quantity < 1);
    if (invalidMaterials.length > 0) {
      alert('Please complete all material entries or remove empty ones.');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(
        `${API_URL}/engineer/tickets/${id}/resolve`,
        {
          status,
          comment,
          photos,
          materials,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setShowSuccess(true);
      setTimeout(() => {
        navigate('/engineer/jobs');
      }, 1500);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DISASTER': return 'bg-red-500/20 text-red-500 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-500 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
    }
  };

  if (loading) return <p className="text-gray-500 p-6">Loading ticket...</p>;

  if (error) return (
    <div className="p-6">
      <button onClick={() => navigate('/engineer/jobs')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 dark:hover:text-white mb-4 font-medium text-sm">
        <ArrowLeft size={16} /> Back to Jobs
      </button>
      <div className="p-6 rounded-xl border border-red-500/50 bg-red-50 dark:bg-red-900/20">
        <h2 className="text-lg font-bold text-red-600 dark:text-red-400 mb-2">Could not load ticket</h2>
        <p className="text-sm text-red-500 mb-4">{error}</p>
      </div>
    </div>
  );

  // Success overlay
  if (showSuccess) return (
    <div className="flex items-center justify-center h-96">
      <div className="text-center">
        <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={40} className="text-green-500" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Ticket Updated!</h2>
        <p className="text-gray-500">Redirecting...</p>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto pb-8">
      <button onClick={() => navigate('/engineer/jobs')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 dark:hover:text-white mb-4 font-medium text-sm">
        <ArrowLeft size={16} /> Back to Jobs
      </button>

      {/* ═══ TICKET HEADER ═══ */}
      <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 mb-4">
        <div className="flex flex-wrap gap-2 mb-3">
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${getSeverityColor(ticket.severity)}`}>
            {ticket.severity}
          </span>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 flex items-center gap-1">
            <AlertTriangle size={10} /> SLA: {ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'N/A'}
          </span>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
            {ticket.status.replace('_', ' ')}
          </span>
        </div>
        <h1 className="text-lg md:text-2xl font-bold text-gray-900 dark:text-white mb-2">{ticket.title}</h1>
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
          <MapPin size={12} /> {ticket.region}
        </div>
        <pre className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 text-xs md:text-sm font-mono text-gray-700 dark:text-gray-300 whitespace-pre-wrap border border-gray-200 dark:border-gray-700">
          {ticket.description}
        </pre>
      </div>

      {/* ═══ UPDATE FORM ═══ */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* STATUS */}
        <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="font-bold text-sm md:text-base mb-3 flex items-center gap-2 text-gray-900 dark:text-white">
            <MessageSquare size={16} /> Update Status
          </h2>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
          >
            <option value="in_progress">In Progress</option>
            <option value="pending">Pending (Waiting for parts/vendor)</option>
            <option value="resolved">Resolved (Work complete)</option>
          </select>
        </div>

        {/* COMMENT */}
        <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="font-bold text-sm md:text-base mb-3 flex items-center gap-2 text-gray-900 dark:text-white">
            <MessageSquare size={16} /> Work Description
          </h2>
          <label className="block text-xs font-bold text-red-500 uppercase mb-1">Comment (Required, min 10 chars)</label>
          <textarea
            required
            minLength={10}
            rows="4"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Describe exactly what you did to fix the issue..."
            className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
          />
          <p className="text-xs text-gray-500 mt-1">{comment.length} characters</p>
        </div>

        {/* PHOTOS */}
        <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h2 className="font-bold text-sm md:text-base flex items-center gap-2 text-gray-900 dark:text-white">
                <Camera size={16} /> Work Photos <span className="text-red-500">*</span>
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Upload 1-3 photos of the completed work. Max 500KB each.
              </p>
            </div>
            <span className={`px-2 py-1 rounded text-xs font-bold ${
              photos.length >= 1 && photos.length <= 3
                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
            }`}>
              {photos.length}/3
            </span>
          </div>

          {/* Photo grid */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {photos.map((photo, idx) => (
              <div key={idx} className="relative group aspect-square">
                <img
                  src={photo}
                  alt={`Work photo ${idx + 1}`}
                  className="w-full h-full rounded-lg object-cover border-2 border-gray-200 dark:border-gray-600"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(idx)}
                  className="absolute top-1 right-1 w-6 h-6 bg-red-600 hover:bg-red-500 text-white rounded-full flex items-center justify-center shadow-md opacity-90 hover:opacity-100"
                >
                  <X size={14} />
                </button>
              </div>
            ))}

            {photos.length < 3 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 flex flex-col items-center justify-center gap-1 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/10 transition"
              >
                <Plus size={24} className="text-gray-400" />
                <span className="text-xs text-gray-500">Add Photo</span>
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotoUpload}
            className="hidden"
          />
        </div>

        {/* MATERIALS */}
        <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex justify-between items-center mb-3">
            <div>
              <h2 className="font-bold text-sm md:text-base flex items-center gap-2 text-gray-900 dark:text-white">
                <Package size={16} /> Materials Used
              </h2>
              <p className="text-xs text-gray-500 mt-1">Optional. List any parts/materials consumed.</p>
            </div>
            <button
              type="button"
              onClick={addMaterial}
              className="flex items-center gap-1 bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded text-xs font-medium"
            >
              <Plus size={14} /> Add
            </button>
          </div>

          {materials.length === 0 ? (
            <p className="text-sm text-gray-500 italic text-center py-4">No materials added yet.</p>
          ) : (
            <div className="space-y-2">
              {materials.map((m, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <select
                    value={m.name}
                    onChange={(e) => updateMaterial(idx, 'name', e.target.value)}
                    className="flex-1 p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                  >
                    <option value="">Select material...</option>
                    {MATERIAL_CATALOG.map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={m.quantity}
                    onChange={(e) => updateMaterial(idx, 'quantity', e.target.value)}
                    className="w-20 p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => removeMaterial(idx)}
                    className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SUBMIT */}
        <button
          type="submit"
          disabled={submitting || photos.length < 1}
          className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-gray-300 disabled:dark:bg-gray-700 disabled:cursor-not-allowed text-white py-3 rounded-lg font-bold text-sm transition"
        >
          {submitting ? 'Submitting...' : `Submit Update${photos.length === 0 ? ' (Photo Required)' : ''}`}
        </button>
      </form>

      {/* HISTORY */}
      <div className="mt-6 p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
        <h2 className="font-bold text-sm md:text-base mb-4 text-gray-900 dark:text-white">History & Comments</h2>
        {history.length === 0 ? (
          <p className="text-xs text-gray-500 italic">No comments yet.</p>
        ) : (
          <div className="space-y-3">
            {history.map((h, i) => (
              <div key={i} className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700">
                <p className="text-xs md:text-sm text-gray-700 dark:text-gray-300">{h.comment}</p>
                <p className="text-[10px] text-gray-500 mt-1">{new Date(h.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from './Layout';
import { ArrowLeft, Clock, AlertTriangle, MessageSquare, MapPin } from 'lucide-react';

export default function EngineerJobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [history, setHistory] = useState([]);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState('in_progress');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log("Fetching ticket ID:", id);
        const res = await axios.get(`${API_URL}/engineer/tickets/${id}`, { 
          headers: { Authorization: `Bearer ${token}` } 
        });
        console.log("Ticket response:", res.data);
        setTicket(res.data.ticket);
        setHistory(res.data.comments || []);
      } catch (err) {
        console.error("Error fetching ticket:", err.response?.data || err.message);
        setError(err.response?.data?.detail || "Could not load ticket");
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchData();
  }, [id]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!comment.trim()) { alert("Please add a comment"); return; }
    setSubmitting(true);
    try {
      await axios.put(`${API_URL}/engineer/tickets/${id}/status`, 
        { status, comment }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate('/engineer/jobs');
    } catch (err) {
      alert("Failed to update ticket");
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

  if (loading) return <Layout role="engineer"><p className="text-gray-500 p-6">Loading ticket...</p></Layout>;

  if (error) return (
    <Layout role="engineer">
      <div className="p-6">
        <button onClick={() => navigate('/engineer/jobs')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 dark:hover:text-white mb-4 font-medium text-sm">
          <ArrowLeft size={16} /> Back to Jobs
        </button>
        <div className="p-6 rounded-xl border border-red-500/50 bg-red-50 dark:bg-red-900/20">
          <h2 className="text-lg font-bold text-red-600 dark:text-red-400 mb-2">Could not load ticket</h2>
          <p className="text-sm text-red-500 mb-4">{error}</p>
          <p className="text-xs text-gray-500 mb-4">
            Ticket ID: <code className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">{id}</code>
          </p>
          <p className="text-xs text-gray-500">
            This might happen if the ticket is not assigned to you, or the ID is invalid.
          </p>
        </div>
      </div>
    </Layout>
  );

  return (
    <Layout role="engineer">
      <button onClick={() => navigate('/engineer/jobs')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 dark:hover:text-white mb-4 font-medium text-sm">
        <ArrowLeft size={16} /> Back to Jobs
      </button>

      <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 mb-4">
        <div className="flex flex-wrap gap-2 mb-3">
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${getSeverityColor(ticket.severity)}`}>
            {ticket.severity}
          </span>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 flex items-center gap-1">
            <AlertTriangle size={10} /> SLA: {ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'N/A'}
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

      <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 mb-4">
        <h2 className="font-bold text-sm md:text-base mb-3 flex items-center gap-2 text-gray-900 dark:text-white">
          <MessageSquare size={16} /> Update Ticket
        </h2>
        <form onSubmit={handleUpdate} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">New Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm">
              <option value="in_progress">In Progress</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-red-500 uppercase mb-1">Comment (Required)</label>
            <textarea
              required
              rows="3"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Describe what you did..."
              className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
            />
          </div>
          <button type="submit" disabled={submitting} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white py-2.5 rounded-lg font-bold text-sm">
            {submitting ? 'Submitting...' : 'Submit Update'}
          </button>
        </form>
      </div>

      <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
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
    </Layout>
  );
}
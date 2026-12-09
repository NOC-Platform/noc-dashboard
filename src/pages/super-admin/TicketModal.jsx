import { useState, useEffect, useRef } from 'react';
import { X, Send, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import axios from 'axios';

export default function TicketModal({ ticket, isOpen, onClose, onRefresh, isTenant = false }) {
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const overlayRef = useRef(null);
  
  // 1. Auto-refresh logic (2 seconds, no blinking)
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      onRefresh(true); // Pass true to indicate a silent refresh
    }, 2000);
    return () => clearInterval(interval);
  }, [isOpen, onRefresh]);

  // 2. Collapse when clicking outside
  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) {
      onClose();
    }
  };

  if (!isOpen || !ticket) return null;

  const isResolved = ticket.status === 'resolved' || ticket.status === 'closed';
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem(isTenant ? 'token' : 'super_admin_token');
  const headers = { Authorization: `Bearer ${token}` };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!comment.trim() || isResolved) return;
    setLoading(true);
    
    const endpoint = isTenant 
      ? `${API_URL}/tenants/support/tickets/${ticket.id}/comments` 
      : `${API_URL}/super-admin/support/tickets/${ticket.id}/comments`;

    try {
      await axios.post(endpoint, { message: comment }, { headers });
      setComment('');
      onRefresh(true);
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to add comment");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await axios.put(`${API_URL}/super-admin/support/tickets/${ticket.id}/status`, { status: newStatus }, { headers });
      onRefresh(true);
    } catch (err) {
      alert("Failed to update status");
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm transition-opacity"
      ref={overlayRef}
      onClick={handleOverlayClick}
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col animate-slide-in">
        
        {/* Header */}
        <div className="p-6 border-b dark:border-slate-800 flex justify-between items-start">
          <div>
            <h2 className="text-xl font-bold dark:text-white">{ticket.subject}</h2>
            {/* 3. Improved visibility for metadata */}
            <p className={`text-sm mt-1 font-medium ${isTenant ? 'text-slate-600 dark:text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
              <span className="font-bold text-slate-900 dark:text-white">{ticket.tenant_name}</span> • {new Date(ticket.created_at).toLocaleString()}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full">
            <X size={20} className="dark:text-white" />
          </button>
        </div>

        {/* 4. Distinguish Active Status Button */}
        {!isTenant && (
          <div className="px-6 py-3 bg-slate-50 dark:bg-slate-950 border-b dark:border-slate-800 flex gap-2">
            <button 
              onClick={() => handleStatusChange('pending')} 
              className={`flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                ticket.status === 'pending' ? 'bg-amber-500 text-white shadow-md scale-105' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
              }`}
            >
              <Clock size={14} /> Pend
            </button>
            <button 
              onClick={() => handleStatusChange('resolved')} 
              className={`flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                ticket.status === 'resolved' ? 'bg-emerald-500 text-white shadow-md scale-105' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
              }`}
            >
              <CheckCircle size={14} /> Resolve
            </button>
            <button 
              onClick={() => handleStatusChange('open')} 
              className={`flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                ticket.status === 'open' ? 'bg-blue-500 text-white shadow-md scale-105' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
              }`}
            >
              <AlertCircle size={14} /> Re-open
            </button>
          </div>
        )}

        {/* Comments Trail */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {ticket.comments.map((c) => (
            <div key={c.id} className={`flex flex-col ${c.author_role === 'super_admin' ? 'items-end' : 'items-start'}`}>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {c.author_name} ({c.author_role}) • {new Date(c.created_at).toLocaleTimeString()}
              </span>
              <div className={`p-4 rounded-xl max-w-[85%] text-base leading-relaxed shadow-sm ${
                c.author_role === 'super_admin' 
                  ? 'bg-indigo-600 text-white rounded-tr-none' 
                  : 'bg-slate-100 dark:bg-slate-800 dark:text-slate-200 rounded-tl-none'
              }`}>
                {c.message}
              </div>
            </div>
          ))}
        </div>

        {/* Reply Box */}
        <div className="p-4 border-t dark:border-slate-800 bg-white dark:bg-slate-900">
          {isResolved ? (
            <div className="text-center p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500 dark:text-slate-400 text-sm font-medium">
              This ticket has been {ticket.status}. You cannot reply.
            </div>
          ) : (
            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Type your reply..."
                className="flex-1 bg-slate-50 dark:bg-slate-950 border dark:border-slate-800 rounded-xl px-4 py-3 text-base dark:text-white focus:outline-none focus:border-indigo-500"
              />
              <button 
                type="submit" 
                disabled={loading}
                className="bg-indigo-600 hover:bg-indigo-500 text-white p-3 rounded-xl disabled:opacity-50"
              >
                <Send size={20} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
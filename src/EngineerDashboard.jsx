import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Clock, MessageSquare, CheckCircle, ArrowLeft } from 'lucide-react';

export default function EngineerDashboard() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState('in_progress');
  const [loading, setLoading] = useState(true);
  
  const navigate = useNavigate();
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const fetchMyTickets = async () => {
    try {
      const res = await axios.get(`${API_URL}/engineer/tickets/`, { headers: { Authorization: `Bearer ${token}` } });
      setTickets(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMyTickets(); }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      alert("You must provide a comment explaining your action.");
      return;
    }
    try {
      await axios.put(`${API_URL}/engineer/tickets/${selectedTicket.id}/status`, 
        { status, comment }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSelectedTicket(null);
      setComment('');
      fetchMyTickets(); // Refresh list
    } catch (err) {
      alert("Failed to update ticket.");
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <header className="mb-8 border-b border-gray-800 pb-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">My Assigned Jobs</h1>
            <p className="text-gray-400 text-sm mt-1">Update statuses and document your work.</p>
          </div>
          <button onClick={() => { localStorage.removeItem('token'); navigate('/'); }} className="bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg text-sm">Logout</button>
        </header>

        {loading ? (
          <p className="text-gray-400">Loading your jobs...</p>
        ) : tickets.length === 0 ? (
          <div className="text-center text-gray-500 py-12 bg-gray-800 rounded-lg border border-gray-700">
            <CheckCircle size={48} className="mx-auto mb-4 text-green-500/50" />
            <h2 className="text-xl font-bold text-white mb-2">All Clear!</h2>
            <p>You have no pending tickets assigned to you.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tickets.map(ticket => (
              <div key={ticket.id} className="bg-gray-800 p-5 rounded-lg border border-gray-700 shadow-lg">
                <div className="flex justify-between items-start mb-3">
                  <span className="px-2 py-1 rounded text-xs font-bold bg-blue-900 text-blue-200 uppercase">{ticket.status.replace('_', ' ')}</span>
                  <span className="text-xs text-gray-400 flex items-center gap-1"><Clock size={12}/> {new Date(ticket.sla_deadline).toLocaleString()}</span>
                </div>
                <h3 className="font-bold text-lg text-white mb-1">{ticket.title}</h3>
                <p className="text-gray-400 text-sm mb-4">{ticket.description}</p>
                
                <button 
                  onClick={() => setSelectedTicket(ticket)}
                  className="w-full bg-blue-600 hover:bg-blue-500 py-2 rounded font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <MessageSquare size={16} /> Update Status & Comment
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Update Modal */}
        {selectedTicket && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
            <div className="bg-gray-800 rounded-lg p-6 max-w-lg w-full border border-gray-600 shadow-2xl">
              <h2 className="text-xl font-bold mb-2">{selectedTicket.title}</h2>
              <p className="text-gray-400 text-sm mb-6">Update the status and document exactly what you did to resolve this.</p>
              
              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1 uppercase">New Status</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full bg-gray-900 border border-gray-600 rounded p-3 text-white">
                    <option value="in_progress">In Progress (Working on it)</option>
                    <option value="pending">Pending (Waiting for parts/vendor)</option>
                    <option value="resolved">Resolved (Issue fixed)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-red-400 mb-1 uppercase font-bold">Mandatory Comment</label>
                  <textarea required rows="3" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="e.g. Spliced the fiber at Node 4, link is back up." className="w-full bg-gray-900 border border-gray-600 rounded p-3 text-white focus:border-blue-500 outline-none"></textarea>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setSelectedTicket(null)} className="px-4 py-2 text-gray-400 hover:text-white">Cancel</button>
                  <button type="submit" className="bg-blue-600 hover:bg-blue-500 px-6 py-2 rounded font-bold">Save Update</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import axios from 'axios';
import { Clock, MessageSquare, ArrowLeft, AlertTriangle, CheckCircle } from 'lucide-react';
import Layout from './Layout';

export default function EngineerDashboard() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketHistory, setTicketHistory] = useState([]);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState('in_progress');
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list');
  
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const fetchMyTickets = async () => {
    try {
      const res = await axios.get(`${API_URL}/engineer/tickets/`, { headers: { Authorization: `Bearer ${token}` } });
      setTickets(res.data);
    } catch (err) { console.error(err); } 
    finally { setLoading(false); }
  };

  useEffect(() => { fetchMyTickets(); }, []);

  const openTicketDetail = async (ticket) => {
    setSelectedTicket(ticket);
    setView('detail');
    try {
      const res = await axios.get(`${API_URL}/engineer/tickets/${ticket.id}`, { headers: { Authorization: `Bearer ${token}` } });
      setTicketHistory(res.data.comments || []);
    } catch (err) { console.error(err); }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!comment.trim()) { alert("You must provide a comment."); return; }
    try {
      await axios.put(`${API_URL}/engineer/tickets/${selectedTicket.id}/status`, 
        { status, comment }, { headers: { Authorization: `Bearer ${token}` } }
      );
      setView('list'); setSelectedTicket(null); setComment('');
      fetchMyTickets();
    } catch (err) { alert("Failed to update ticket."); }
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DISASTER': return 'bg-red-500/20 text-red-500 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-500 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
    }
  };

  return (
    <Layout role="engineer">
      {view === 'list' ? (
        <div className="max-w-4xl mx-auto">
          <header className="mb-8">
            <h1 className="text-3xl font-bold">My Assigned Jobs</h1>
            <p className="text-gray-500 mt-1">Tap a job to view history and update status.</p>
          </header>

          {loading ? <p>Loading...</p> : tickets.length === 0 ? (
            <div className={`text-center py-16 rounded-xl border ${document.documentElement.classList.contains('dark') ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <CheckCircle size={48} className="mx-auto mb-4 text-green-500" />
              <h2 className="text-xl font-bold mb-2">All Clear!</h2>
              <p className="text-gray-500">You have no pending tickets.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {tickets.map(ticket => (
                <div 
                  key={ticket.id} 
                  className={`p-5 rounded-xl border shadow-sm hover:shadow-md transition-shadow cursor-pointer ${document.documentElement.classList.contains('dark') ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                  onClick={() => openTicketDetail(ticket)}
                >
                  <div className="flex justify-between items-start mb-3">
                    <span className={`px-2 py-1 rounded text-xs font-bold border uppercase ${getSeverityColor(ticket.severity)}`}>
                      {ticket.severity}
                    </span>
                    <span className="text-xs font-bold bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded uppercase">
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg mb-1">{ticket.title}</h3>
                  <p className="text-gray-500 text-sm mb-4 line-clamp-2">{ticket.description}</p>
                  
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Clock size={14} />
                      <span>SLA: {new Date(ticket.sla_deadline).toLocaleString()}</span>
                    </div>
                    <span className="text-blue-600 dark:text-blue-400 text-sm font-semibold">View Details &rarr;</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-5xl mx-auto">
          <button onClick={() => setView('list')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 dark:hover:text-white mb-6 font-medium">
            <ArrowLeft size={16} /> Back to Jobs
          </button>

          <div className={`rounded-xl border p-6 mb-6 shadow-sm ${document.documentElement.classList.contains('dark') ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="flex flex-col md:flex-row justify-between items-start mb-4 gap-4">
              <div>
                <h2 className="text-2xl font-bold mb-2">{selectedTicket.title}</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`px-2 py-1 rounded text-xs font-bold border uppercase ${getSeverityColor(selectedTicket.severity)}`}>
                    {selectedTicket.severity} ALERT
                  </span>
                  <span className="text-sm font-medium text-orange-500 flex items-center gap-1 bg-orange-50 dark:bg-orange-900/20 px-2 py-1 rounded">
                    <AlertTriangle size={14}/> SLA Deadline: {new Date(selectedTicket.sla_deadline).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
            <div className={`mt-4 p-4 rounded-lg border ${document.documentElement.classList.contains('dark') ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
              <p className="font-mono text-sm">{selectedTicket.description}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className={`lg:col-span-1 p-6 rounded-xl border h-fit shadow-sm ${document.documentElement.classList.contains('dark') ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <h3 className="font-bold mb-4 flex items-center gap-2"><MessageSquare size={18}/> Update Ticket</h3>
              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold opacity-50 mb-1 uppercase">New Status</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)} className={`w-full border rounded-lg p-3 text-sm font-medium outline-none ${document.documentElement.classList.contains('dark') ? 'bg-gray-900 border-gray-600' : 'bg-gray-50 border-gray-300'}`}>
                    <option value="in_progress">In Progress</option>
                    <option value="pending">Pending (Waiting)</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-red-500 mb-1 uppercase">Mandatory Comment</label>
                  <textarea required rows="4" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Document what you did..." className={`w-full border rounded-lg p-3 text-sm outline-none ${document.documentElement.classList.contains('dark') ? 'bg-gray-900 border-gray-600' : 'bg-gray-50 border-gray-300'}`}></textarea>
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold shadow-sm transition-colors">Submit Update</button>
              </form>
            </div>

            <div className={`lg:col-span-2 p-6 rounded-xl border shadow-sm ${document.documentElement.classList.contains('dark') ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <h3 className="font-bold mb-6 flex items-center gap-2"><Clock size={18}/> Link History & Comments</h3>
              {ticketHistory.length === 0 ? (
                <p className="text-gray-500 text-sm italic">No previous history recorded for this link.</p>
              ) : (
                <div className="relative border-l border-gray-200 dark:border-gray-700 ml-3 space-y-8 pb-4">
                  {ticketHistory.map((history, idx) => (
                    <div key={idx} className="ml-6 relative">
                      <span className="absolute -left-[31px] top-1 w-3 h-3 bg-blue-500 rounded-full ring-4 ring-white dark:ring-gray-800"></span>
                      <div className={`p-4 rounded-lg border ${document.documentElement.classList.contains('dark') ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                        <p className="text-sm">{history.comment}</p>
                        <span className="text-xs opacity-50 mt-2 block">{new Date(history.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
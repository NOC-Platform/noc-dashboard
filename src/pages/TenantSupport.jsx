import { useState, useEffect } from 'react';
import axios from 'axios';
import { LifeBuoy, Plus, Clock, CheckCircle } from 'lucide-react';
import { useTheme } from '../ThemeContext'; 
import TicketModal from './super-admin/TicketModal'; 

const SUBJECT_OPTIONS = [
  "Zabbix Integration Issue", "Login or Authentication Issue", "Billing or Subscription Inquiry",
  "Missing or Incorrect Data", "Dashboard or UI Bug", "API Key or Webhook Problem",
  "Performance or Latency Issue", "Feature Request", "Custom"
];

// Improved Duration Formatter
const getDuration = (start, end) => {
  if (!start) return '—';
  const startDate = new Date(start);
  const endDate = end ? new Date(end) : new Date();
  const diff = endDate - startDate;
  
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
};

export default function TenantSupport() {
  const { isDark } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  
  const [showCreate, setShowCreate] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(SUBJECT_OPTIONS[0]);
  const [customSubject, setCustomSubject] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState('normal');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const fetchTickets = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/tenants/support/tickets`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTickets(res.data);
      if (selectedTicket) {
        const updated = res.data.find(t => t.id === selectedTicket.id);
        if (updated) setSelectedTicket(updated);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets(false);
    const interval = setInterval(() => fetchTickets(true), 2000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    const finalSubject = selectedSubject === "Custom" ? customSubject : selectedSubject;
    if (!finalSubject.trim()) return alert("Please provide a subject.");

    try {
      await axios.post(`${API_URL}/tenants/support/tickets`, {
        subject: finalSubject, description: newDesc, priority: newPriority
      }, { headers: { Authorization: `Bearer ${token}` }});
      
      setShowCreate(false);
      setSelectedSubject(SUBJECT_OPTIONS[0]);
      setCustomSubject('');
      setNewDesc('');
      fetchTickets(false);
    } catch (err) {
      alert(`Failed: ${err.response?.data?.detail || err.message}`);
    }
  };

  return (
    <div className={`p-6 max-w-6xl mx-auto space-y-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>
      
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Support</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Need help? Create a ticket and our team will assist you.
          </p>
        </div>
        <button onClick={() => setShowCreate(true)} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors">
          <Plus size={16} /> New Ticket
        </button>
      </div>

      <div className={`rounded-xl border flex flex-col overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        
        <div className={`hidden md:grid grid-cols-12 gap-4 px-6 py-3 text-xs font-bold uppercase tracking-wider border-b ${isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
          <div className="col-span-4">Subject</div>
          <div className="col-span-2">Created</div>
          <div className="col-span-3">Resolved / Pending Time</div>
          <div className="col-span-2">Duration</div>
          <div className="col-span-1 text-right">Status</div>
        </div>

        {/* Inner Scroll */}
        <div className="max-h-[600px] overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading tickets...</div>
          ) : tickets.length === 0 ? (
            <div className="p-8 text-center text-slate-500">You have no support tickets.</div>
          ) : (
            <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {tickets.map((ticket) => {
                const isClosed = ticket.status === 'resolved' || ticket.status === 'closed';
                const duration = getDuration(ticket.created_at, isClosed ? ticket.resolved_at : null);
                
                // Logic for SLA Color
                const hoursTaken = (new Date(ticket.resolved_at || Date.now()) - new Date(ticket.created_at)) / (1000 * 60 * 60);
                const isOverSLA = hoursTaken > 24;

                return (
                  <div 
                    key={ticket.id} 
                    onClick={() => setSelectedTicket(ticket)}
                    className={`grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-4 md:items-center cursor-pointer transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'}`}
                  >
                    <div className="col-span-4 flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-slate-800' : 'bg-blue-50'}`}>
                        <LifeBuoy size={16} className="text-blue-500" />
                      </div>
                      <p className={`font-bold text-sm truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{ticket.subject}</p>
                    </div>

                    <div className={`col-span-2 text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      <span className="md:hidden font-bold mr-2 text-slate-700 dark:text-slate-300">Created:</span>
                      {new Date(ticket.created_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>

                    {/* RESOLVED / PENDING TIME */}
                    <div className={`col-span-3 text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      <span className="md:hidden font-bold mr-2 text-slate-700 dark:text-slate-300">Updated:</span>
                      {ticket.status === 'resolved' && ticket.resolved_at ? (
                        <span className="text-emerald-500 font-bold">
                          Resolved: {new Date(ticket.resolved_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      ) : ticket.status === 'pending' && ticket.updated_at ? (
                        <span className="text-amber-500 font-bold">
                          Pended: {new Date(ticket.updated_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      ) : (
                        '—'
                      )}
                    </div>

                    {/* DURATION (SLA) */}
                    <div className={`col-span-2 flex items-center gap-1 text-xs font-bold ${isOverSLA ? 'text-red-500' : 'text-emerald-500'}`}>
                      <Clock size={14} /> {duration} {isOverSLA && '(Over SLA)'}
                    </div>

                    <div className="col-span-1 flex justify-start md:justify-end">
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                        ticket.status === 'open' ? 'bg-orange-100 text-orange-700' :
                        ticket.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                        'bg-emerald-100 text-emerald-700'
                      }`}>
                        {ticket.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Modal (unchanged) */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className={`w-full max-w-lg rounded-xl border shadow-2xl overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <div className={`p-5 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <h2 className="text-lg font-bold">Create Support Ticket</h2>
            </div>
            <form onSubmit={handleCreateTicket} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Subject Category</label>
                <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}>
                  {SUBJECT_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              {selectedSubject === "Custom" && (
                <div>
                  <label className="block text-sm font-medium mb-1">Custom Subject</label>
                  <input type="text" required value={customSubject} onChange={(e) => setCustomSubject(e.target.value)} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`} placeholder="Briefly describe the issue" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Priority</label>
                <select value={newPriority} onChange={(e) => setNewPriority(e.target.value)} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}>
                  <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea required rows="4" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className={`w-full border rounded-lg p-2 outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`} placeholder="Please describe the issue in detail..." />
              </div>
              <div className="pt-2 flex justify-end gap-3">
                <button type="button" onClick={() => setShowCreate(false)} className={`px-4 py-2 rounded-lg font-medium ${isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}>Cancel</button>
                <button type="submit" className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold">Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TicketModal 
        ticket={selectedTicket} 
        isOpen={!!selectedTicket} 
        onClose={() => setSelectedTicket(null)}
        onRefresh={fetchTickets}
        isTenant={true}
      />
    </div>
  );
}
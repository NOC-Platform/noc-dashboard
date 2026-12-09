import { useState, useEffect } from 'react';
import axios from 'axios';
import { LifeBuoy } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import TicketModal from './TicketModal';

export default function SupportTickets() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

  // 5. Silent Auto-Refresh Logic
  const fetchTickets = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/super-admin/support/tickets`, {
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

  return (
    <div className="space-y-6 relative">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Support Tickets</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage tenant helpdesk requests.</p>
        </div>
      </div>

      <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        {/* Expanded Table Details */}
        <div className={`grid grid-cols-12 gap-4 px-6 py-3 text-xs font-bold uppercase tracking-wider border-b ${isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
          <div className="col-span-4">Subject</div>
          <div className="col-span-2">Tenant</div>
          <div className="col-span-2">Created</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2 text-right">Priority</div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No tickets found.</div>
        ) : (
          <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
            {tickets.map((ticket) => (
              <div 
                key={ticket.id} 
                onClick={() => setSelectedTicket(ticket)}
                className={`grid grid-cols-12 gap-4 px-6 py-4 items-center cursor-pointer transition-colors ${isDark ? 'hover:bg-slate-900' : 'hover:bg-slate-50'}`}
              >
                <div className="col-span-4 flex items-center gap-3">
                  <LifeBuoy size={18} className="text-indigo-500 flex-shrink-0" />
                  <span className="font-bold text-sm truncate">{ticket.subject}</span>
                </div>
                <div className={`col-span-2 text-sm font-medium truncate ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {ticket.tenant_name}
                </div>
                <div className={`col-span-2 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {new Date(ticket.created_at).toLocaleDateString()}
                </div>
                <div className="col-span-2">
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                    ticket.status === 'open' ? 'bg-orange-100 text-orange-700' :
                    ticket.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                    'bg-emerald-100 text-emerald-700'
                  }`}>
                    {ticket.status}
                  </span>
                </div>
                <div className="col-span-2 flex justify-end">
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                    ticket.priority === 'high' || ticket.priority === 'urgent' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {ticket.priority}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <TicketModal 
        ticket={selectedTicket} 
        isOpen={!!selectedTicket} 
        onClose={() => setSelectedTicket(null)}
        onRefresh={fetchTickets}
        isTenant={false}
      />
    </div>
  );
}
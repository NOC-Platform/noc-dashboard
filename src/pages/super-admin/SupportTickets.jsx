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

  const fetchTickets = async () => {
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
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  return (
    <div className="space-y-6 relative">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Support Tickets</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Manage tenant helpdesk requests.
          </p>
        </div>
      </div>

      <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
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
                className={`p-4 flex items-center justify-between cursor-pointer transition-colors ${isDark ? 'hover:bg-slate-900' : 'hover:bg-slate-50'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                    <LifeBuoy size={20} className="text-indigo-500" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">{ticket.subject}</p>
                    <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {ticket.tenant_name} • {ticket.comments.length} comments
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-bold px-2 py-1 rounded-md uppercase ${
                    ticket.priority === 'high' || ticket.priority === 'urgent' 
                      ? 'bg-red-100 text-red-700' 
                      : 'bg-slate-100 text-slate-600'
                  }`}>
                    {ticket.priority}
                  </span>
                  <span className={`text-xs font-bold px-2 py-1 rounded-md uppercase ${
                    ticket.status === 'open' ? 'bg-orange-100 text-orange-700' :
                    ticket.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                    'bg-emerald-100 text-emerald-700'
                  }`}>
                    {ticket.status}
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
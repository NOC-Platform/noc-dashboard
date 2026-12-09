import { useState, useEffect } from 'react';
import axios from 'axios';
import { LifeBuoy, Download, Filter, Clock, CheckCircle2 } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import TicketModal from './TicketModal';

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

export default function SupportTickets() {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [searchTenant, setSearchTenant] = useState('');
  const [searchSubject, setSearchSubject] = useState('');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('super_admin_token');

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

  const handleExport = () => {
    const headers = ["Ticket ID", "Subject", "Tenant", "Created At", "Pended At", "Resolved At", "Status", "Priority", "Total Duration"];
    const csvRows = filteredTickets.map(t => [
      t.id, `"${t.subject}"`, `"${t.tenant_name}"`, 
      new Date(t.created_at).toLocaleString(), 
      t.pended_at ? new Date(t.pended_at).toLocaleString() : 'N/A',
      t.resolved_at ? new Date(t.resolved_at).toLocaleString() : 'N/A',
      t.status, t.priority,
      getDuration(t.created_at, t.resolved_at)
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...csvRows.map(e => e.join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "support_tickets.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredTickets = tickets.filter(t => {
    const matchStatus = filterStatus === 'all' || t.status === filterStatus;
    const matchPriority = filterPriority === 'all' || t.priority === filterPriority;
    const matchTenant = t.tenant_name.toLowerCase().includes(searchTenant.toLowerCase());
    const matchSubject = t.subject.toLowerCase().includes(searchSubject.toLowerCase());
    return matchStatus && matchPriority && matchTenant && matchSubject;
  });

  return (
    <div className="space-y-6 relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Support Tickets</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage tenant helpdesk requests.</p>
        </div>
        <button 
          onClick={handleExport}
          className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors shadow-sm"
        >
          <Download size={16} /> Export to Excel
        </button>
      </div>

      <div className={`p-4 rounded-xl border flex flex-wrap gap-4 items-center ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
          <Filter size={16} /> Filters:
        </div>
        
        <input 
          type="text" placeholder="Search Tenant..." 
          value={searchTenant} onChange={(e) => setSearchTenant(e.target.value)}
          className={`px-3 py-1.5 rounded-lg border text-sm outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
        />
        
        <input 
          type="text" placeholder="Search Subject..." 
          value={searchSubject} onChange={(e) => setSearchSubject(e.target.value)}
          className={`px-3 py-1.5 rounded-lg border text-sm outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
        />

        <select 
          value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          className={`px-3 py-1.5 rounded-lg border text-sm outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
        </select>

        <select 
          value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}
          className={`px-3 py-1.5 rounded-lg border text-sm outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
        >
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
      </div>

      <div className={`rounded-xl border flex flex-col overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        {/* UPDATED HEADER */}
        <div className={`hidden md:grid grid-cols-12 gap-4 px-6 py-3 text-xs font-bold uppercase tracking-wider border-b ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
          <div className="col-span-4">Subject / Tenant</div>
          <div className="col-span-3">Timeline (Created → Resolved)</div>
          <div className="col-span-3">Duration / SLA</div>
          <div className="col-span-2 text-right">Status</div>
        </div>

        <div className="max-h-[600px] overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading tickets...</div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No tickets match your filters.</div>
          ) : (
            <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {filteredTickets.map((ticket) => {
                const isClosed = ticket.status === 'resolved' || ticket.status === 'closed';
                const isPending = ticket.status === 'pending';
                
                const totalDuration = getDuration(ticket.created_at, isClosed ? ticket.resolved_at : null);
                const pendingDuration = isPending ? getDuration(ticket.pended_at, null) : null;

                return (
                  <div 
                    key={ticket.id} 
                    onClick={() => setSelectedTicket(ticket)}
                    className={`grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-4 md:items-center cursor-pointer transition-colors ${isDark ? 'hover:bg-slate-900' : 'hover:bg-slate-50'}`}
                  >
                    {/* SUBJECT / TENANT */}
                    <div className="col-span-4 flex items-center gap-3">
                      <LifeBuoy size={18} className="text-indigo-500 flex-shrink-0" />
                      <div className="flex flex-col truncate">
                        <span className={`font-bold text-sm truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{ticket.subject}</span>
                        <span className={`text-xs font-medium truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{ticket.tenant_name}</span>
                      </div>
                    </div>

                    {/* TIMELINE */}
                    <div className="col-span-3 flex flex-col gap-1 text-[11px] font-medium">
                      <div className="flex items-center gap-2 text-slate-500">
                        <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                        Created: {new Date(ticket.created_at).toLocaleString()}
                      </div>
                      {ticket.pended_at && (
                        <div className="flex items-center gap-2 text-amber-500 font-bold">
                          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                          Pended: {new Date(ticket.pended_at).toLocaleString()}
                        </div>
                      )}
                      {ticket.resolved_at && (
                        <div className="flex items-center gap-2 text-emerald-500 font-bold">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          Resolved: {new Date(ticket.resolved_at).toLocaleString()}
                        </div>
                      )}
                    </div>

                    {/* DURATION */}
                    <div className="col-span-3 flex flex-col gap-1">
                      <div className={`flex items-center gap-1 text-xs font-bold ${isClosed ? 'text-emerald-500' : 'text-blue-500'}`}>
                        <Clock size={14} /> Total: {totalDuration} {isClosed ? '(Done)' : '(Open)'}
                      </div>
                      {isPending && (
                        <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                          <Clock size={14} /> Pending for: {pendingDuration}
                        </div>
                      )}
                    </div>

                    {/* STATUS / PRIORITY */}
                    <div className="col-span-2 flex md:justify-end items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                        ticket.status === 'open' ? 'bg-orange-100 text-orange-700' :
                        ticket.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                        'bg-emerald-100 text-emerald-700'
                      }`}>
                        {ticket.status}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                        ticket.priority === 'high' || ticket.priority === 'urgent' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {ticket.priority}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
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
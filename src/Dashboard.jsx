import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { MapPin, Clock } from 'lucide-react'; // <-- Added Icons

export default function Dashboard() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const navigate = useNavigate();
  const [techId, setTechId] = useState('e61025c2-7ff8-4bfc-ae1d-187bea0abdc5');

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get('https://noc-api-es41.onrender.com/api/v1/tickets/', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTickets(response.data);
    } catch (err) {
      setError('Failed to fetch tickets. Are you logged in?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleAssign = async (ticketId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(
       `https://noc-api-es41.onrender.com/api/v1/tickets/${ticketId}/assign`, 
        { technician_id: techId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchTickets(); 
    } catch (err) {
      alert("Failed to assign ticket. Check console.");
      console.error(err);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'DISASTER': return 'bg-red-500/20 text-red-400 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-400 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
      case 'WARNING': return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/50';
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8">
      {/* HEADER - Made responsive for mobile */}
      <header className="mb-8 border-b border-gray-800 pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">NOC Dispatcher Dashboard</h1>
          <p className="text-gray-400 text-sm md:text-base mt-1">Monitor alerts, dispatch technicians, track SLAs.</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="bg-gray-800 px-4 py-2 rounded-lg border border-gray-700 flex-1 md:flex-none text-center">
            <span className="text-xs md:text-sm text-gray-400 block md:inline">Total Tickets</span>
            <span className="md:ml-2 text-lg md:text-xl font-bold">{tickets.length}</span>
          </div>
          <button 
            onClick={() => { localStorage.removeItem('token'); navigate('/'); }}
            className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm transition-colors border border-gray-600"
          >
            Logout
          </button>
        </div>
      </header>

      {error && <div className="bg-red-900/50 border border-red-500 text-red-200 p-4 rounded mb-4">{error}</div>}

      {loading ? (
        <p className="text-gray-400 animate-pulse">Loading tickets from Database...</p>
      ) : (
        <>
          
          {/* 1. DESKTOP VIEW (Table - Hidden on Mobile) */}
         
          <div className="hidden md:block bg-gray-800 rounded-lg shadow-xl border border-gray-700 overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-900 border-b border-gray-700 text-gray-400 uppercase text-xs">
                <tr>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold">Severity</th>
                  <th className="px-6 py-4 font-semibold">Alert Details</th>
                  <th className="px-6 py-4 font-semibold">SLA Deadline</th>
                  <th className="px-6 py-4 font-semibold">Assigned To</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {tickets.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                      No tickets found. Send a Zabbix webhook to create one!
                    </td>
                  </tr>
                ) : (
                  tickets.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-gray-750 transition-colors">
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 rounded text-xs font-bold bg-gray-700 text-gray-200">
                          {ticket.status}
                        </span>
                        {ticket.sla_breached && (
                          <span className="ml-2 px-2 py-1 rounded text-xs font-bold bg-red-900 text-red-200 border border-red-700">
                            SLA BREACHED
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold border ${getSeverityColor(ticket.severity)}`}>
                          {ticket.severity}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-white">{ticket.title}</div>
                        <div className="text-gray-400 text-xs mt-1">{ticket.description}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-400">
                        {ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-gray-400">
                        {ticket.assigned_technician_id ? (
                          <span className="text-green-400 font-medium">Assigned </span>
                        ) : (
                          <button 
                            onClick={() => handleAssign(ticket.id)}
                            className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                          >
                            Assign Tech
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          
          {/* 2. MOBILE VIEW (Cards - Hidden on Desktop) */}
          
          <div className="md:hidden flex flex-col gap-4">
            {tickets.length === 0 ? (
              <div className="text-center text-gray-500 py-8 bg-gray-800 rounded-lg border border-gray-700">
                No tickets found. Send a Zabbix webhook to create one!
              </div>
            ) : (
              tickets.map((ticket) => (
                <div key={ticket.id} className="bg-gray-800 rounded-lg p-5 border border-gray-700 shadow-lg">
                  {/* Card Header: Severity & Status */}
                  <div className="flex justify-between items-start mb-3">
                    <span className={`px-2 py-1 rounded text-xs font-bold border ${getSeverityColor(ticket.severity)}`}>
                      {ticket.severity}
                    </span>
                    <span className="px-2 py-1 rounded text-xs font-bold bg-gray-700 text-gray-200 uppercase">
                      {ticket.status}
                    </span>
                  </div>

                  {/* SLA Breached Warning */}
                  {ticket.sla_breached && (
                    <div className="mb-3 bg-red-900/30 border border-red-700/50 text-red-400 text-xs font-bold px-3 py-2 rounded flex items-center gap-2">
                      <Clock size={14} /> SLA BREACHED
                    </div>
                  )}

                  {/* Title & Description */}
                  <div className="mb-4">
                    <h3 className="font-bold text-lg text-white leading-tight">{ticket.title}</h3>
                    <p className="text-gray-400 text-sm mt-1">{ticket.description}</p>
                  </div>

                  {/* SLA Deadline */}
                  <div className="flex items-center gap-2 text-sm text-gray-400 mb-4 bg-gray-900/50 p-2 rounded">
                    <Clock size={16} />
                    <span>{ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'No Deadline'}</span>
                  </div>

                  {/* Action Button */}
                  <div className="mt-4 pt-4 border-t border-gray-700">
                    {ticket.assigned_technician_id ? (
                      <div className="text-green-400 font-medium text-center bg-green-400/10 py-2 rounded">
                        Assigned to Technician
                      </div>
                    ) : (
                      <button 
                        onClick={() => handleAssign(ticket.id)}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-lg font-medium transition-colors"
                      >
                        Assign Technician
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
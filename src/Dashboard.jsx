import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { MapPin, Clock, Bell, BellOff } from 'lucide-react'; // Added Bell and BellOff

export default function Dashboard() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null); // Needed for the Modal
  
  // Alarm State
  const [soundEnabled, setSoundEnabled] = useState(false);
  const previousTicketCount = useRef(0);

  const navigate = useNavigate();
  const [techId, setTechId] = useState('e61025c2-7ff8-4bfc-ae1d-187bea0abdc5');
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  // Web Audio API beep (No files needed)
  const playAlarm = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.3); 
    } catch (e) {
      console.error("Audio playback failed", e);
    }
  };

  const fetchTickets = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/tickets/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const newTickets = response.data;
      
      // If ticket count increased, play alarm
      if (!isInitial && newTickets.length > previousTicketCount.current) {
        playAlarm();
      }
      previousTicketCount.current = newTickets.length;
      
      setTickets(newTickets);
      setError(null);
    } catch (err) {
      if (isInitial) setError('Failed to fetch tickets. Are you logged in?');
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets(true);
    
    // Auto-refresh every 5 seconds
    const interval = setInterval(() => {
      fetchTickets(false);
    }, 5000); 
    
    return () => clearInterval(interval);
  }, [soundEnabled]); 

  const handleAssign = async (ticketId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(
       `${API_URL}/tickets/${ticketId}/assign`, 
        { technician_id: techId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchTickets(false); 
    } catch (err) {
      alert("Failed to assign ticket. Check console.");
      console.error(err);
    }
  };

  const handleEscalate = async (ticketId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(
       `${API_URL}/tickets/${ticketId}/escalate`, 
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSelectedTicket(null); 
      await fetchTickets(false);
    } catch (err) {
      alert("Failed to escalate ticket.");
      console.error(err);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DISASTER': return 'bg-red-500/20 text-red-400 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-400 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
      case 'WARNING': return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/50';
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8">
      <header className="mb-8 border-b border-gray-800 pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">NOC Dispatcher Dashboard</h1>
          <p className="text-gray-400 text-sm md:text-base mt-1">Monitor alerts, dispatch technicians, track SLAs.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <button 
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors border flex items-center gap-2 ${soundEnabled ? 'bg-green-900/50 border-green-500 text-green-400' : 'bg-gray-800 border-gray-600 text-gray-400'}`}
          >
            {soundEnabled ? <Bell size={16} /> : <BellOff size={16} />}
            {soundEnabled ? 'Alarms On' : 'Alarms Off'}
          </button>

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
                        <span className="px-2 py-1 rounded text-xs font-bold bg-gray-700 text-gray-200 uppercase">
                          {ticket.status}
                        </span>
                        {ticket.sla_breached && (
                          <span className="ml-2 px-2 py-1 rounded text-xs font-bold bg-red-900 text-red-200 border border-red-700">
                            SLA BREACHED
                          </span>
                        )}
                        {ticket.is_escalated && (
                          <span className="ml-2 px-2 py-1 rounded text-xs font-bold bg-orange-900 text-orange-200 border border-orange-700">
                            ESCALATED
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold border uppercase ${getSeverityColor(ticket.severity)}`}>
                          {ticket.severity}
                        </span>
                      </td>
                      <td className="px-6 py-4 cursor-pointer hover:bg-gray-700" onClick={() => setSelectedTicket(ticket)}>
                        <div className="font-medium text-white hover:underline">{ticket.title}</div>
                        <div className="text-gray-400 text-xs mt-1 truncate max-w-xs">{ticket.description}</div>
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
                <div key={ticket.id} className="bg-gray-800 rounded-lg p-5 border border-gray-700 shadow-lg" onClick={() => setSelectedTicket(ticket)}>
                  <div className="flex justify-between items-start mb-3">
                    <span className={`px-2 py-1 rounded text-xs font-bold border uppercase ${getSeverityColor(ticket.severity)}`}>
                      {ticket.severity}
                    </span>
                    <span className="px-2 py-1 rounded text-xs font-bold bg-gray-700 text-gray-200 uppercase">
                      {ticket.status}
                    </span>
                  </div>

                  {ticket.sla_breached && (
                    <div className="mb-3 bg-red-900/30 border border-red-700/50 text-red-400 text-xs font-bold px-3 py-2 rounded flex items-center gap-2">
                      <Clock size={14} /> SLA BREACHED
                    </div>
                  )}

                  <div className="mb-4">
                    <h3 className="font-bold text-lg text-white leading-tight">{ticket.title}</h3>
                    <p className="text-gray-400 text-sm mt-1 truncate">{ticket.description}</p>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-400 mb-4 bg-gray-900/50 p-2 rounded">
                    <Clock size={16} />
                    <span>{ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'No Deadline'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* ALERT DETAILS MODAL */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-3xl w-full border border-gray-600 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold text-white">{selectedTicket.title}</h2>
              <button onClick={() => setSelectedTicket(null)} className="text-gray-400 hover:text-white text-2xl font-bold">&times;</button>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-sm bg-gray-900 p-4 rounded-lg border border-gray-700">
              <div>
                <span className="text-gray-500 block text-xs uppercase mb-1">Status</span>
                <span className="font-bold">{selectedTicket.status}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs uppercase mb-1">Severity</span>
                <span className={`font-bold uppercase ${getSeverityColor(selectedTicket.severity).split(' ')[1]}`}>{selectedTicket.severity}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs uppercase mb-1">Region</span>
                <span className="flex items-center gap-1"><MapPin size={14} /> {selectedTicket.region || 'Unassigned'}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs uppercase mb-1">SLA Deadline</span>
                <span className="flex items-center gap-1"><Clock size={14} /> {selectedTicket.sla_deadline ? new Date(selectedTicket.sla_deadline).toLocaleString() : 'N/A'}</span>
              </div>
            </div>

            <div className="mb-6">
              <span className="text-gray-400 block mb-2 font-semibold">Raw Zabbix / Device Payload (Details)</span>
              <pre className="bg-black/50 p-4 rounded-lg text-sm text-green-400 overflow-x-auto whitespace-pre-wrap font-mono border border-gray-700">
                {selectedTicket.description}
              </pre>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-700">
              <button 
                onClick={() => handleEscalate(selectedTicket.id)}
                className="bg-orange-600 hover:bg-orange-500 text-white px-6 py-2 rounded font-medium flex items-center gap-2 transition-colors"
              >
                <Bell size={16} /> Escalate to CTO
              </button>
              <button 
                onClick={() => setSelectedTicket(null)}
                className="bg-gray-600 hover:bg-gray-500 text-white px-6 py-2 rounded font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
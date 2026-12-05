import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { MapPin, Clock, Bell, BellOff, UserPlus } from 'lucide-react';
import Layout from './Layout';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function Dashboard() {
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [soundEnabled, setSoundEnabled] = useState(false);
  const previousTicketCount = useRef(0);

  const navigate = useNavigate();
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const isDark = document.documentElement.classList.contains('dark');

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

  const fetchTechnicians = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/technicians/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTechnicians(response.data);
    } catch (err) {
      console.error("Failed to load engineers", err);
    }
  };

  useEffect(() => {
    fetchTickets(true);
    fetchTechnicians();

    const interval = setInterval(() => {
      fetchTickets(false);
    }, 5000);
    return () => clearInterval(interval);
  }, [soundEnabled]);

  const handleAssign = async (ticketId, techId) => {
    if (!techId) return;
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

  // Analytics: Group tickets by region
  const regionData = tickets.reduce((acc, ticket) => {
    const region = ticket.region || 'Unassigned';
    const existing = acc.find(item => item.name === region);
    if (existing) { existing.tickets += 1; } 
    else { acc.push({ name: region, tickets: 1 }); }
    return acc;
  }, []);

  return (
    <Layout role="admin">
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">NOC Operations Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Real-time overview of network alerts and dispatches.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors border flex items-center gap-2 ${soundEnabled ? 'bg-green-900/50 border-green-500 text-green-400' : 'bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-500'}`}
          >
            {soundEnabled ? <Bell size={16} /> : <BellOff size={16} />}
            {soundEnabled ? 'Alarms On' : 'Alarms Off'}
          </button>
        </div>
      </div>

      {/* ANALYTICS CHART */}
      <div className={`p-6 rounded-xl border mb-8 shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <h2 className="text-lg font-bold mb-4">Alerts by Region</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={regionData}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} />
              <XAxis dataKey="name" stroke={isDark ? "#9ca3af" : "#4b5563"} />
              <YAxis stroke={isDark ? "#9ca3af" : "#4b5563"} allowDecimals={false} />
              <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', borderColor: isDark ? '#374151' : '#e5e7eb', color: isDark ? '#fff' : '#000' }} />
              <Bar dataKey="tickets" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {error && <div className="bg-red-900/50 border border-red-500 text-red-200 p-4 rounded mb-4">{error}</div>}

      {loading ? (
        <p className="text-gray-400 animate-pulse">Loading tickets from Database...</p>
      ) : (
        <>
          <div className={`hidden md:block rounded-lg shadow-xl border overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <table className="w-full text-left text-sm">
              <thead className={`border-b uppercase text-xs ${isDark ? 'bg-gray-900 border-gray-700 text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <tr>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold">Severity</th>
                  <th className="px-6 py-4 font-semibold">Alert Details</th>
                  <th className="px-6 py-4 font-semibold">SLA Deadline</th>
                  <th className="px-6 py-4 font-semibold">Assigned To</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-200'}`}>
                {tickets.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                      No tickets found. Send a Zabbix webhook to create one!
                    </td>
                  </tr>
                ) : (
                  tickets.map((ticket) => (
                    <tr key={ticket.id} className={`transition-colors ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}`}>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${isDark ? 'bg-gray-700 text-gray-200' : 'bg-gray-200 text-gray-700'}`}>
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
                      <td className="px-6 py-4 cursor-pointer" onClick={() => setSelectedTicket(ticket)}>
                        <div className="font-medium hover:underline">{ticket.title}</div>
                        <div className="text-xs mt-1 truncate max-w-xs opacity-70">{ticket.description}</div>
                      </td>
                      <td className="px-6 py-4 opacity-70">
                        {ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        {ticket.assigned_technician_id ? (
                          <div className="flex items-center gap-2">
                            <span className="text-green-500 font-medium text-xs">Assigned</span>
                            <button
                              onClick={async () => {
                                const token = localStorage.getItem('token');
                                await axios.post(`${API_URL}/tickets/${ticket.id}/unassign`, {}, { headers: { Authorization: `Bearer ${token}` } });
                                fetchTickets(false);
                              }}
                              className="bg-red-900/50 hover:bg-red-800 border border-red-500 text-red-200 px-2 py-1 rounded text-xs transition-colors"
                            >
                              Unassign
                            </button>
                          </div>
                        ) : (
                          <select
                            onChange={(e) => handleAssign(ticket.id, e.target.value)}
                            defaultValue=""
                            className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer w-32 focus:outline-none"
                          >
                            <option value="" disabled>Assign Tech...</option>
                            {technicians.map(tech => (
                              <option key={tech.id} value={tech.id}>{tech.name}</option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="md:hidden flex flex-col gap-4">
            {tickets.map((ticket) => (
              <div key={ticket.id} className={`rounded-lg p-5 border shadow-lg ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className="flex justify-between items-start mb-3 cursor-pointer" onClick={() => setSelectedTicket(ticket)}>
                  <span className={`px-2 py-1 rounded text-xs font-bold border uppercase ${getSeverityColor(ticket.severity)}`}>
                    {ticket.severity}
                  </span>
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${isDark ? 'bg-gray-700 text-gray-200' : 'bg-gray-200 text-gray-700'}`}>
                    {ticket.status}
                  </span>
                </div>
                <div className="mb-4 cursor-pointer" onClick={() => setSelectedTicket(ticket)}>
                  <h3 className="font-bold text-lg leading-tight">{ticket.title}</h3>
                  <p className="text-sm mt-1 truncate opacity-70">{ticket.description}</p>
                </div>
                <div className={`flex items-center gap-2 text-sm mb-4 p-2 rounded cursor-pointer ${isDark ? 'bg-gray-900/50' : 'bg-gray-50'}`} onClick={() => setSelectedTicket(ticket)}>
                  <Clock size={16} />
                  <span className="opacity-70">{ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'No Deadline'}</span>
                </div>
                {!ticket.assigned_technician_id && (
                  <select
                    onChange={(e) => handleAssign(ticket.id, e.target.value)}
                    defaultValue=""
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded text-sm font-medium transition-colors cursor-pointer"
                  >
                    <option value="" disabled>Assign Technician...</option>
                    {technicians.map(tech => (
                      <option key={tech.id} value={tech.id}>{tech.name} ({tech.specialty})</option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {selectedTicket && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className={`rounded-lg p-6 max-w-3xl w-full border shadow-2xl overflow-y-auto max-h-[90vh] ${isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'}`}>
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold">{selectedTicket.title}</h2>
              <button onClick={() => setSelectedTicket(null)} className="text-gray-400 hover:text-gray-900 dark:hover:text-white text-2xl font-bold">&times;</button>
            </div>

            <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-sm p-4 rounded-lg border ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
              <div>
                <span className="opacity-50 block text-xs uppercase mb-1">Status</span>
                <span className="font-bold">{selectedTicket.status}</span>
              </div>
              <div>
                <span className="opacity-50 block text-xs uppercase mb-1">Severity</span>
                <span className={`font-bold uppercase ${getSeverityColor(selectedTicket.severity).split(' ')[1]}`}>{selectedTicket.severity}</span>
              </div>
              <div>
                <span className="opacity-50 block text-xs uppercase mb-1">Region</span>
                <span className="flex items-center gap-1"><MapPin size={14} /> {selectedTicket.region || 'Unassigned'}</span>
              </div>
              <div>
                <span className="opacity-50 block text-xs uppercase mb-1">SLA Deadline</span>
                <span className="flex items-center gap-1"><Clock size={14} /> {selectedTicket.sla_deadline ? new Date(selectedTicket.sla_deadline).toLocaleString() : 'N/A'}</span>
              </div>
            </div>

            <div className="mb-6">
              <span className="opacity-50 block mb-2 font-semibold">Raw Zabbix / Device Payload (Details)</span>
              <pre className={`p-4 rounded-lg text-sm overflow-x-auto whitespace-pre-wrap font-mono border ${isDark ? 'bg-black/50 text-green-400 border-gray-700' : 'bg-gray-100 text-green-700 border-gray-200'}`}>
                {selectedTicket.description}
              </pre>
            </div>

            <div className={`flex justify-end gap-3 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <button
                onClick={() => handleEscalate(selectedTicket.id)}
                className="bg-orange-600 hover:bg-orange-500 text-white px-6 py-2 rounded font-medium flex items-center gap-2 transition-colors"
              >
                <Bell size={16} /> Escalate to CTO
              </button>
              <button
                onClick={() => setSelectedTicket(null)}
                className={`px-6 py-2 rounded font-medium transition-colors ${isDark ? 'bg-gray-600 hover:bg-gray-500 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-800'}`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
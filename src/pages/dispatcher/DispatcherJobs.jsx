import { useState, useEffect } from 'react';
import axios from 'axios';
import { Filter, Clock } from 'lucide-react';
import TicketDetailModal from '../../components/TicketDetailModal';

const ALL_REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern',
  'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah',
  'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'
];

export default function DispatcherJobs() {
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [regionFilter, setRegionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedTicketId, setSelectedTicketId] = useState(null);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const fetchData = async () => {
    try {
      const [ticketsRes, techRes] = await Promise.all([
        axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const active = ticketsRes.data.filter(t => t.status !== 'resolved' && t.status !== 'closed');
      setTickets(active);
      setTechnicians(techRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleAssign = async (ticketId, techId) => {
    if (!techId) return;
    try {
      await axios.post(
        `${API_URL}/tickets/${ticketId}/assign`,
        { technician_id: techId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchData();
    } catch (err) {
      alert("Failed to assign ticket");
    }
  };

  const handleUnassign = async (ticketId) => {
    try {
      await axios.post(
        `${API_URL}/tickets/${ticketId}/unassign`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchData();
    } catch (err) {
      alert("Failed to unassign ticket");
    }
  };

  const handleEscalate = async (ticketId) => {
    try {
      await axios.post(
        `${API_URL}/tickets/${ticketId}/escalate`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchData();
    } catch (err) {
      alert("Failed to escalate ticket");
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DISASTER': return 'bg-red-500/20 text-red-500 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-500 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
    }
  };

  const getTimeElapsed = (createdAt) => {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const filteredTickets = tickets.filter(t => {
    if (regionFilter !== 'all' && t.region !== regionFilter) return false;
    if (statusFilter === 'unassigned' && t.assigned_technician_id) return false;
    if (statusFilter === 'assigned' && !t.assigned_technician_id) return false;
    if (statusFilter === 'breached' && !t.sla_breached) return false;
    return true;
  });

  if (loading) {
    return <p className="text-gray-500">Loading jobs...</p>;
  }

  return (
    <div className="flex flex-col h-[calc(100vh-130px)]">
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Active Jobs</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage and dispatch open tickets.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-500" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border bg-white border-gray-300 text-gray-900 dark:bg-gray-800 dark:border-gray-700 dark:text-white text-sm outline-none"
            >
              <option value="all">All Status</option>
              <option value="unassigned">Unassigned</option>
              <option value="assigned">Assigned</option>
              <option value="breached">SLA Breached</option>
            </select>
          </div>
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border bg-white border-gray-300 text-gray-900 dark:bg-gray-800 dark:border-gray-700 dark:text-white text-sm outline-none"
          >
            <option value="all">All Regions</option>
            {ALL_REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>

      <div className="rounded-lg border overflow-hidden bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 flex-1 min-h-0">
        <div className="overflow-auto h-full">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b uppercase text-xs bg-gray-50 border-gray-200 text-gray-500 dark:bg-gray-900 dark:border-gray-700 dark:text-gray-400">
              <tr>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Alert</th>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Assigned</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredTickets.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-12 text-gray-500">No matching tickets.</td></tr>
              ) : (
                filteredTickets.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                        {t.status}
                      </span>
                      <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                        <Clock size={10} /> {getTimeElapsed(t.created_at)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-bold border uppercase ${getSeverityColor(t.severity)}`}>
                        {t.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3 cursor-pointer" onClick={() => setSelectedTicketId(t.id)}>
                      <div className="font-medium text-gray-900 dark:text-white hover:underline">{t.title}</div>
                      <div className="text-xs text-gray-500 truncate max-w-xs">{t.description}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{t.region}</td>
                    <td className="px-4 py-3">
                      {t.assigned_technician_id ? (
                        <span className="text-green-500 text-xs font-bold">Assigned</span>
                      ) : (
                        <span className="text-orange-500 text-xs font-bold">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        {!t.assigned_technician_id ? (
                          <select
                            onChange={(e) => handleAssign(t.id, e.target.value)}
                            defaultValue=""
                            className="bg-blue-600 hover:bg-blue-500 text-white px-2 py-1 rounded text-xs outline-none"
                          >
                            <option value="" disabled>Assign...</option>
                            {technicians.map(tech => (
                              <option key={tech.id} value={tech.id}>{tech.name}</option>
                            ))}
                          </select>
                        ) : (
                          <button onClick={() => handleUnassign(t.id)} className="bg-red-900/50 hover:bg-red-800 border border-red-500 text-red-200 px-2 py-1 rounded text-xs">
                            Unassign
                          </button>
                        )}
                        <button onClick={() => handleEscalate(t.id)} className="bg-orange-900/50 hover:bg-orange-800 border border-orange-500 text-orange-200 px-2 py-1 rounded text-xs">
                          Escalate
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ENHANCED TICKET DETAIL MODAL */}
      {selectedTicketId && (
        <TicketDetailModal
          ticketId={selectedTicketId}
          onClose={() => setSelectedTicketId(null)}
        />
      )}
    </div>
  );
}
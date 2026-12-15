import { useState, useEffect } from 'react';
import axios from 'axios';
import { Clock, Filter } from 'lucide-react';
import { useTheme } from './ThemeContext';
import { useTerminology } from './TerminologyContext';
import TicketDetailModal from './components/TicketDetailModal';

export default function ActiveJobs() {
  const { isDark } = useTheme();
  const { t, tp } = useTerminology();
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [teams, setTeams] = useState([]);
  const [regionFilter, setRegionFilter] = useState('all');
  const [selectedTicketId, setSelectedTicketId] = useState(null);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const fetchData = async () => {
    const [ticketsRes, techRes, teamsRes] = await Promise.all([
      axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${token}` } }),
      axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } }),
      axios.get(`${API_URL}/teams/`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
    ]);
    setTickets(ticketsRes.data.filter(t => t.status !== 'resolved' && t.status !== 'closed'));
    setTechnicians(techRes.data);
    setTeams(teamsRes.data || []);
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleAssign = async (ticketId, value) => {
    if (!value) return;
    const [type, id] = value.split(':');
    try {
      if (type === 'tech') {
        await axios.post(`${API_URL}/tickets/${ticketId}/assign`, { technician_id: id }, { headers: { Authorization: `Bearer ${token}` } });
      } else if (type === 'team') {
        await axios.post(`${API_URL}/tickets/${ticketId}/assign`, { team_id: id }, { headers: { Authorization: `Bearer ${token}` } });
      }
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Assignment failed');
    }
  };

  const handleUnassign = async (ticketId) => {
    await axios.post(`${API_URL}/tickets/${ticketId}/unassign`, {}, { headers: { Authorization: `Bearer ${token}` } });
    fetchData();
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
    if (mins < 60) return `${mins} mins ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hours ago`;
    return `${Math.floor(hours / 24)} days ago`;
  };

  const filteredTickets = regionFilter === 'all' ? tickets : tickets.filter(t => t.region === regionFilter);

  return (
    <div>
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
{/*         <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Active {tp('jobs')}</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Manage open {tp('tickets')}, alerts, and assignments.</p>
        </div> */}

        <div className="flex items-center gap-3">
          <Filter size={20} className="text-gray-500" />
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-4 py-2 rounded-lg border outline-none bg-white border-gray-300 text-gray-900 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
          >
            <option value="all">All Regions</option>
            <option value="Ahafo">Ahafo</option>
            <option value="Ashanti">Ashanti</option>
            <option value="Bono">Bono</option>
            <option value="Bono East">Bono East</option>
            <option value="Central">Central</option>
            <option value="Eastern">Eastern</option>
            <option value="Greater Accra">Greater Accra</option>
            <option value="North East">North East</option>
            <option value="Northern">Northern</option>
            <option value="Oti">Oti</option>
            <option value="Savannah">Savannah</option>
            <option value="Upper East">Upper East</option>
            <option value="Upper West">Upper West</option>
            <option value="Volta">Volta</option>
            <option value="Western">Western</option>
            <option value="Western North">Western North</option>
          </select>
        </div>
      </div>

      <div className="rounded-lg shadow-sm border overflow-hidden bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 flex flex-col max-h-[calc(100vh-220px)]">
        <div className="overflow-y-auto flex-1">
          <table className="w-full text-left text-sm relative">
            <thead className="sticky top-0 z-10 uppercase text-xs bg-gray-50 text-gray-500 dark:bg-gray-900 dark:text-gray-400 shadow-sm">
              <tr>
                <th className="px-6 py-4 font-semibold">Status & Age</th>
                <th className="px-6 py-4 font-semibold">Severity</th>
                <th className="px-6 py-4 font-semibold">Alert Details</th>
                <th className="px-6 py-4 font-semibold">Region</th>
                <th className="px-6 py-4 font-semibold">Assigned To</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredTickets.map((ticket) => (
                <tr key={ticket.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                        {ticket.status}
                      </span>
                      <span className="text-xs text-gray-500 flex items-center gap-1"><Clock size={12} /> {getTimeElapsed(ticket.created_at)}</span>
                    </div>
                    {ticket.sla_breached && (
                      <span className="mt-1 inline-block px-2 py-0.5 rounded text-xs font-bold bg-red-900 text-red-200 border border-red-700">SLA BREACHED</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold border uppercase ${getSeverityColor(ticket.severity)}`}>
                      {ticket.severity}
                    </span>
                  </td>
                  <td className="px-6 py-4 cursor-pointer" onClick={() => setSelectedTicketId(ticket.id)}>
                    <div className="font-medium hover:underline text-gray-900 dark:text-white">{ticket.title}</div>
                    <div className="text-xs mt-1 truncate max-w-xs opacity-70 text-gray-500 dark:text-gray-400">{ticket.description}</div>
                  </td>
                  <td className="px-6 py-4 text-gray-500">{ticket.region}</td>
                  <td className="px-6 py-4">
                    {ticket.assigned_technician_id || ticket.assigned_team_id ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="text-green-500 font-medium text-xs">
                            {ticket.assigned_team_id ? 'Team Assigned' : 'Assigned'}
                          </span>
                          <button onClick={() => handleUnassign(ticket.id)} className="bg-red-900/50 hover:bg-red-800 border border-red-500 text-red-200 px-2 py-1 rounded text-xs">Unassign</button>
                        </div>
                      </div>
                    ) : (
                      <select
                        onChange={(e) => handleAssign(ticket.id, e.target.value)}
                        defaultValue=""
                        className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded text-xs w-44 outline-none"
                      >
                        <option value="" disabled>Assign...</option>
                        {teams.length > 0 && (
                          <optgroup label="Teams">
                            {teams.map(team => <option key={team.id} value={`team:${team.id}`}>{team.name}</option>)}
                          </optgroup>
                        )}
                        <optgroup label="Field Technicians">
                          {technicians.map(tech => <option key={tech.id} value={`tech:${tech.id}`}>{tech.name}</option>)}
                        </optgroup>
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {selectedTicketId && (
        <TicketDetailModal
          ticketId={selectedTicketId}
          onClose={() => setSelectedTicketId(null)}
        />
      )}
    </div>
  );
}
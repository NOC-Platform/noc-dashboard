import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Search } from 'lucide-react';
import { useTerminology } from './TerminologyContext';
import DispatcherTicketModal from './components/DispatcherTicketModal';
import { assignTicket } from './lib/ticketActions';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const ALL_REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern',
  'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah',
  'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'
];

const extractError = (err, fallback) => {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  return fallback;
};

export default function ClosedJobs() {
  const { t, tp } = useTerminology();
  const [tickets, setTickets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [engineerFilter, setEngineerFilter] = useState('all');
  const [engineers, setEngineers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const token = localStorage.getItem('token');

  const fetchData = useCallback(async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [ticketsRes, techsRes, teamsRes] = await Promise.all([
        axios.get(`${API_URL}/tickets/`, { headers }),
        axios.get(`${API_URL}/technicians/`, { headers }),
        axios.get(`${API_URL}/teams/`, { headers }).catch(() => ({ data: [] })),
      ]);
      const closed = (ticketsRes.data || []).filter(
        (t) => t.status?.toLowerCase() === 'resolved' || t.status?.toLowerCase() === 'closed'
      );
      setTickets(closed);
      setEngineers(techsRes.data || []);
      setTeams(teamsRes.data || []);
    } catch (err) {
      console.error('Failed to fetch data', err);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch = ticket.title.toLowerCase().includes(searchTerm.toLowerCase());
    const rawRegion = ticket.region || ticket.customer_region || '';
    const cleanTicketRegion = rawRegion.replace(' Region', '').trim();
    const matchesRegion = regionFilter === 'all' || cleanTicketRegion === regionFilter;
    const matchesEngineer =
      engineerFilter === 'all' || String(ticket.assigned_technician_id) === String(engineerFilter);
    return matchesSearch && matchesRegion && matchesEngineer;
  });

  const selectedTicket = selectedTicketId
    ? tickets.find((t) => String(t.id) === String(selectedTicketId)) || null
    : null;

  const runAction = async (ticketId, action, body = {}) => {
    setBusyId(ticketId);
    setError('');
    try {
      await axios.post(
        `${API_URL}/tickets/${ticketId}/${action}`,
        body,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchData();
    } catch (err) {
      setError(extractError(err, 'Action failed. Try again.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleAssign = async (ticketId, value) => {
    setBusyId(ticketId);
    setError('');
    try {
      await assignTicket(ticketId, value);
      await fetchData();
    } catch (err) {
      setError(extractError(err, 'Assignment failed. Try again.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-130px)]">
      <div className="mb-4 shrink-0">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">Closed {tp('jobs')}</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">
          Review all resolved tickets by {t('engineers', 'engineer').toLowerCase()} and region.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
        >
          {error}
        </div>
      )}

      <div className="rounded-lg border overflow-hidden bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 flex flex-col flex-1 min-h-0">
        <div className="p-3 md:p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row gap-2 shrink-0">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
            <input
              type="text"
              placeholder="Search tickets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
            />
          </div>
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-3 py-2 rounded border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
          >
            <option value="all">All Regions</option>
            {ALL_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            value={engineerFilter}
            onChange={(e) => setEngineerFilter(e.target.value)}
            className="px-3 py-2 rounded border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
          >
            <option value="all">All {tp('engineers')}</option>
            {engineers.map((eng) => <option key={eng.id} value={eng.id}>{eng.name}</option>)}
          </select>
        </div>

        <div className="overflow-auto flex-1 min-h-0">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b uppercase text-xs bg-gray-50 border-gray-200 text-gray-500 dark:bg-gray-900 dark:border-gray-700 dark:text-gray-400">
              <tr>
                <th className="px-6 py-4">Ticket</th>
                <th className="px-6 py-4">Region</th>
                <th className="px-6 py-4">Closed By</th>
                <th className="px-6 py-4">Resolved At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center text-gray-500">
                    No closed jobs match the filters.
                  </td>
                </tr>
              ) : (
                filteredTickets.map((ticket) => {
                  const engineer = engineers.find((e) => String(e.id) === String(ticket.assigned_technician_id));
                  return (
                    <tr
                      key={ticket.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                      onClick={() => setSelectedTicketId(ticket.id)}
                    >
                      <td className="px-6 py-4 font-medium text-gray-900 dark:text-white hover:underline">
                        {ticket.title}
                      </td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                        {ticket.region || 'Unknown'}
                      </td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                        {engineer ? engineer.name : 'Unknown'}
                      </td>
                      <td className="px-6 py-4 text-gray-500 text-xs">
                        {ticket.resolved_at ? new Date(ticket.resolved_at).toLocaleString() : 'N/A'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTicket && (
        <DispatcherTicketModal
          ticket={selectedTicket}
          technicians={engineers}
          teams={teams}
          busy={busyId === selectedTicket.id}
          onClose={() => setSelectedTicketId(null)}
          onAssign={(id, value) => handleAssign(id, value)}
          onUnassign={(id) => runAction(id, 'unassign')}
          onEscalate={(id) => runAction(id, 'escalate')}
        />
      )}
    </div>
  );
}
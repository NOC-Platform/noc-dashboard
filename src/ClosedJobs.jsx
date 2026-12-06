import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';
import { Search, CheckCircle } from 'lucide-react';

export default function ClosedJobs() {
  const [tickets, setTickets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [engineerFilter, setEngineerFilter] = useState('all');
  const [engineers, setEngineers] = useState([]);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      const ticketsRes = await axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${token}` } });
      const techsRes = await axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } });
      const closed = ticketsRes.data.filter(t => t.status.toLowerCase() === 'resolved' || t.status.toLowerCase() === 'closed');
      setTickets(closed);
      setEngineers(techsRes.data);
    };
    fetchData();
  }, []);

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = ticket.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRegion = regionFilter === 'all' || ticket.region === regionFilter;
    const matchesEngineer = engineerFilter === 'all' || ticket.assigned_technician_id === engineerFilter;
    return matchesSearch && matchesRegion && matchesEngineer;
  });

  return (
    <Layout role="admin">
      <div className="mb-4 md:mb-8">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">Closed Jobs</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">Review all resolved tickets by engineer and region.</p>
      </div>

      {/* FILTERS */}
      <div className="p-3 md:p-4 rounded-lg border mb-4 flex flex-col md:flex-row gap-2 md:gap-4 bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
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
        <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="px-3 py-2 rounded border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white">
          <option value="all">All Regions</option>
          <option value="Greater Accra">Greater Accra</option>
          <option value="Ashanti">Ashanti</option>
          <option value="Western">Western</option>
          <option value="Northern">Northern</option>
          <option value="Central">Central</option>
          <option value="Volta">Volta</option>
        </select>
        <select value={engineerFilter} onChange={(e) => setEngineerFilter(e.target.value)} className="px-3 py-2 rounded border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white">
          <option value="all">All Engineers</option>
          {engineers.map(eng => <option key={eng.id} value={eng.id}>{eng.name}</option>)}
        </select>
      </div>

      {/* DESKTOP TABLE */}
      <div className="hidden md:block rounded-lg border overflow-hidden bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
        <div className="overflow-y-auto max-h-[calc(100vh-320px)]">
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
                <tr><td colSpan="4" className="px-6 py-12 text-center text-gray-500">No closed jobs found.</td></tr>
              ) : (
                filteredTickets.map(t => {
                  const engineer = engineers.find(e => e.id === t.assigned_technician_id);
                  return (
                    <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">{t.title}</td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400">{t.region}</td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400">{engineer ? engineer.name : 'Unknown'}</td>
                      <td className="px-6 py-4 text-gray-500 text-xs">{t.resolved_at ? new Date(t.resolved_at).toLocaleString() : 'N/A'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MOBILE CARDS */}
      <div className="md:hidden flex flex-col gap-3 max-h-[calc(100vh-280px)] overflow-y-auto">
        {filteredTickets.length === 0 ? (
          <div className="text-center py-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
            <CheckCircle size={48} className="mx-auto mb-3 text-gray-400" />
            <p className="text-sm text-gray-500">No closed jobs found.</p>
          </div>
        ) : (
          filteredTickets.map(t => {
            const engineer = engineers.find(e => e.id === t.assigned_technician_id);
            return (
              <div key={t.id} className="p-4 rounded-xl border shadow-sm bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">RESOLVED</span>
                  <span className="text-[10px] text-gray-500">{t.resolved_at ? new Date(t.resolved_at).toLocaleDateString() : 'N/A'}</span>
                </div>
                <h3 className="font-bold text-sm mb-2 line-clamp-2 text-gray-900 dark:text-white">{t.title}</h3>
                <div className="space-y-1 text-xs text-gray-500">
                  <p><span className="font-semibold">Region:</span> {t.region}</p>
                  <p><span className="font-semibold">Closed by:</span> {engineer ? engineer.name : 'Unknown'}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Layout>
  );
}
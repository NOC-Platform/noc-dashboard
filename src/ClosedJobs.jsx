import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';
import { Search, Filter } from 'lucide-react';

export default function ClosedJobs() {
  const [tickets, setTickets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [engineerFilter, setEngineerFilter] = useState('all');
  const [engineers, setEngineers] = useState([]);
  
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');
  const isDark = document.documentElement.classList.contains('dark');

  useEffect(() => {
    const fetchData = async () => {
      const ticketsRes = await axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${token}` } });
      const techsRes = await axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } });
      
      // Filter only resolved or closed tickets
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
      <div className="mb-8">
        <h1 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Closed Jobs</h1>
        <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>Review all resolved tickets by engineer and region.</p>
      </div>

      {/* FILTERS BAR */}
      <div className={`p-4 rounded-lg border mb-6 flex flex-col md:flex-row gap-4 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
          <input 
            type="text" 
            placeholder="Search by ticket title..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full pl-10 pr-4 py-2 rounded border ${isDark ? 'bg-gray-900 border-gray-600 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'}`}
          />
        </div>
        
        <select 
          value={regionFilter} 
          onChange={(e) => setRegionFilter(e.target.value)}
          className={`px-4 py-2 rounded border ${isDark ? 'bg-gray-900 border-gray-600 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'}`}
        >
          <option value="all">All Regions</option>
          <option value="Greater Accra">Greater Accra</option>
          <option value="Ashanti">Ashanti</option>
          <option value="Western">Western</option>
          <option value="Northern">Northern</option>
          {/* Add the rest of the 16 regions */}
        </select>

        <select 
          value={engineerFilter} 
          onChange={(e) => setEngineerFilter(e.target.value)}
          className={`px-4 py-2 rounded border ${isDark ? 'bg-gray-900 border-gray-600 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'}`}
        >
          <option value="all">All Engineers</option>
          {engineers.map(eng => (
            <option key={eng.id} value={eng.id}>{eng.name}</option>
          ))}
        </select>
      </div>

      {/* TABLE */}
      <div className={`rounded-lg border overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <table className="w-full text-left text-sm">
          <thead className={`border-b uppercase text-xs ${isDark ? 'bg-gray-900 border-gray-700 text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
            <tr>
              <th className="px-6 py-4">Ticket</th>
              <th className="px-6 py-4">Region</th>
              <th className="px-6 py-4">Closed By</th>
              <th className="px-6 py-4">Resolved At</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-200'}`}>
            {filteredTickets.map(t => {
              const engineer = engineers.find(e => e.id === t.assigned_technician_id);
              return (
                <tr key={t.id} className={isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                  <td className="px-6 py-4 font-medium">{t.title}</td>
                  <td className="px-6 py-4">{t.region}</td>
                  <td className="px-6 py-4">{engineer ? engineer.name : 'Unknown'}</td>
                  <td className="px-6 py-4 text-gray-400">{t.resolved_at ? new Date(t.resolved_at).toLocaleString() : 'N/A'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
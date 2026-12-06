import { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Filter } from 'lucide-react';

const ALL_REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern',
  'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah',
  'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'
];

const ALL_SPECIALTIES = [
  'fiber', 'routing', 'wireless', 'general', 'security',
  'datacenter', 'power', 'transmission', 'customer_premises', 'noc'
];

export default function DispatcherEngineers() {
  const [engineers, setEngineers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchEngineers = async () => {
      try {
        const res = await axios.get(`${API_URL}/technicians/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setEngineers(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchEngineers();
  }, [token]);

  const filteredEngineers = engineers.filter(eng => {
    if (searchTerm && !(
      eng.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      eng.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      eng.region.toLowerCase().includes(searchTerm.toLowerCase())
    )) return false;
    if (regionFilter !== 'all' && eng.region !== regionFilter) return false;
    if (statusFilter !== 'all' && eng.status !== statusFilter) return false;
    if (specialtyFilter !== 'all' && eng.specialty?.toLowerCase() !== specialtyFilter) return false;
    return true;
  });

  return (
    <div className="flex flex-col h-[calc(100vh-130px)]">
      <div className="mb-4 shrink-0">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Engineer Directory</h1>
        <p className="text-gray-500 dark:text-gray-400">View all field engineers in your team.</p>
      </div>

      <div className="rounded-lg border overflow-hidden bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 flex flex-col flex-1 min-h-0">
        {/* Filters Bar */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row gap-2 shrink-0">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
            <input
              type="text"
              placeholder="Search engineers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border rounded pl-10 pr-4 py-2 text-sm outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
            />
          </div>
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-3 py-2 rounded border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
          >
            <option value="all">All Regions</option>
            {ALL_REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
          >
            <option value="all">All Status</option>
            <option value="available">Available</option>
            <option value="on_job">On Job</option>
            <option value="offline">Offline</option>
          </select>
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            className="px-3 py-2 rounded border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
          >
            <option value="all">All Specialties</option>
            {ALL_SPECIALTIES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>

        {/* Scrollable Table */}
        <div className="overflow-auto flex-1 min-h-0">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 uppercase text-xs bg-gray-50 text-gray-500 dark:bg-gray-900 dark:text-gray-400">
              <tr>
                <th className="px-6 py-3">Engineer</th>
                <th className="px-6 py-3">Contact</th>
                <th className="px-6 py-3">Region</th>
                <th className="px-6 py-3">Specialty</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredEngineers.map(eng => (
                <tr key={eng.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900 dark:text-white">{eng.name}</div>
                    <div className="text-xs text-gray-500">{eng.email}</div>
                  </td>
                  <td className="px-6 py-4 text-gray-900 dark:text-white">
                    {eng.primary_phone}
                    {eng.secondary_phone && <span className="text-gray-500"> / {eng.secondary_phone}</span>}
                  </td>
                  <td className="px-6 py-4 text-gray-600 dark:text-gray-400">{eng.region}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                      {eng.specialty}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${eng.status === 'available' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                      {eng.status === 'available' ? 'AVAILABLE' : eng.status === 'on_job' ? 'ON JOB' : 'OFFLINE'}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredEngineers.length === 0 && (
                <tr><td colSpan="5" className="text-center py-12 text-gray-500">No engineers match the filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
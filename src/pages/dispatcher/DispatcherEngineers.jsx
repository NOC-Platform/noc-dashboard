import { useState, useEffect } from 'react';
import axios from 'axios';
import DispatcherLayout from '../../layouts/DispatcherLayout';
import { Search } from 'lucide-react';

export default function DispatcherEngineers() {
  const [engineers, setEngineers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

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

  const filteredEngineers = engineers.filter(eng =>
    eng.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    eng.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    eng.region.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DispatcherLayout>
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Engineer Directory</h1>
        <p className="text-gray-500 dark:text-gray-400">View all field engineers in your team.</p>
      </div>

      <div className="rounded-lg border overflow-hidden bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
            <input
              type="text"
              placeholder="Search engineers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border rounded pl-10 pr-4 py-2 text-sm outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
            />
          </div>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="uppercase text-xs bg-gray-50 text-gray-500 dark:bg-gray-900 dark:text-gray-400">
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
              <tr><td colSpan="5" className="text-center py-12 text-gray-500">No engineers found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </DispatcherLayout>
  );
}
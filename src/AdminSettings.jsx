import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus, Search, CheckCircle, Trash2, Power, PowerOff } from 'lucide-react';
import Layout from './Layout';

export default function AdminSettings() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [region, setRegion] = useState('Greater Accra');
  const [primaryPhone, setPrimaryPhone] = useState('');
  const [secondaryPhone, setSecondaryPhone] = useState('');
  const [specialty, setSpecialty] = useState('fiber');

  const [engineers, setEngineers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const fetchEngineers = async () => {
    try {
      const res = await axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } });
      setEngineers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchEngineers(); }, []);

  const handleAddEngineer = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      await axios.post(`${API_URL}/technicians/`,
        { name, email, region, primary_phone: primaryPhone, secondary_phone: secondaryPhone, specialty },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage(`Successfully added ${name}!`);
      setName(''); setEmail(''); setPrimaryPhone(''); setSecondaryPhone('');
      fetchEngineers();
    } catch (err) {
      setMessage('Failed to add engineer. Check console.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === 'offline' ? 'available' : 'offline';
    try {
      await axios.put(`${API_URL}/technicians/${id}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchEngineers();
    } catch (err) {
      alert("Failed to update status");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure? This will permanently delete this engineer.")) return;
    try {
      await axios.delete(`${API_URL}/technicians/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchEngineers();
    } catch (err) {
      alert("Failed to delete engineer. They may have assigned tickets.");
    }
  };

  const filteredEngineers = engineers.filter(eng =>
    eng.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    eng.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    eng.region.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout role="admin">
      <div className="max-w-7xl mx-auto">
        <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white mb-6 transition-colors">
          <ArrowLeft size={16} /> Back to Dashboard
        </button>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Manage Engineers</h1>
            <p className="text-gray-500 dark:text-gray-400">Add, search, and manage your field operations team.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* LEFT: ADD ENGINEER FORM */}
          <div className="lg:col-span-1 p-6 rounded-lg border h-fit shadow-lg bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
              <UserPlus size={20} /> Add New Engineer
            </h2>

            {message && (
              <div className={`p-3 rounded mb-4 text-sm flex items-center gap-2 ${
                message.includes('Success')
                  ? 'bg-green-100 dark:bg-green-900/30 border border-green-500 text-green-700 dark:text-green-300'
                  : 'bg-red-100 dark:bg-red-900/30 border border-red-500 text-red-700 dark:text-red-300'
              }`}>
                {message.includes('Success') && <CheckCircle size={16} />} {message}
              </div>
            )}

            <form onSubmit={handleAddEngineer} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Full Name</label>
                <input type="text" required placeholder="e.g. Kojo Mensah" value={name} onChange={(e) => setName(e.target.value)} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Email Address</label>
                <input type="email" required placeholder="kojo@isp.com" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Region</label>
                <select value={region} onChange={(e) => setRegion(e.target.value)} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500">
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
              <div>
                <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Primary Phone</label>
                <input type="text" required placeholder="+233 24 000 0000" value={primaryPhone} onChange={(e) => setPrimaryPhone(e.target.value)} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Secondary Phone (Optional)</label>
                <input type="text" placeholder="+233 20 000 0000" value={secondaryPhone} onChange={(e) => setSecondaryPhone(e.target.value)} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Specialty</label>
                <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500">
                  <option value="fiber">Fiber & FTTH</option>
                  <option value="routing">Routing & Switching</option>
                  <option value="wireless">Wireless & WISP</option>
                  <option value="general">General Support</option>
                  <option value="security">Network Security & Firewalls</option>
                  <option value="datacenter">Data Center Operations</option>
                  <option value="power">Power & Backup Systems</option>
                  <option value="transmission">Transmission & Microwave</option>
                  <option value="customer_premises">Customer Premises (CPE)</option>
                  <option value="noc">NOC & Monitoring</option>
                </select>
              </div>
              <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 rounded font-bold transition-colors disabled:opacity-50 mt-2">
                {loading ? 'Saving...' : 'Save Engineer'}
              </button>
            </form>
          </div>

          {/* RIGHT: ENGINEER DIRECTORY */}
          <div className="lg:col-span-2 rounded-lg border shadow-lg overflow-hidden flex flex-col bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row justify-between items-center gap-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Engineer Directory ({engineers.length})</h2>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
                <input
                  type="text"
                  placeholder="Search name, email, region..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full border rounded pl-10 pr-4 py-2 text-sm outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
                />
              </div>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-sm">
                <thead className="uppercase text-xs bg-gray-50 text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                  <tr>
                    <th className="px-6 py-3">Engineer</th>
                    <th className="px-6 py-3">Contact & Region</th>
                    <th className="px-6 py-3">Specialty</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredEngineers.map(eng => (
                    <tr key={eng.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900 dark:text-white">{eng.name}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{eng.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-gray-900 dark:text-white">{eng.primary_phone} {eng.secondary_phone && <span className="text-gray-500">/ {eng.secondary_phone}</span>}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{eng.region}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                          {eng.specialty}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${eng.status === 'available' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                          {eng.status === 'available' ? 'ACTIVE' : 'SUSPENDED'}
                        </span>
                      </td>
                      <td className="px-6 py-4 flex justify-end gap-2">
                        <button
                          onClick={() => handleToggleStatus(eng.id, eng.status)}
                          title={eng.status === 'available' ? 'Suspend Engineer' : 'Activate Engineer'}
                          className={`p-1.5 rounded border transition-colors ${eng.status === 'available' ? 'border-orange-500/50 text-orange-500 hover:bg-orange-500/10' : 'border-green-500/50 text-green-500 hover:bg-green-500/10'}`}
                        >
                          {eng.status === 'available' ? <PowerOff size={16} /> : <Power size={16} />}
                        </button>
                        <button
                          onClick={() => handleDelete(eng.id)}
                          title="Delete Engineer"
                          className="p-1.5 rounded border border-red-500/50 text-red-500 hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredEngineers.length === 0 && (
                    <tr>
                      <td colSpan="5" className="text-center py-12 text-gray-500">
                        No engineers found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
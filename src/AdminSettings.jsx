import { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus, Search, CheckCircle, Trash2, Power, PowerOff, Edit, X, AlertCircle } from 'lucide-react';
import { useTerminology } from './TerminologyContext'; // ADDED TERMINOLOGY

export default function AdminSettings() {
  const { t, tp } = useTerminology(); // USE HOOK
  const [engineers, setEngineers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Added 'password' to the form state
  const [form, setForm] = useState({
    name: '', email: '', password: '', region: 'Greater Accra', primary_phone: '', secondary_phone: '', specialty: 'fiber'
  });

  const navigate = useNavigate();
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');
  
  const messageTimer = useRef(null);

  const fetchEngineers = async () => {
    try {
      const res = await axios.get(`${API_URL}/technicians/`, { headers: { Authorization: `Bearer ${token}` } });
      setEngineers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchEngineers(); }, []);

  useEffect(() => {
    return () => {
      if (messageTimer.current) clearTimeout(messageTimer.current);
    };
  }, []);

  const showMessage = (type, text) => {
    if (messageTimer.current) clearTimeout(messageTimer.current);
    setMessage({ type, text });
    messageTimer.current = setTimeout(() => {
      setMessage({ type: '', text: '' });
    }, 5000);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ name: '', email: '', password: '', region: 'Greater Accra', primary_phone: '', secondary_phone: '', specialty: 'fiber' });
    setShowModal(true);
  };

  const openEditModal = (eng) => {
    setEditingId(eng.id);
    let cleanRegion = eng.region ? eng.region.replace(' Region', '').trim() : 'Greater Accra';
    if (cleanRegion === 'Unknown') cleanRegion = 'Greater Accra';

    setForm({
      name: eng.name || '',
      email: eng.email || '',
      password: '', // Leave password blank when editing
      region: cleanRegion,
      primary_phone: eng.primary_phone || '',
      secondary_phone: eng.secondary_phone || '',
      specialty: eng.specialty ? eng.specialty.toLowerCase() : 'fiber'
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    if (messageTimer.current) clearTimeout(messageTimer.current);
    setMessage({ type: '', text: '' });

    try {
      let cleanRegion = form.region.replace(' Region', '').trim();
      if (!cleanRegion || cleanRegion === 'Unknown') cleanRegion = 'Greater Accra';

      const payload = {
        ...form,
        region: cleanRegion
      };

      if (editingId) {
        // Don't send password on edit
        delete payload.password;
        await axios.put(`${API_URL}/technicians/${editingId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        showMessage('success', `${t('engineers', 'Engineer')} updated successfully!`);
      } else {
        await axios.post(`${API_URL}/technicians/`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        showMessage('success', `${t('engineers', 'Engineer')} added successfully! They can now log in with their email and password.`);
      }
      
      setShowModal(false);
      
      if (editingId) {
        setEngineers(prev => prev.map(e => e.id === editingId ? { ...e, ...payload } : e));
      }
      
      fetchEngineers();

    } catch (err) {
      let errorMsg = `Failed to save ${t('engineers', 'engineer').toLowerCase()}.`;
      const detail = err.response?.data?.detail;

      if (typeof detail === 'string') {
        errorMsg = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        errorMsg = detail[0].msg || JSON.stringify(detail[0]);
      }

      showMessage('error', errorMsg);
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
    if (!window.confirm(`Are you sure? This will permanently delete this ${t('engineers', 'engineer').toLowerCase()} and their login account.`)) return;
    try {
      await axios.delete(`${API_URL}/technicians/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchEngineers();
    } catch (err) {
      alert(`Failed to delete ${t('engineers', 'engineer').toLowerCase()}. They may have assigned tickets.`);
    }
  };

  const filteredEngineers = useMemo(() => {
    return engineers
      .filter(eng =>
        eng.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        eng.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        eng.region.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [engineers, searchTerm]);

  return (
    <div className="max-w-7xl mx-auto">
      <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white mb-6 transition-colors">
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Manage {tp('engineers')}</h1>
          <p className="text-gray-500 dark:text-gray-400">Add, search, and manage your field operations team.</p>
        </div>
        <button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2">
          <UserPlus size={16} /> Add {t('engineers', 'Engineer')}
        </button>
      </div>

      {message.text && (
        <div className={`mb-4 p-3 rounded-lg flex items-center gap-2 ${message.type === 'success' ? 'bg-green-100 dark:bg-green-900/30 border border-green-500 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 border border-red-500 text-red-700 dark:text-red-300'}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {message.text}
        </div>
      )}

      <div className="rounded-lg border shadow-lg overflow-hidden flex flex-col bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row justify-between items-center gap-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('engineers', 'Engineer')} Directory ({engineers.length})</h2>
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
                <th className="px-6 py-3">{t('engineers', 'Engineer')}</th>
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
                    <button onClick={() => openEditModal(eng)} className="p-1.5 rounded border border-blue-500/50 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Edit">
                      <Edit size={16} />
                    </button>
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
                    No {t('engineers', 'engineers').toLowerCase()} found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                {editingId ? `Edit ${t('engineers', 'Engineer')}` : `Add New ${t('engineers', 'Engineer')}`}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Full Name</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Email Address</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500" />
              </div>
              
              {/* Password field (Only shows when creating) */}
              {!editingId && (
                <div>
                  <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Login Password</label>
                  <input 
                    type="text" 
                    required 
                    value={form.password} 
                    onChange={(e) => setForm({ ...form, password: e.target.value })} 
                    placeholder="Set a password for the engineer"
                    className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500" 
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Region</label>
                  <select value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500">
                    {["Ahafo", "Ashanti", "Bono", "Bono East", "Central", "Eastern", "Greater Accra", "North East", "Northern", "Oti", "Savannah", "Upper East", "Upper West", "Volta", "Western", "Western North"].map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Specialty</label>
                  <select value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500">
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
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Primary Phone</label>
                <input type="text" required value={form.primary_phone} onChange={(e) => setForm({ ...form, primary_phone: e.target.value })} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 uppercase tracking-wide text-gray-600 dark:text-gray-400">Secondary Phone (Optional)</label>
                <input type="text" value={form.secondary_phone} onChange={(e) => setForm({ ...form, secondary_phone: e.target.value })} className="w-full border rounded p-2 outline-none bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white focus:border-blue-500" />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-50">
                  {loading ? 'Saving...' : (editingId ? 'Save Changes' : `Create ${t('engineers', 'Engineer')}`)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
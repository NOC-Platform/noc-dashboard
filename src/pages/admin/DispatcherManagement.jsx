import { useState, useEffect } from 'react';
import axios from 'axios';
import { UserPlus, Search, Power, PowerOff, Trash2, Edit } from 'lucide-react';

export default function DispatcherManagement() {
  const [dispatchers, setDispatchers] = useState([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' });

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const fetchDispatchers = async () => {
    try {
      const res = await axios.get(`${API_URL}/dispatchers/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDispatchers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDispatchers();
    const interval = setInterval(fetchDispatchers, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/dispatchers/`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessage({ type: 'success', text: 'Dispatcher created!' });
      setForm({ full_name: '', email: '', phone: '', password: '' });
      setShowForm(false);
      fetchDispatchers();
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed' });
    }
  };

  const handleToggle = async (id, isActive) => {
    try {
      await axios.put(`${API_URL}/dispatchers/${id}`, { is_active: !isActive }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchDispatchers();
    } catch (err) {
      alert('Failed to toggle');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this dispatcher permanently?')) return;
    try {
      await axios.delete(`${API_URL}/dispatchers/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchDispatchers();
    } catch (err) {
      alert('Failed to delete');
    }
  };

  const filtered = dispatchers.filter(d =>
    d.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    d.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Dispatcher Management</h1>
          <p className="text-gray-500 dark:text-gray-400">Create, edit, suspend, or delete dispatcher accounts.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2">
          <UserPlus size={16} /> {showForm ? 'Cancel' : 'Add Dispatcher'}
        </button>
      </div>

      {message.text && (
        <div className={`mb-4 p-3 rounded-lg ${message.type === 'success' ? 'bg-green-100 dark:bg-green-900/30 border border-green-500 text-green-700' : 'bg-red-100 border border-red-500 text-red-700'}`}>
          {message.text}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 p-6 rounded-lg border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">New Dispatcher</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" required placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
            <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
            <input type="text" required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
            <input type="password" required placeholder="Temporary Password (min 8 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
          </div>
          <button type="submit" className="mt-4 bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-bold">Create Dispatcher</button>
        </form>
      )}

      <div className="rounded-lg border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
            <input type="text" placeholder="Search dispatchers..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded border text-sm bg-gray-50 border-gray-300 dark:bg-gray-900 dark:border-gray-600 dark:text-white" />
          </div>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="uppercase text-xs bg-gray-50 dark:bg-gray-900 text-gray-500">
            <tr>
              <th className="px-6 py-3">Dispatcher</th>
              <th className="px-6 py-3">Contact</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filtered.map(d => (
              <tr key={d.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                <td className="px-6 py-4">
                  <div className="font-bold text-gray-900 dark:text-white">{d.full_name}</div>
                  <div className="text-xs text-gray-500">{d.email}</div>
                </td>
                <td className="px-6 py-4 text-gray-600 dark:text-gray-400">{d.phone || 'N/A'}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-xs font-bold ${d.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                    {d.is_active ? 'ACTIVE' : 'SUSPENDED'}
                  </span>
                </td>
                <td className="px-6 py-4 flex justify-end gap-2">
                  <button onClick={() => handleToggle(d.id, d.is_active)} className={`p-1.5 rounded border ${d.is_active ? 'border-orange-500/50 text-orange-500' : 'border-green-500/50 text-green-500'}`}>
                    {d.is_active ? <PowerOff size={16} /> : <Power size={16} />}
                  </button>
                  <button onClick={() => handleDelete(d.id)} className="p-1.5 rounded border border-red-500/50 text-red-500">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan="4" className="text-center py-12 text-gray-500">No dispatchers yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
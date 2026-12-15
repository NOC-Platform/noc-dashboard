import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { UserPlus, Search, Power, PowerOff, Trash2, Edit, X, CheckCircle, AlertCircle, Lock } from 'lucide-react';
import { useTerminology } from '../../TerminologyContext';

export default function DispatcherManagement() {
  const { t, tp } = useTerminology();
  const [dispatchers, setDispatchers] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' });

  // Plan limit state
  const [maxUsers, setMaxUsers] = useState(null); // null = no limit known yet
  const [planName, setPlanName] = useState('');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const messageTimer = useRef(null);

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

  const fetchPlan = async () => {
    try {
      const res = await axios.get(`${API_URL}/tenants/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const plan = res.data.subscription_plan;
      if (plan) {
        setMaxUsers(plan.max_users);
        setPlanName(plan.name);
      }
    } catch (err) {
      console.error('Failed to fetch plan:', err);
    }
  };

  useEffect(() => {
    fetchDispatchers();
    fetchPlan();
    const interval = setInterval(fetchDispatchers, 5000);
    return () => clearInterval(interval);
  }, []);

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

  const atLimit = maxUsers !== null && maxUsers > 0 && dispatchers.length >= maxUsers;

  const openCreateModal = () => {
    if (atLimit) {
      showMessage('error', `Your ${planName || 'current'} plan allows up to ${maxUsers} ${t('dispatcher', 'dispatcher').toLowerCase()}s. Upgrade to add more.`);
      return;
    }
    setEditingId(null);
    setForm({ full_name: '', email: '', phone: '', password: '' });
    setShowModal(true);
  };

  const openEditModal = (d) => {
    setEditingId(d.id);
    setForm({
      full_name: d.full_name || '',
      email: d.email || '',
      phone: d.phone || '',
      password: '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (messageTimer.current) clearTimeout(messageTimer.current);
    setMessage({ type: '', text: '' });

    try {
      if (editingId) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await axios.put(`${API_URL}/dispatchers/${editingId}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        showMessage('success', `${t('dispatcher', 'Dispatcher')} updated successfully!`);
      } else {
        await axios.post(`${API_URL}/dispatchers/`, form, {
          headers: { Authorization: `Bearer ${token}` },
        });
        showMessage('success', `${t('dispatcher', 'Dispatcher')} created successfully!`);
      }
      setShowModal(false);
      fetchDispatchers();
    } catch (err) {
      let errorMsg = 'Operation failed';
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        errorMsg = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        errorMsg = detail[0].msg || JSON.stringify(detail[0]);
      }
      showMessage('error', errorMsg);
      console.error(err);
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
    if (!window.confirm(`Delete this ${t('dispatcher', 'dispatcher').toLowerCase()} permanently?`)) return;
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
{/*         <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{t('dispatcher', 'Dispatcher')} Management</h1>
          <p className="text-gray-500 dark:text-gray-400">Create, edit, suspend, or delete {t('dispatcher', 'dispatcher').toLowerCase()} accounts.</p>
          {maxUsers !== null && maxUsers > 0 && (
            <p className={`text-xs mt-1 ${atLimit ? 'text-orange-500 font-bold' : 'text-gray-500'}`}>
              {dispatchers.length} / {maxUsers} used on {planName || 'current'} plan
              {atLimit && ' — upgrade to add more'}
            </p>
          )}
          {maxUsers === -1 && (
            <p className="text-xs mt-1 text-emerald-500 font-bold">Unlimited users on {planName}</p>
          )}
        </div> */}
        <button
          onClick={openCreateModal}
          disabled={atLimit}
          title={atLimit ? `Plan limit reached (${maxUsers} users)` : ''}
          className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${
            atLimit
              ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-500 text-white'
          }`}
        >
          {atLimit ? <Lock size={16} /> : <UserPlus size={16} />} Add {t('dispatcher', 'Dispatcher')}
        </button>
      </div>

      {message.text && (
        <div className={`mb-4 p-3 rounded-lg flex items-center gap-2 ${message.type === 'success' ? 'bg-green-100 dark:bg-green-900/30 border border-green-500 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 border border-red-500 text-red-700 dark:text-red-300'}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {message.text}
        </div>
      )}

      <div className="rounded-lg border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
            <input type="text" placeholder={`Search ${tp('dispatcher').toLowerCase()}...`} value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded border text-sm bg-gray-50 border-gray-300 dark:bg-gray-900 dark:border-gray-600 dark:text-white" />
          </div>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="uppercase text-xs bg-gray-50 dark:bg-gray-900 text-gray-500">
            <tr>
              <th className="px-6 py-3">{t('dispatcher', 'Dispatcher')}</th>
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
                  <button onClick={() => openEditModal(d)} className="p-1.5 rounded border border-blue-500/50 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20" title="Edit">
                    <Edit size={16} />
                  </button>
                  <button onClick={() => handleToggle(d.id, d.is_active)} className={`p-1.5 rounded border ${d.is_active ? 'border-orange-500/50 text-orange-500' : 'border-green-500/50 text-green-500'}`} title={d.is_active ? "Suspend" : "Activate"}>
                    {d.is_active ? <PowerOff size={16} /> : <Power size={16} />}
                  </button>
                  <button onClick={() => handleDelete(d.id)} className="p-1.5 rounded border border-red-500/50 text-red-500" title="Delete">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan="4" className="text-center py-12 text-gray-500">No {tp('dispatcher').toLowerCase()} yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                {editingId ? `Edit ${t('dispatcher', 'Dispatcher')}` : `Add New ${t('dispatcher', 'Dispatcher')}`}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                <input type="text" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
                <input type="text" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {editingId ? 'New Password (leave blank to keep)' : 'Temporary Password'}
                </label>
                <input type="password" required={!editingId} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white" />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium">
                  Cancel
                </button>
                <button type="submit" className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold">
                  {editingId ? 'Save Changes' : `Create ${t('dispatcher', 'Dispatcher')}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
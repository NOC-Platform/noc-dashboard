import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';
import { Building, MapPin, User, Plus } from 'lucide-react';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get(`${API_URL}/customers/`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
        setCustomers(res.data);
      } catch (err) {
        console.log("No customers endpoint yet. Showing empty state.");
      }
    };
    fetch();
  }, []);

  return (
    <Layout role="admin">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Customer Directory</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage your enterprise clients and SLA tiers.</p>
        </div>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 shadow-sm">
          <Plus size={16} /> Add Customer
        </button>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <div className="flex items-center gap-3 mb-2 text-gray-500">
            <Building size={20} /> <p className="text-sm font-semibold">Total Customers</p>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{customers.length}</p>
        </div>
        <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <div className="flex items-center gap-3 mb-2 text-gray-500">
            <User size={20} /> <p className="text-sm font-semibold">Enterprise Tier</p>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{customers.filter(c => c.tier === 'enterprise').length}</p>
        </div>
        <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <div className="flex items-center gap-3 mb-2 text-gray-500">
            <MapPin size={20} /> <p className="text-sm font-semibold">Regions Covered</p>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{new Set(customers.map(c => c.region)).size}</p>
        </div>
      </div>

      {/* EMPTY STATE */}
      <div className="p-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 text-center shadow-sm">
        <Building size={48} className="mx-auto mb-4 text-gray-400" />
        <h2 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">No customers yet</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">Your customer directory is empty. Add your first enterprise customer to start tracking their SLA.</p>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium">
          Add Your First Customer
        </button>
      </div>
    </Layout>
  );
}
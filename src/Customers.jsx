import { useState, useEffect } from 'react';
import axios from 'axios';
import { Building, MapPin, User, Plus } from 'lucide-react';
import { useTerminology } from './TerminologyContext'; // INITIALIZE TRANSLATION

export default function Customers() {
  const { t, tp } = useTerminology(); // USE HOOK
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
    <div>
      <div className="mb-4 md:mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
{/*         <div>
          <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">{t('customers', 'Customers')} Directory</h1>
          <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">Manage your enterprise {t('customers', 'clients')} and SLA tiers.</p>
        </div> */}
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-3 md:px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 shadow-sm">
          <Plus size={16} /> Add {t('customers', 'Customer')}
        </button>
      </div>

      {/* STATS - 2x2 on mobile, 3 columns on desktop */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 mb-6 md:mb-8">
        <div className="p-3 md:p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <div className="flex items-center gap-2 md:gap-3 mb-1 md:mb-2 text-gray-500">
            <Building size={16} className="md:w-5 md:h-5" /> <p className="text-xs md:text-sm font-semibold">Total {tp('customers')}</p>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{customers.length}</p>
        </div>
        <div className="p-3 md:p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <div className="flex items-center gap-2 md:gap-3 mb-1 md:mb-2 text-gray-500">
            <User size={16} className="md:w-5 md:h-5" /> <p className="text-xs md:text-sm font-semibold">Enterprise</p>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{customers.filter(c => c.tier === 'enterprise').length}</p>
        </div>
        <div className="p-3 md:p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm col-span-2 md:col-span-1">
          <div className="flex items-center gap-2 md:gap-3 mb-1 md:mb-2 text-gray-500">
            <MapPin size={16} className="md:w-5 md:h-5" /> <p className="text-xs md:text-sm font-semibold">Regions Covered</p>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{new Set(customers.map(c => c.region)).size}</p>
        </div>
      </div>

      {/* EMPTY STATE */}
      <div className="p-8 md:p-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 text-center shadow-sm">
        <Building size={40} className="mx-auto mb-4 text-gray-400 md:w-12 md:h-12" />
        <h2 className="text-lg md:text-xl font-bold mb-2 text-gray-900 dark:text-white">No {tp('customers').toLowerCase()} yet</h2>
        <p className="text-sm md:text-base text-gray-500 dark:text-gray-400 mb-6">Your {t('customers', 'customer')} directory is empty. Add your first enterprise {t('customers', 'customer')} to start tracking their SLA.</p>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 md:px-6 py-2 rounded-lg text-sm md:text-base font-medium">
          Add Your First {t('customers', 'Customer')}
        </button>
      </div>
    </div>
  );
}
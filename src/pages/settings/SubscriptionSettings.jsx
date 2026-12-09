import { useState, useEffect } from 'react';
import axios from 'axios';
import { CreditCard } from 'lucide-react';
import { useTheme } from '../../ThemeContext';

export default function SubscriptionSettings() {
  const { isDark } = useTheme();
  const token = localStorage.getItem('token');
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  const handleUpgrade = async (tier) => {
    try {
      const res = await axios.post(`${API_URL}/payments/initialize`, { tier }, { headers: { Authorization: `Bearer ${token}` } });
      window.location.href = res.data.authorization_url;
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to start checkout.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Subscription Plan</h1>
        <p className="text-gray-500 dark:text-gray-400">Choose a plan that fits your ISP's size.</p>
      </div>

      <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white"><CreditCard size={20} /> Available Plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { name: 'Starter', price: '199', features: ['5 Users', '1 Integration', 'Basic Analytics'] },
            { name: 'Growth', price: '499', features: ['20 Users', '3 Integrations', 'Advanced SLAs'] },
            { name: 'Enterprise', price: '999', features: ['Unlimited', 'Unlimited', 'Priority Support'] }
          ].map(plan => (
            <div key={plan.name} className="p-4 rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800 shadow-sm">
              <h3 className="font-bold text-lg text-gray-900 dark:text-white">{plan.name}</h3>
              <p className="text-2xl font-black my-2 text-gray-900 dark:text-white">${plan.price}<span className="text-sm font-normal text-gray-500">/mo</span></p>
              <ul className="text-xs space-y-1 mb-4 text-gray-500 dark:text-gray-400">{plan.features.map(f => <li key={f}>✓ {f}</li>)}</ul>
              <button onClick={() => handleUpgrade(plan.name.toLowerCase())} className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-sm transition-colors">Upgrade</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
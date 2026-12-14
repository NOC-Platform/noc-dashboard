import { useState, useEffect } from 'react';
import axios from 'axios';
import { CreditCard, Clock, CheckCircle, AlertCircle, Send } from 'lucide-react';
import { useTheme } from '../../ThemeContext';

export default function SubscriptionSettings() {
  const { isDark } = useTheme();
  const token = localStorage.getItem('token');
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  const [plans, setPlans] = useState([]);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [pendingRequest, setPendingRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [requesting, setRequesting] = useState(null);

  const fetchAll = async () => {
    try {
      const [plansRes, meRes, reqRes] = await Promise.all([
        axios.get(`${API_URL}/super-admin/public/subscription-plans`),
        axios.get(`${API_URL}/tenants/me`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/tenants/plan-change-request`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: null })),
      ]);
      setPlans(plansRes.data || []);
      setCurrentPlan(meRes.data.subscription_plan);
      setPendingRequest(reqRes.data);
    } catch (err) {
      console.error('Failed to load:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleRequestChange = async (plan) => {
    if (!plan) return;
    if (currentPlan?.key === plan.key) {
      setMessage({ type: 'error', text: 'You are already on this plan.' });
      setTimeout(() => setMessage({ type: '', text: '' }), 4000);
      return;
    }
    const reason = window.prompt(`Why do you want to switch to ${plan.name}?`, '');
    if (reason === null) return; // user cancelled

    setRequesting(plan.key);
    try {
      await axios.post(
        `${API_URL}/tenants/plan-change-request`,
        { requested_tier: plan.key, reason: reason || null },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage({ type: 'success', text: `Request submitted! The platform admin will review it shortly.` });
      await fetchAll();
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to submit request.' });
      setTimeout(() => setMessage({ type: '', text: '' }), 4000);
    } finally {
      setRequesting(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading subscription plans...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Subscription Plan</h1>
        <p className="text-gray-500 dark:text-gray-400">Choose a plan that fits your organization.</p>
      </div>

      {currentPlan && (
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-indigo-900/20 border-indigo-500/30' : 'bg-indigo-50 border-indigo-200'}`}>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-xs font-bold uppercase text-indigo-500 tracking-wider">Current Plan</p>
              <p className={`text-lg font-bold mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>{currentPlan.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {currentPlan.max_users === -1 ? 'Unlimited users' : `Up to ${currentPlan.max_users} users`} · {' '}
                {currentPlan.max_integrations === -1 ? 'Unlimited integrations' : `${currentPlan.max_integrations} integration${currentPlan.max_integrations === 1 ? '' : 's'}`}
              </p>
            </div>
            <p className="text-2xl font-bold text-indigo-500">${currentPlan.price}<span className="text-xs font-normal text-slate-500">/mo</span></p>
          </div>
        </div>
      )}

      {pendingRequest && (
        <div className={`p-4 rounded-xl border flex items-start gap-3 ${isDark ? 'bg-amber-500/10 border-amber-500/30' : 'bg-amber-50 border-amber-200'}`}>
          <Clock size={18} className="text-amber-500 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>Plan change pending</p>
            <p className="text-xs text-slate-500 mt-1">
              You have requested to switch from <strong>{pendingRequest.current_tier}</strong> to <strong>{pendingRequest.requested_tier}</strong>.
              The platform admin will review it shortly. You'll see the change after approval.
            </p>
          </div>
        </div>
      )}

      {message.text && (
        <div className={`p-4 rounded-lg border flex items-center gap-2 ${message.type === 'success' ? 'bg-green-100 border-green-500 text-green-700' : 'bg-red-100 border-red-500 text-red-700'}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {message.text}
        </div>
      )}

      <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
          <CreditCard size={20} /> Available Plans
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map(plan => {
            const isCurrent = currentPlan?.key === plan.key;
            const isPending = pendingRequest?.requested_tier === plan.key;
            const isRequesting = requesting === plan.key;

            return (
              <div
                key={plan.key}
                className={`p-4 rounded-xl border shadow-sm ${
                  isCurrent
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 dark:border-indigo-400'
                    : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white">{plan.name}</h3>
                  {isCurrent && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500 text-white uppercase tracking-wider">
                      Current
                    </span>
                  )}
                </div>
                <p className="text-2xl font-black my-2 text-gray-900 dark:text-white">
                  ${plan.price}<span className="text-sm font-normal text-gray-500">/mo</span>
                </p>
                <ul className="text-xs space-y-1 mb-4 text-gray-500 dark:text-gray-400">
                  {(plan.features || []).map((f, i) => <li key={i}>✓ {f}</li>)}
                </ul>
                {isCurrent ? (
                  <button disabled className="w-full py-2 bg-slate-200 dark:bg-slate-700 text-slate-500 rounded-lg font-bold text-sm cursor-not-allowed">
                    Current Plan
                  </button>
                ) : isPending ? (
                  <button disabled className="w-full py-2 bg-amber-500 text-white rounded-lg font-bold text-sm cursor-wait flex items-center justify-center gap-2">
                    <Clock size={14} /> Pending Approval
                  </button>
                ) : pendingRequest ? (
                  <button disabled className="w-full py-2 bg-slate-300 dark:bg-slate-700 text-slate-500 rounded-lg font-bold text-sm cursor-not-allowed">
                    Waiting for review
                  </button>
                ) : (
                  <button
                    onClick={() => handleRequestChange(plan)}
                    disabled={isRequesting}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isRequesting ? 'Sending...' : <><Send size={14} /> Request Change</>}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
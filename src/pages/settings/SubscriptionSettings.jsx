import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { CreditCard, Clock, CheckCircle2, AlertCircle, Send, Check, Users, Plug, X, Loader2, ArrowRight } from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const CARD = 'rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-700/70 dark:bg-gray-800';
const FIELD = 'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200';
const LABEL = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200';
const PRIMARY = 'inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-gray-800';
const GHOST = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-60 dark:text-gray-300 dark:hover:bg-gray-700';

const limitLabel = (value, noun) =>
  value === -1 ? `Unlimited ${noun}s` : `${value ?? '—'} ${noun}${value === 1 ? '' : 's'}`;

export default function SubscriptionSettings() {
  const token = localStorage.getItem('token');

  const [plans, setPlans] = useState([]);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [pendingRequest, setPendingRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  const [requestPlan, setRequestPlan] = useState(null); // plan shown in the dialog
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const flashTimer = useRef();
  const flash = useCallback((type, text) => {
    clearTimeout(flashTimer.current);
    setMessage({ type, text });
    flashTimer.current = setTimeout(() => setMessage(null), 5000);
  }, []);
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  const fetchAll = useCallback(async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [plansRes, meRes, reqRes] = await Promise.all([
        axios.get(`${API_URL}/super-admin/public/subscription-plans`),
        axios.get(`${API_URL}/tenants/me`, { headers }),
        axios.get(`${API_URL}/tenants/plan-change-request`, { headers }).catch(() => ({ data: null })),
      ]);
      setPlans(plansRes.data || []);
      setCurrentPlan(meRes.data.subscription_plan);
      setPendingRequest(reqRes.data);
    } catch (err) {
      console.error('Failed to load:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const closeDialog = useCallback(() => {
    setRequestPlan(null);
    setReason('');
  }, []);

  useEffect(() => {
    if (!requestPlan) return undefined;
    const onKey = (e) => e.key === 'Escape' && !submitting && closeDialog();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestPlan, submitting, closeDialog]);

  const openRequest = (plan) => {
    if (currentPlan?.key === plan.key) return flash('error', 'You are already on this plan.');
    setReason('');
    setRequestPlan(plan);
  };

  const submitRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(
        `${API_URL}/tenants/plan-change-request`,
        { requested_tier: requestPlan.key, reason: reason.trim() || null },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      closeDialog();
      flash('success', 'Request sent. The platform admin will review it shortly.');
      await fetchAll();
    } catch (err) {
      flash('error', err.response?.data?.detail || 'We couldn’t send your request. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const nameOf = (key) => plans.find((p) => p.key === key)?.name || key;

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6" aria-label="Loading">
        <div className="h-36 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800" />
        <div className="grid animate-pulse gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-96 rounded-2xl bg-gray-200 dark:bg-gray-800" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <Toast message={message} onClose={() => setMessage(null)} />

      {/* Current plan */}
      {currentPlan ? (
        <section className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 p-6 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-indigo-100">Your current plan</p>
              <h2 className="mt-1 text-3xl font-bold">{currentPlan.name}</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-sm font-medium">
                  <Users size={15} /> {limitLabel(currentPlan.max_users, 'user')}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-sm font-medium">
                  <Plug size={15} /> {limitLabel(currentPlan.max_integrations, 'integration')}
                </span>
              </div>
            </div>
            <p className="text-4xl font-bold tabular-nums">
              ${currentPlan.price}<span className="text-base font-medium text-indigo-100">/mo</span>
            </p>
          </div>
        </section>
      ) : (
        <section className={`${CARD} flex items-center gap-3 p-6 text-gray-500 dark:text-gray-400`}>
          <CreditCard size={20} /> You don’t have an active plan yet. Pick one below to get started.
        </section>
      )}

      {/* Pending request */}
      {pendingRequest && (
        <section className="flex items-start gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/30 dark:bg-amber-500/10">
          <span className="rounded-xl bg-amber-500/15 p-2.5 text-amber-600 dark:text-amber-400"><Clock size={20} /></span>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-gray-900 dark:text-white">Plan change pending review</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
              <span className="font-semibold">{nameOf(pendingRequest.current_tier)}</span>
              <ArrowRight size={14} className="text-amber-500" />
              <span className="font-semibold">{nameOf(pendingRequest.requested_tier)}</span>
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              The platform admin will review your request shortly. The change takes effect once it’s approved.
            </p>
            {pendingRequest.reason && (
              <p className="mt-2 text-sm italic text-gray-500 dark:text-gray-400">“{pendingRequest.reason}”</p>
            )}
          </div>
        </section>
      )}

      {/* Plans */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Available plans</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Pricing and features are set by the platform administrator.</p>
      </div>

      {plans.length === 0 ? (
        <div className={`${CARD} flex flex-col items-center gap-2 py-14 text-center text-gray-500`}>
          <CreditCard size={36} className="text-gray-300 dark:text-gray-600" />
          <p>No plans are available right now. Contact support for help.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = currentPlan?.key === plan.key;
            const isPending = pendingRequest?.requested_tier === plan.key;
            const direction = !currentPlan || plan.price === currentPlan.price ? 'Request change' : plan.price > currentPlan.price ? 'Request upgrade' : 'Request downgrade';

            const bar = isCurrent
              ? 'from-indigo-500 to-violet-500'
              : isPending
              ? 'from-amber-400 to-orange-500'
              : 'from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600';

            return (
              <article
                key={plan.key}
                className={`${CARD} flex flex-col overflow-hidden ${isCurrent ? 'ring-2 ring-indigo-500' : ''}`}
              >
                <div className={`h-1.5 bg-gradient-to-r ${bar}`} />
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">{plan.name}</h3>
                    {isCurrent && <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">Current</span>}
                    {isPending && <span className="rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">Requested</span>}
                  </div>

                  <p className="mt-3 text-4xl font-bold tabular-nums text-gray-900 dark:text-white">
                    ${plan.price}<span className="text-base font-medium text-gray-500 dark:text-gray-400">/mo</span>
                  </p>

                  <ul className="mt-5 flex-1 space-y-2.5 border-t border-gray-100 pt-5 text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
                    {(plan.features || []).map((f, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><Check size={12} /></span>
                        {f}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6">
                    {isCurrent ? (
                      <button disabled className="w-full cursor-not-allowed rounded-xl bg-gray-100 py-2.5 text-sm font-medium text-gray-400 dark:bg-gray-700 dark:text-gray-500">Your current plan</button>
                    ) : isPending ? (
                      <button disabled className="flex w-full cursor-wait items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-medium text-white"><Clock size={15} /> Pending approval</button>
                    ) : pendingRequest ? (
                      <button disabled className="w-full cursor-not-allowed rounded-xl bg-gray-100 py-2.5 text-sm font-medium text-gray-400 dark:bg-gray-700 dark:text-gray-500">Waiting for review</button>
                    ) : (
                      <button onClick={() => openRequest(plan)} className={`${PRIMARY} w-full`}>
                        <Send size={15} /> {direction}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Request dialog */}
      {requestPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && !submitting && closeDialog()}>
          <div role="dialog" aria-modal="true" aria-labelledby="request-title" className={`${CARD} w-full max-w-md overflow-hidden shadow-2xl`}>
            <div className="h-1.5 bg-gradient-to-r from-indigo-500 to-violet-500" />
            <div className="flex items-start justify-between border-b border-gray-100 p-5 dark:border-gray-700">
              <div>
                <h2 id="request-title" className="text-xl font-bold text-gray-900 dark:text-white">Request a plan change</h2>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">Your request goes to the platform admin for review.</p>
              </div>
              <button onClick={closeDialog} disabled={submitting} aria-label="Close" className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"><X size={18} /></button>
            </div>

            <form onSubmit={submitRequest} className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 p-4 text-sm dark:bg-gray-900/60">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">From</p>
                  <p className="font-semibold text-gray-900 dark:text-white">{currentPlan?.name || 'No plan'}</p>
                </div>
                <ArrowRight size={16} className="text-gray-400" />
                <div className="text-right">
                  <p className="text-xs text-gray-500 dark:text-gray-400">To</p>
                  <p className="font-semibold text-gray-900 dark:text-white">{requestPlan.name} · ${requestPlan.price}/mo</p>
                </div>
              </div>

              <div>
                <label htmlFor="reason" className={LABEL}>Why do you want to switch? <span className="font-normal text-gray-500 dark:text-gray-400">(optional)</span></label>
                <textarea id="reason" rows={4} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder={`Tell us what you need from ${requestPlan.name}.`} className={`${FIELD} resize-none`} />
              </div>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={closeDialog} disabled={submitting} className={GHOST}>Cancel</button>
                <button type="submit" disabled={submitting} className={PRIMARY}>
                  {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
                  {submitting ? 'Sending…' : 'Send request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Toast({ message, onClose }) {
  if (!message) return null;
  const ok = message.type === 'success';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed right-6 top-20 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${
        ok
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950 dark:text-emerald-300'
          : 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-950 dark:text-red-300'
      }`}
    >
      {ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <AlertCircle size={18} className="mt-0.5 shrink-0" />}
      <p className="flex-1">{message.text}</p>
      <button onClick={onClose} aria-label="Dismiss" className="opacity-60 hover:opacity-100"><X size={16} /></button>
    </div>
  );
}

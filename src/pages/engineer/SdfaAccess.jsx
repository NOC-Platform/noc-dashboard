import { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  ArrowLeft, Search, Eye, EyeOff, User, CreditCard, Network,
  Monitor, ShieldAlert, X, Loader2, AlertTriangle, Copy, Check,
  CheckCircle, Info, History, Trash2,
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const RECENT_KEY_BASE = 'sdfa_recent_searches_v1';

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'text-slate-900 dark:text-white';
const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';

const FIELDS = [
  { value: 'broadband_username', label: 'Broadband Username' },
  { value: 'fixed_number', label: 'Fixed Line' },
  { value: 'service_number', label: 'Broadband Phone Number' },
];
const FIELD_LABEL = (v) => FIELDS.find((f) => f.value === v)?.label || v;

const SECTIONS = [
  { key: 'customer', label: 'Customer Information', desc: 'Plan, account, and contact details', Icon: User },
  { key: 'balance', label: 'Balance Info', desc: 'Account balance, data bundle, payments', Icon: CreditCard },
  { key: 'network', label: 'Network Path', desc: 'OLT, DP, modem, and signalling', Icon: Network },
  { key: 'session', label: 'Session Management', desc: 'Active session, IP, NAS', Icon: Monitor },
  { key: 'manage', label: 'Manage Subscriber', desc: 'Suspend, change password, data capture', Icon: ShieldAlert },
];

/* ─── DAILY RECENT SEARCHES HELPERS (expire at 12:00 AM) ─── */
const todayKey = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const isToday = (ts) => {
  if (!ts) return false;
  const d = new Date(ts);
  const n = new Date();
  return (
    d.getFullYear() === n.getFullYear() &&
    d.getMonth() === n.getMonth() &&
    d.getDate() === n.getDate()
  );
};

const loadRecentSearches = (storageKey) => {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(raw)) return [];
    const valid = raw.filter((item) => item && item.query && isToday(item.searchedAt));
    if (valid.length !== raw.length) {
      localStorage.setItem(storageKey, JSON.stringify(valid));
    }
    return valid.slice(0, 5);
  } catch {
    return [];
  }
};

const saveRecentSearches = (storageKey, list) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(list.slice(0, 5)));
  } catch { /* ignore */ }
};

/* ─── COPYABLE ROW ─── */
function CopyableRow({ label, value }) {
  const [copied, setCopied] = useState(false);
  const text = typeof value === 'string' ? value : String(value ?? '');
  const canCopy = text && text !== 'N/A' && text.length < 100;

  const copy = async (e) => {
    e.stopPropagation();
    if (!canCopy) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch { /* ignore */ }
  };

  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60">
      <span className={`text-xs font-medium uppercase tracking-wide ${muted}`}>{label}</span>
      <span className="flex min-w-0 items-center gap-1.5">
        <span className={`truncate text-right text-sm font-semibold ${heading}`}>{value || 'N/A'}</span>
        {canCopy && (
          <button type="button" onClick={copy} aria-label={`Copy ${label}`}
            className={`shrink-0 rounded-md p-1 ${muted} hover:bg-slate-100 dark:hover:bg-slate-700`}>
            {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
          </button>
        )}
      </span>
    </div>
  );
}

/* ─── THEMED TOAST (clean single box — no backdrop glass) ─── */
function Toast({ toast, onClose }) {
  if (!toast) return null;
  const isSuccess = toast.type === 'success';
  const isError = toast.type === 'error';
  const Icon = isSuccess ? CheckCircle : isError ? AlertTriangle : Info;
  const tone = isSuccess
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
    : isError
      ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
      : 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200';

  return (
    <div className="pointer-events-none fixed inset-x-4 top-4 z-[90] mx-auto flex max-w-md justify-center sm:top-6">
      <div
        role="status"
        aria-live="polite"
        onClick={onClose}
        className={`pointer-events-auto flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium shadow-lg ${tone}`}
      >
        <Icon size={17} className="mt-0.5 shrink-0" />
        <span className="min-w-0 flex-1 leading-snug">{toast.text}</span>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          aria-label="Dismiss notification"
          className="shrink-0 rounded p-0.5 opacity-60 transition hover:opacity-100"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

/* ─── THEMED CONFIRM MODAL ─── */
function ConfirmModal({ open, title, body, confirmLabel = 'Confirm', cancelLabel = 'Cancel',
  tone = 'indigo', busy = false, onCancel, onConfirm }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onCancel?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const toneCls = tone === 'danger'
    ? 'bg-rose-600 hover:bg-rose-500'
    : tone === 'success'
      ? 'bg-emerald-600 hover:bg-emerald-500'
      : 'bg-indigo-600 hover:bg-indigo-500';

  const iconTone = tone === 'danger'
    ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'
    : tone === 'success'
      ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300'
      : 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={() => !busy && onCancel?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex gap-3 p-5">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconTone}`}>
            <AlertTriangle size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className={`text-base font-bold ${heading}`}>{title}</h3>
            {body && <p className={`mt-1 text-sm leading-relaxed ${muted}`}>{body}</p>}
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-700 dark:bg-slate-900">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className={`rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 ${focusRing}`}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 ${toneCls} ${focusRing}`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── SECTION CONTAINER (tap anywhere to close) ─── */
function SectionGrid({ title, onBack, children }) {
  return (
    <div
      onClick={onBack}
      className={`${card} cursor-pointer overflow-hidden`}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-700">
        <h2 className={`text-base font-bold ${heading}`}>{title}</h2>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onBack(); }}
          aria-label="Close section"
          className={`rounded-lg p-2 ${muted} hover:bg-slate-100 dark:hover:bg-slate-700 ${focusRing}`}
        >
          <X size={16} />
        </button>
      </div>
      <div
        onClick={(e) => e.stopPropagation()}
        className="grid cursor-default grid-cols-1 gap-3 p-5 sm:grid-cols-2"
      >
        {children}
      </div>
    </div>
  );
}

export default function SdfaAccess() {
  const token = localStorage.getItem('token');

  // Scope recent searches per engineer/user if possible
  const userScope = useMemo(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('user_info_cache') || '{}');
      return (cached.email || cached.id || 'anon').toString().toLowerCase();
    } catch {
      return 'anon';
    }
  }, []);
  const storageKey = `${RECENT_KEY_BASE}_${userScope}`;

  const [field, setField] = useState('broadband_username');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [selected, setSelected] = useState(null);
  const [activeSection, setActiveSection] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [revealPwd, setRevealPwd] = useState(false);
  const [recentSearches, setRecentSearches] = useState(() => loadRecentSearches(storageKey));

  // Change Password modal state
  const [pwdModal, setPwdModal] = useState(false);
  const [pwdCurrent, setPwdCurrent] = useState('');
  const [pwdNew, setPwdNew] = useState('');
  const [pwdConfirm, setPwdConfirm] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');

  // Themed confirm + toast state
  const [confirmState, setConfirmState] = useState(null);
  const [toast, setToast] = useState(null);

  // Re-hydrate recent searches if userScope changes / re-check at mount
  useEffect(() => {
    setRecentSearches(loadRecentSearches(storageKey));
  }, [storageKey]);

  // Midnight expiry check: periodically drop entries that are no longer "today"
  useEffect(() => {
    const prune = () => {
      const current = loadRecentSearches(storageKey);
      setRecentSearches((prev) => {
        if (JSON.stringify(prev) !== JSON.stringify(current)) return current;
        return prev;
      });
    };
    const interval = setInterval(prune, 60_000); // every minute
    const onFocus = () => prune();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [storageKey]);

  const showToast = useCallback((type, text, duration = 3500) => {
    setToast({ type, text });
    if (duration > 0) {
      setTimeout(() => setToast((cur) => (cur && cur.text === text ? null : cur)), duration);
    }
  }, []);

  const askConfirm = useCallback((opts) => {
    setConfirmState({ ...opts, busy: false });
  }, []);

  const runConfirm = async () => {
    if (!confirmState) return;
    setConfirmState((s) => ({ ...s, busy: true }));
    try {
      await confirmState.onConfirm?.();
    } finally {
      setConfirmState(null);
    }
  };

  const recordRecentSearch = useCallback((q, f) => {
    const trimmed = (q || '').trim();
    if (!trimmed) return;
    const entry = { query: trimmed, field: f, searchedAt: new Date().toISOString() };
    setRecentSearches((prev) => {
      const todayOnly = prev.filter((x) => isToday(x.searchedAt));
      const filtered = todayOnly.filter(
        (x) => !(x.query.toLowerCase() === trimmed.toLowerCase() && x.field === f)
      );
      const next = [entry, ...filtered].slice(0, 5);
      saveRecentSearches(storageKey, next);
      return next;
    });
  }, [storageKey]);

  const removeRecentSearch = (item) => {
    setRecentSearches((prev) => {
      const next = prev.filter(
        (x) => !(x.query === item.query && x.field === item.field && x.searchedAt === item.searchedAt)
      );
      saveRecentSearches(storageKey, next);
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    saveRecentSearches(storageKey, []);
  };

  // Browser close/tab guard while a subscriber is open
  useEffect(() => {
    if (!selected) return undefined;
    const beforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [selected]);

  const executeSearch = async (rawQuery, searchField) => {
    const q = (rawQuery || '').trim();
    if (!q) return;
    setError('');
    setLoading(true);
    setResults(null);
    setSelected(null);
    setActiveSection(null);
    try {
      const res = await axios.post(
        `${API_URL}/engineer/sdfa/search`,
        { query: q, field: searchField },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = res.data || [];
      recordRecentSearch(q, searchField);
      setResults(data);
      if (data.length === 1) setSelected(data[0]);
    } catch (err) {
      setError(err.response?.data?.detail || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const search = async (e) => {
    e.preventDefault();
    await executeSearch(query, field);
  };

  const runRecent = async (item) => {
    setField(item.field);
    setQuery(item.query);
    await executeSearch(item.query, item.field);
  };

  // ─── NAVIGATION BACK TO SEARCH PAGE ───
  const goToSearchPage = () => {
    setSelected(null);
    setResults(null);
    setActiveSection(null);
    setRevealPwd(false);
    setError('');
  };

  const requestBackToSearch = () => {
    askConfirm({
      title: 'Back to search?',
      body: `Close ${selected?.broadband_username || selected?.account_number || 'this subscriber'} and return to the SDFA search page?`,
      confirmLabel: 'Yes, back to search',
      cancelLabel: 'Stay here',
      tone: 'indigo',
      onConfirm: goToSearchPage,
    });
  };

  const requestClear = () => {
    if (selected) {
      askConfirm({
        title: 'Leave this subscriber?',
        body: 'You will return to the SDFA search page. Any unsaved changes on this view will be discarded.',
        confirmLabel: 'Yes, go back',
        cancelLabel: 'Stay here',
        tone: 'danger',
        onConfirm: goToSearchPage,
      });
      return;
    }
    goToSearchPage();
  };

  // ─── DETAIL VIEW ───
  if (selected) {
    const isSuspended = (selected.service_status || '').toLowerCase() === 'suspended';
    const statusTone = isSuspended
      ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300'
      : 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300';

    return (
      <div className="w-full pb-24">
        <Toast toast={toast} onClose={() => setToast(null)} />
        <ConfirmModal
          open={!!confirmState}
          title={confirmState?.title}
          body={confirmState?.body}
          confirmLabel={confirmState?.confirmLabel}
          cancelLabel={confirmState?.cancelLabel}
          tone={confirmState?.tone || 'indigo'}
          busy={confirmState?.busy}
          onCancel={() => setConfirmState(null)}
          onConfirm={runConfirm}
        />

        <button onClick={requestBackToSearch}
          className={`mb-4 flex items-center gap-2 text-sm font-medium ${muted} hover:text-slate-900 dark:hover:text-white ${focusRing}`}>
          <ArrowLeft size={16} /> Back to search
        </button>

        {/* Subscriber header */}
        <div className={`${card} mb-6 p-6`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white">
                {(selected.broadband_username || selected.account_number || 'S').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                    Subscriber
                  </span>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${statusTone}`}>
                    {selected.service_status || 'Unknown'}
                  </span>
                </div>
                <h1 className={`mt-1.5 truncate text-xl font-bold sm:text-2xl ${heading}`}>
                  {selected.broadband_username || selected.account_number || 'Unnamed'}
                </h1>
                <p className={`mt-0.5 truncate text-sm ${muted}`}>
                  {selected.plan_name || 'Unknown plan'}
                </p>
              </div>
            </div>
            <button onClick={requestClear}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold ${heading} hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 ${focusRing}`}>
              <Search size={14} /> New search
            </button>
          </div>
        </div>

        {/* Section grid */}
        {!activeSection && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SECTIONS.map(({ key, label, desc, Icon }) => (
              <button key={key} onClick={() => setActiveSection(key)}
                className={`${card} ${focusRing} group flex items-start gap-4 p-5 text-left transition hover:border-indigo-400 dark:hover:border-indigo-500`}>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                  <Icon size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${heading}`}>{label}</p>
                  <p className={`mt-1 text-xs ${muted}`}>{desc}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {activeSection === 'customer' && (
          <SectionGrid title="Customer Information" onBack={() => setActiveSection(null)}>
            <CopyableRow label="Service Status" value={selected.service_status} />
            <CopyableRow label="Plan Name" value={selected.plan_name} />
            <CopyableRow label="Account Number" value={selected.account_number} />
            <CopyableRow label="Service Number" value={selected.service_number} />
            <CopyableRow label="Fixed Number" value={selected.fixed_number} />
            <CopyableRow label="Alternate Contact" value={selected.alternate_contact} />
            <CopyableRow
              label="ADSL Password"
              value={
                <span className="inline-flex items-center gap-2">
                  {revealPwd ? selected.adsl_password || 'N/A' : '••••••••'}
                  <button type="button" onClick={(e) => { e.stopPropagation(); setRevealPwd(v => !v); }}
                    className="rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                    {revealPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </span>
              }
            />
          </SectionGrid>
        )}

        {activeSection === 'balance' && (
          <SectionGrid title="Balance Information" onBack={() => setActiveSection(null)}>
            <CopyableRow label="Cash In Account" value={`GHS ${selected.balance?.cash_in_account ?? 0}`} />
            <CopyableRow label="Data Remaining" value={`${selected.balance?.data_remaining_gb ?? 0}GB`} />
            <CopyableRow label="Last Payment Date" value={selected.balance?.last_payment_date ? new Date(selected.balance.last_payment_date).toLocaleString() : 'N/A'} />
            <CopyableRow label="Last Payment Amount" value={`GHS ${selected.balance?.last_payment_amount ?? 0}`} />
            <CopyableRow label="Unit Type" value={selected.balance?.unit_type} />
            <CopyableRow label="Initial Amount" value={`${selected.balance?.initial_amount_gb ?? 0}GB`} />
            <CopyableRow label="Current Amount" value={`${selected.balance?.current_amount_gb ?? 0}GB`} />
            <CopyableRow label="Effective Date" value={selected.balance?.effective_date ? new Date(selected.balance.effective_date).toLocaleDateString() : 'N/A'} />
            <CopyableRow label="Expiry Date" value={selected.balance?.expiry_date ? new Date(selected.balance.expiry_date).toLocaleDateString() : 'N/A'} />
            <CopyableRow label="Rollover Date" value={selected.balance?.rollover_date ? new Date(selected.balance.rollover_date).toLocaleDateString() : 'N/A'} />
            <CopyableRow label="Minutes Initial" value={selected.balance?.minutes_initial ?? 0} />
            <CopyableRow label="Minutes Current" value={selected.balance?.minutes_current ?? 0} />
          </SectionGrid>
        )}

        {activeSection === 'network' && (
          <SectionGrid title="Network Path" onBack={() => setActiveSection(null)}>
            <CopyableRow label="Phone Number" value={selected.network_path?.phone_number} />
            <CopyableRow label="Area" value={selected.network_path?.area} />
            <CopyableRow label="DP Code" value={selected.network_path?.dp_code} />
            <CopyableRow label="DP Pin" value={selected.network_path?.dp_pin} />
            <CopyableRow label="Exchange" value={selected.network_path?.exchange} />
            <CopyableRow label="Media Gateway" value={selected.network_path?.media_gateway} />
            <CopyableRow label="Media IP" value={selected.network_path?.media_ip} />
            <CopyableRow label="Media VLAN" value={selected.network_path?.media_vlan} />
            <CopyableRow label="Modem Serial No" value={selected.network_path?.modem_serial_no} />
            <CopyableRow label="Media Subnet" value={selected.network_path?.media_subnet} />
            <CopyableRow label="OLT" value={selected.network_path?.olt} />
            <CopyableRow label="OLT Port" value={selected.network_path?.olt_port} />
            <CopyableRow label="ONTID" value={selected.network_path?.ontid} />
            <CopyableRow label="Signalling Gateway" value={selected.network_path?.signalling_gateway} />
            <CopyableRow label="Signalling IP" value={selected.network_path?.signalling_ip} />
            <CopyableRow label="Signalling Subnet" value={selected.network_path?.signalling_subnet} />
            <CopyableRow label="Signalling VLAN" value={selected.network_path?.signalling_vlan} />
          </SectionGrid>
        )}

        {activeSection === 'session' && (
          <SectionGrid title="Session Management" onBack={() => setActiveSection(null)}>
            <div className="col-span-full space-y-3">
              {/* Session block */}
              <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
                <span className={`shrink-0 text-xs font-medium uppercase tracking-wide ${muted}`}>Session</span>
                <div className="text-right text-sm font-semibold leading-relaxed text-slate-900 dark:text-white">
                  {selected.session?.session_started_at
                    ? new Date(selected.session.session_started_at).toLocaleString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric',
                      hour: 'numeric', minute: '2-digit',
                    })
                    : 'No active session'}
                  <br />
                  {selected.session?.session_ip || '—'}
                  <br />
                  {selected.session?.session_nas || selected.session?.caller_id || '—'}
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  askConfirm({
                    title: 'Reset active session?',
                    body: 'This will disconnect the current IP / NAS / session time for this subscriber.',
                    confirmLabel: 'Reset session',
                    tone: 'danger',
                    onConfirm: async () => {
                      try {
                        const res = await axios.post(
                          `${API_URL}/engineer/sdfa/${selected.id}/reset-session`,
                          {},
                          { headers: { Authorization: `Bearer ${token}` } }
                        );
                        setSelected(res.data.subscriber);
                        showToast('error', 'Session reset');
                      } catch (err) {
                        showToast('error', err.response?.data?.detail || 'Failed to reset session');
                      }
                    },
                  });
                }}
                className={`w-full rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-rose-500 ${focusRing}`}
              >
                Reset
              </button>

              {/* Caller ID block */}
              <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
                <span className={`shrink-0 text-xs font-medium uppercase tracking-wide ${muted}`}>Caller ID</span>
                <span className="break-words text-right text-sm font-semibold text-slate-900 dark:text-white">
                  {selected.session?.caller_id || '—'}
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  askConfirm({
                    title: 'Clear caller ID?',
                    body: 'This removes the bound OLT / port / ONT identifier from this subscriber.',
                    confirmLabel: 'Clear caller ID',
                    tone: 'danger',
                    onConfirm: async () => {
                      try {
                        const res = await axios.post(
                          `${API_URL}/engineer/sdfa/${selected.id}/clear-caller-id`,
                          {},
                          { headers: { Authorization: `Bearer ${token}` } }
                        );
                        setSelected(res.data.subscriber);
                        showToast('error', 'Caller ID cleared');
                      } catch (err) {
                        showToast('error', err.response?.data?.detail || 'Failed to clear caller ID');
                      }
                    },
                  });
                }}
                className={`w-full rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-rose-500 ${focusRing}`}
              >
                Clear
              </button>

              {/* Remaining rows */}
              <CopyableRow label="Static IP" value={selected.session?.static_ip} />
              <CopyableRow label="SubnetMask" value={selected.session?.subnet_mask} />
              <CopyableRow label="Frame" value={selected.session?.frame} />
            </div>
          </SectionGrid>
        )}

        {activeSection === 'manage' && (
          <SectionGrid title="Manage Subscriber" onBack={() => setActiveSection(null)}>
            <div className="col-span-full grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const action = isSuspended ? 'activate' : 'suspend';
                  askConfirm({
                    title: isSuspended ? 'Activate this account?' : 'Suspend this account?',
                    body: isSuspended
                      ? `${selected.broadband_username || selected.account_number} will be restored to Active.`
                      : `${selected.broadband_username || selected.account_number} will be marked Suspended.`,
                    confirmLabel: isSuspended ? 'Activate account' : 'Suspend account',
                    tone: isSuspended ? 'success' : 'danger',
                    onConfirm: async () => {
                      try {
                        await axios.post(
                          `${API_URL}/engineer/sdfa/${selected.id}/${action}`,
                          {},
                          { headers: { Authorization: `Bearer ${token}` } }
                        );
                        const newStatus = isSuspended ? 'Active' : 'Suspended';
                        setSelected((prev) => ({ ...prev, service_status: newStatus }));
                        showToast(
                          isSuspended ? 'success' : 'error',
                          isSuspended ? 'Account activated' : 'Account suspended'
                        );
                      } catch (err) {
                        showToast('error', err.response?.data?.detail || 'Failed');
                      }
                    },
                  });
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-3.5 font-semibold text-white shadow-sm transition ${
                  isSuspended
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-rose-600 hover:bg-rose-500'
                } ${focusRing}`}>
                <ShieldAlert size={18} />
                {isSuspended ? 'Activate Account' : 'Suspend Account'}
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setPwdCurrent(selected.adsl_password || '');
                  setPwdNew('');
                  setPwdConfirm('');
                  setShowCurrentPwd(false);
                  setShowNewPwd(false);
                  setShowConfirmPwd(false);
                  setPwdError('');
                  setPwdModal(true);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 font-semibold text-white shadow-sm hover:bg-indigo-500 ${focusRing}`}>
                Change Password
              </button>
            </div>
          </SectionGrid>
        )}

        {/* ─── Change Password Modal ─── */}
        {pwdModal && (
          <div
            className="fixed inset-0 z-[70] flex items-end bg-black/60 backdrop-blur-sm sm:items-center sm:justify-center"
            onClick={() => !pwdSaving && setPwdModal(false)}
          >
            <div
              className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-2xl dark:bg-slate-800 sm:rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className={`text-lg font-bold ${heading}`}>Change Password</h3>
                  <p className={`mt-0.5 text-xs ${muted}`}>
                    {selected.broadband_username || selected.account_number}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !pwdSaving && setPwdModal(false)}
                  className={`rounded-lg p-1.5 ${muted} hover:bg-slate-100 dark:hover:bg-slate-700`}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={`mb-1.5 block text-xs font-medium ${muted}`}>
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPwd ? 'text' : 'password'}
                      value={pwdCurrent}
                      onChange={(e) => setPwdCurrent(e.target.value)}
                      className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 pr-10 text-sm ${heading} outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showCurrentPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className={`mb-1.5 block text-xs font-medium ${muted}`}>
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPwd ? 'text' : 'password'}
                      value={pwdNew}
                      onChange={(e) => setPwdNew(e.target.value)}
                      placeholder="Enter new password"
                      className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 pr-10 text-sm ${heading} placeholder-slate-400 outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showNewPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className={`mb-1.5 block text-xs font-medium ${muted}`}>
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPwd ? 'text' : 'password'}
                      value={pwdConfirm}
                      onChange={(e) => setPwdConfirm(e.target.value)}
                      placeholder="Re-enter new password"
                      className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 pr-10 text-sm ${heading} placeholder-slate-400 outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showConfirmPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {pwdError && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    {pwdError}
                  </div>
                )}
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  disabled={pwdSaving}
                  onClick={() => setPwdModal(false)}
                  className={`flex-1 rounded-xl bg-slate-200 py-3 font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200 ${focusRing}`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={pwdSaving}
                  onClick={async () => {
                    setPwdError('');
                    const np = pwdNew.trim();
                    const cp = pwdConfirm.trim();
                    if (!np || np.length < 4) {
                      setPwdError('New password must be at least 4 characters.');
                      return;
                    }
                    if (np !== cp) {
                      setPwdError('New password and confirmation do not match.');
                      return;
                    }
                    setPwdSaving(true);
                    try {
                      const res = await axios.post(
                        `${API_URL}/engineer/sdfa/${selected.id}/change-password`,
                        {
                          current_password: pwdCurrent,
                          new_password: np,
                          confirm_password: cp,
                        },
                        { headers: { Authorization: `Bearer ${token}` } }
                      );
                      if (res.data?.subscriber) {
                        setSelected(res.data.subscriber);
                      } else {
                        setSelected((prev) => ({ ...prev, adsl_password: np }));
                      }
                      setPwdModal(false);
                      showToast('success', 'Password updated');
                    } catch (err) {
                      setPwdError(err.response?.data?.detail || 'Failed to update password');
                    } finally {
                      setPwdSaving(false);
                    }
                  }}
                  className={`flex-1 rounded-xl bg-indigo-600 py-3 font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 ${focusRing}`}
                >
                  {pwdSaving ? 'Saving…' : 'Update Password'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ─── RESULTS VIEW ───
  if (results !== null) {
    return (
      <div className="w-full pb-24">
        <Toast toast={toast} onClose={() => setToast(null)} />
        <button onClick={goToSearchPage}
          className={`mb-4 flex items-center gap-2 text-sm font-medium ${muted} hover:text-slate-900 dark:hover:text-white ${focusRing}`}>
          <ArrowLeft size={16} /> New search
        </button>

        <div className="mb-4">
          <h1 className={`text-xl font-bold ${heading}`}>Search results</h1>
          <p className={`mt-1 text-sm ${muted}`}>
            {results.length} subscriber{results.length !== 1 ? 's' : ''} matched "{query}"
          </p>
        </div>

        {results.length === 0 ? (
          <div className={`${card} flex flex-col items-center px-6 py-16 text-center`}>
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-700">
              <Search size={24} />
            </div>
            <p className={`font-semibold ${heading}`}>No subscriber found</p>
            <p className={`mt-1 text-sm ${muted}`}>Try a different field or check the value.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((r) => {
              const rSuspended = (r.service_status || '').toLowerCase() === 'suspended';
              return (
                <button key={r.id} onClick={() => setSelected(r)}
                  className={`${card} ${focusRing} group flex flex-col gap-3 p-5 text-left transition hover:border-indigo-400 dark:hover:border-indigo-500`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      <User size={18} />
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      rSuspended
                        ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300'
                        : 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300'
                    }`}>
                      {r.service_status || 'Unknown'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className={`truncate text-base font-bold ${heading}`}>{r.broadband_username || r.account_number}</p>
                    <p className={`mt-0.5 truncate text-xs ${muted}`}>{r.plan_name || 'Unknown plan'}</p>
                  </div>
                  <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-xs ${muted} dark:border-slate-700`}>
                    {r.account_number && <span>Acct: {r.account_number}</span>}
                    {r.fixed_number && <span>Tel: {r.fixed_number}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ─── SEARCH VIEW ───
  return (
    <div className="w-full pb-24">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div className="mb-6">
        <h1 className={`text-2xl font-bold ${heading}`}>SDFA Access</h1>
        <p className={`mt-1 text-sm ${muted}`}>Look up subscribers by identity to view plans, balance, network path, and session.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <form onSubmit={search} className={`${card} lg:col-span-2 space-y-4 p-6`}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={`mb-1.5 block text-sm font-medium ${muted}`}>Search by</label>
              <select value={field} onChange={(e) => setField(e.target.value)}
                className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm ${heading} outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`}>
                {FIELDS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <label className={`mb-1.5 block text-sm font-medium ${muted}`}>Value</label>
              <input value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. KojoManu123"
                className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm ${heading} placeholder-slate-400 outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`} />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <button type="submit" disabled={loading || !query.trim()}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 font-semibold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-50 ${focusRing}`}
            style={{ backgroundColor: 'var(--tenant-primary)' }}>
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>

        {/* Tip panel */}
{/*         <aside className={`${card} p-6`}>
          <p className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>Tips</p>
          <ul className={`mt-3 space-y-2 text-sm ${muted}`}>
            <li className="flex gap-2"><span>•</span><span>Search by broadband username for fast lookup.</span></li>
            <li className="flex gap-2"><span>•</span><span>Use fixed line number for business accounts.</span></li>
            <li className="flex gap-2"><span>•</span><span>Broadband phone number matches service number.</span></li>
          </ul>
        </aside> */}
      </div>

      {/* ─── Recent Searches (last 5, expire at 12:00 AM) ─── */}
      {recentSearches.length > 0 && (
        <section className={`${card} mt-4 p-5`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className={`flex items-center gap-2 text-sm font-bold ${heading}`}>
              <History size={15} className="text-indigo-500" />
              Recent searches
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                {recentSearches.length}/5 · today
              </span>
            </h2>
            <button
              type="button"
              onClick={clearRecentSearches}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium ${muted} hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-700 dark:hover:text-rose-400 ${focusRing}`}
            >
              <Trash2 size={13} /> Clear all
            </button>
          </div>
          <ul className="space-y-2">
            {recentSearches.map((item) => (
              <li key={`${item.field}-${item.query}-${item.searchedAt}`}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                <button
                  type="button"
                  onClick={() => runRecent(item)}
                  disabled={loading}
                  className={`flex min-w-0 flex-1 items-center gap-2.5 text-left disabled:opacity-60 ${focusRing}`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                    <Search size={14} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm font-semibold ${heading}`}>{item.query}</span>
                    <span className={`block truncate text-[11px] ${muted}`}>
                      {FIELD_LABEL(item.field)} · {new Date(item.searchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => removeRecentSearch(item)}
                  aria-label={`Remove ${item.query} from recent searches`}
                  className={`shrink-0 rounded-lg p-1.5 ${muted} hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-700 dark:hover:text-rose-400 ${focusRing}`}
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
          <p className={`mt-3 text-[11px] ${muted}`}>
            Keeps only today's last 5 searches — automatically clears at 12:00 AM.
          </p>
        </section>
      )}
    </div>
  );
}
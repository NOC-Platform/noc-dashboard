import { useState } from 'react';
import axios from 'axios';
import {
  ArrowLeft, Search, Eye, EyeOff, User, CreditCard, Network,
  Monitor, ShieldAlert, X, Loader2, CheckCircle, AlertTriangle,
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'text-slate-900 dark:text-white';
const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';

const FIELDS = [
  { value: 'broadband_username', label: 'Broadband Username' },
  { value: 'fixed_number', label: 'Fixed Line' },
  { value: 'service_number', label: 'Broadband Phone Number' },
];

const SECTIONS = [
  { key: 'customer', label: 'Customer Information', Icon: User },
  { key: 'balance', label: 'Balance Info', Icon: CreditCard },
  { key: 'network', label: 'Network Path', Icon: Network },
  { key: 'session', label: 'Session Management', Icon: Monitor },
  { key: 'manage', label: 'Manage Subscriber', Icon: ShieldAlert },
];

export default function SdfaAccess() {
  const [field, setField] = useState('broadband_username');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [selected, setSelected] = useState(null);
  const [activeSection, setActiveSection] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [revealPwd, setRevealPwd] = useState(false);
  const token = localStorage.getItem('token');

  const search = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setError('');
    setLoading(true);
    setResults(null);
    setSelected(null);
    try {
      const res = await axios.post(
        `${API_URL}/engineer/sdfa/search`,
        { query: query.trim(), field },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setResults(res.data || []);
      if ((res.data || []).length === 1) {
        setSelected(res.data[0]);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const clear = () => {
    setQuery('');
    setResults(null);
    setSelected(null);
    setActiveSection(null);
    setError('');
  };

  // ─── Detail view ───
  if (selected) {
    return (
      <div className="mx-auto max-w-3xl pb-24">
        <button onClick={() => { setSelected(null); setActiveSection(null); }}
          className={`mb-4 flex items-center gap-2 text-sm font-medium ${muted} hover:${heading} ${focusRing}`}>
          <ArrowLeft size={16} /> Back
        </button>

        <div className={`${card} mb-4 p-5 text-center`}>
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
            Subscriber
          </div>
          <h1 className={`mt-3 text-xl font-bold ${heading}`}>{selected.broadband_username || selected.account_number}</h1>
          <p className={`mt-1 text-xs ${muted}`}>Account: {selected.account_number || 'N/A'}</p>
        </div>

        {!activeSection && (
          <ul className="space-y-2">
            {SECTIONS.map(({ key, label, Icon }) => (
              <li key={key}>
                <button onClick={() => setActiveSection(key)}
                  className={`${card} ${focusRing} flex w-full items-center justify-between p-4 text-left transition hover:border-indigo-400`}>
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      <Icon size={16} />
                    </span>
                    <span className={`text-sm font-semibold ${heading}`}>{label}</span>
                  </span>
                  <span className={muted}>›</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {activeSection === 'customer' && (
          <SectionCard title="Customer Information" onBack={() => setActiveSection(null)}>
            <Row label="Service Status" value={selected.service_status || 'N/A'} />
            <Row label="Plan Name" value={selected.plan_name || 'N/A'} />
            <Row label="Account Number" value={selected.account_number || 'N/A'} />
            <Row label="Service Number" value={selected.service_number || 'N/A'} />
            <Row label="ADSL Password" value={
              <span className="inline-flex items-center gap-2">
                {revealPwd ? selected.adsl_password : '••••••••'}
                <button onClick={() => setRevealPwd(v => !v)} className="text-slate-400">
                  {revealPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </span>
            } />
            <Row label="Fixed Number" value={selected.fixed_number || 'N/A'} />
            <Row label="Alternate Contact" value={selected.alternate_contact || 'N/A'} />
          </SectionCard>
        )}

        {activeSection === 'balance' && (
          <SectionCard title="Balance Information" onBack={() => setActiveSection(null)}>
            <Row label="Cash In Account" value={`GHS ${selected.balance?.cash_in_account ?? 0}`} />
            <Row label="Data Remaining" value={`${selected.balance?.data_remaining_gb ?? 0}GB`} />
            <Row label="Last Payment Date" value={selected.balance?.last_payment_date ? new Date(selected.balance.last_payment_date).toLocaleString() : 'N/A'} />
            <Row label="Last Payment Amount" value={`GHS ${selected.balance?.last_payment_amount ?? 0}`} />
            <Row label="Unit Type" value={selected.balance?.unit_type || 'N/A'} />
            <Row label="Initial Amount" value={`${selected.balance?.initial_amount_gb ?? 0}GB`} />
            <Row label="Current Amount" value={`${selected.balance?.current_amount_gb ?? 0}GB`} />
            <Row label="Effective Date" value={selected.balance?.effective_date ? new Date(selected.balance.effective_date).toLocaleDateString() : 'N/A'} />
            <Row label="Expiry Date" value={selected.balance?.expiry_date ? new Date(selected.balance.expiry_date).toLocaleDateString() : 'N/A'} />
            <Row label="Rollover Date" value={selected.balance?.rollover_date ? new Date(selected.balance.rollover_date).toLocaleDateString() : 'N/A'} />
          </SectionCard>
        )}

        {activeSection === 'network' && (
          <SectionCard title="Network Path" onBack={() => setActiveSection(null)}>
            <Row label="Phone Number" value={selected.network_path?.phone_number || 'N/A'} />
            <Row label="Area" value={selected.network_path?.area || 'N/A'} />
            <Row label="DP Code" value={selected.network_path?.dp_code || 'N/A'} />
            <Row label="DP Pin" value={selected.network_path?.dp_pin || 'N/A'} />
            <Row label="Exchange" value={selected.network_path?.exchange || 'N/A'} />
            <Row label="Media Gateway" value={selected.network_path?.media_gateway || 'N/A'} />
            <Row label="Media IP" value={selected.network_path?.media_ip || 'N/A'} />
            <Row label="Media VLAN" value={selected.network_path?.media_vlan || 'N/A'} />
            <Row label="Modem Serial No" value={selected.network_path?.modem_serial_no || 'N/A'} />
            <Row label="Media Subnet" value={selected.network_path?.media_subnet || 'N/A'} />
            <Row label="OLT" value={selected.network_path?.olt || 'N/A'} />
            <Row label="OLT Port" value={selected.network_path?.olt_port || 'N/A'} />
            <Row label="ONTID" value={selected.network_path?.ontid || 'N/A'} />
            <Row label="Signalling Gateway" value={selected.network_path?.signalling_gateway || 'N/A'} />
            <Row label="Signalling IP" value={selected.network_path?.signalling_ip || 'N/A'} />
            <Row label="Signalling Subnet" value={selected.network_path?.signalling_subnet || 'N/A'} />
            <Row label="Signalling VLAN" value={selected.network_path?.signalling_vlan || 'N/A'} />
          </SectionCard>
        )}

        {activeSection === 'session' && (
          <SectionCard title="Session Management" onBack={() => setActiveSection(null)}>
            <Row label="Session IP" value={selected.session?.session_ip || 'N/A'} />
            <Row label="NAS" value={selected.session?.session_nas || 'N/A'} />
            <Row label="Session Started" value={selected.session?.session_started_at ? new Date(selected.session.session_started_at).toLocaleString() : 'N/A'} />
            <Row label="Static IP" value={selected.session?.static_ip || 'N/A'} />
            <Row label="SubnetMask" value={selected.session?.subnet_mask || 'N/A'} />
            <Row label="Frame" value={selected.session?.frame || 'N/A'} />
          </SectionCard>
        )}

        {activeSection === 'manage' && (
          <SectionCard title="Manage Subscriber" onBack={() => setActiveSection(null)}>
            <div className="space-y-3 p-4">
              <button
                onClick={async () => {
                  if (!window.confirm('Press OK to confirm suspend?')) return;
                  try {
                    await axios.post(`${API_URL}/engineer/sdfa/${selected.id}/suspend`, {}, {
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    alert('Account suspended');
                  } catch (err) { alert(err.response?.data?.detail || 'Failed'); }
                }}
                className="w-full rounded-xl bg-rose-600 py-3 font-semibold text-white hover:bg-rose-500">
                Suspend Account
              </button>
            </div>
          </SectionCard>
        )}
      </div>
    );
  }

  // ─── Results view ───
  if (results !== null) {
    return (
      <div className="mx-auto max-w-3xl pb-24">
        <button onClick={clear}
          className={`mb-4 flex items-center gap-2 text-sm font-medium ${muted} hover:${heading} ${focusRing}`}>
          <ArrowLeft size={16} /> New search
        </button>
        {results.length === 0 ? (
          <div className={`${card} p-8 text-center`}>
            <AlertTriangle className="mx-auto mb-3 text-slate-400" size={32} />
            <p className={`font-semibold ${heading}`}>No subscriber found</p>
            <p className={`mt-1 text-sm ${muted}`}>Try another search field.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {results.map((r) => (
              <li key={r.id}>
                <button onClick={() => setSelected(r)}
                  className={`${card} ${focusRing} flex w-full items-center justify-between p-4 text-left transition hover:border-indigo-400`}>
                  <div>
                    <p className={`font-bold ${heading}`}>{r.broadband_username || r.account_number}</p>
                    <p className={`text-xs ${muted}`}>{r.plan_name || 'Unknown plan'} · {r.service_status}</p>
                  </div>
                  <span className={muted}>›</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  // ─── Search view ───
  return (
    <div className="mx-auto max-w-lg pb-24">
      <div className="mb-6">
        <h1 className={`text-xl font-bold ${heading}`}>SDFA Access</h1>
        <p className={`mt-1 text-sm ${muted}`}>Search subscribers by identity.</p>
      </div>

      <form onSubmit={search} className={`${card} space-y-4 p-5`}>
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
            placeholder="e.g. KYEIPRINCEWIFI"
            className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm ${heading} placeholder-slate-400 outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-900 ${focusRing}`} />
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
    </div>
  );
}

function SectionCard({ title, onBack, children }) {
  return (
    <div className={`${card} overflow-hidden`}>
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
        <h2 className={`text-base font-bold ${heading}`}>{title}</h2>
        <button onClick={onBack} className={`rounded-lg p-1.5 ${muted} hover:bg-slate-100 dark:hover:bg-slate-700`}>
          <X size={16} />
        </button>
      </div>
      <div>{children}</div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 last:border-0 dark:border-slate-700">
      <span className={`text-sm ${muted}`}>{label}</span>
      <span className={`text-right text-sm font-semibold ${heading}`}>{value}</span>
    </div>
  );
}
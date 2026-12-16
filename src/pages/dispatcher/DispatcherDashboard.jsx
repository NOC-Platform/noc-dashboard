import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Users, Clock, Inbox, Activity, ArrowRight, MapPin } from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const REFRESH_MS = 5000;

const SEVERITIES = [
  { key: 'disaster', label: 'Disaster', color: '#EF4444' },
  { key: 'high', label: 'High', color: '#F97316' },
  { key: 'average', label: 'Average', color: '#F59E0B' },
  { key: 'warning', label: 'Warning', color: '#2563EB' },
  { key: 'other', label: 'Other', color: '#94A3B8' },
];

const severityOf = (t) => {
  const s = t.severity?.toLowerCase();
  return SEVERITIES.find((x) => x.key === s) || SEVERITIES[SEVERITIES.length - 1];
};
const rankOf = (t) => SEVERITIES.indexOf(severityOf(t));
const isOpen = (t) => t.status !== 'resolved' && t.status !== 'closed';

const PANEL = 'rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-800';

function Stat({ icon: Icon, label, value, note, color }) {
  return (
    <div className={`${PANEL} p-3 md:p-4 min-w-0`}>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <Icon size={18} style={{ color }} className="shrink-0" />
      </div>
      <p className="mt-1 text-2xl md:text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">{value}</p>
      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{note}</p>
    </div>
  );
}

export default function DispatcherDashboard() {
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  useEffect(() => {
    let active = true;
    let timer;
    const fetchData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token}` }, timeout: 30000 };
        const [ticketsRes, techRes] = await Promise.all([
          axios.get(`${API_URL}/tickets/`, config),
          axios.get(`${API_URL}/technicians/`, config),
        ]);
        if (!active) return;
        setTickets(ticketsRes.data || []);
        setTechnicians(techRes.data || []);
        setUpdatedAt(new Date());
        setOffline(false);
      } catch (err) {
        console.error(err);
        if (active) setOffline(true);
      } finally {
        if (active) {
          setLoading(false);
          // Schedule the next poll only after this one ends, so requests never pile up
          timer = setTimeout(fetchData, REFRESH_MS);
        }
      }
    };
    fetchData();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [token]);

  if (loading || (!updatedAt && offline)) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <p className="text-sm text-slate-500">
          {loading ? 'Loading dashboard…' : 'Can’t reach the server. Retrying automatically…'}
        </p>
      </div>
    );
  }

  const open = tickets.filter(isOpen);
  const unassigned = open.filter((t) => !t.assigned_technician_id);
  const inProgress = open.length - unassigned.length;
  const breaches = open.filter((t) => t.sla_breached).length;
  const available = technicians.filter((t) => t.status === 'available').length;

  // Breached first, then most severe
  const queue = [...unassigned].sort(
    (a, b) => Number(!!b.sla_breached) - Number(!!a.sla_breached) || rankOf(a) - rankOf(b)
  );

  const regions = Object.entries(
    open.reduce((acc, t) => {
      const r = t.region || 'No region';
      acc[r] = (acc[r] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maxRegion = regions[0]?.[1] || 1;

  const severity = SEVERITIES.map((s) => ({
    ...s,
    count: open.filter((t) => severityOf(t).key === s.key).length,
  })).filter((s) => s.count > 0);

  const goToJobs = () => navigate('/dispatcher/jobs');

  return (
    <div className="flex flex-col gap-3 md:gap-4 lg:h-[calc(100dvh-7rem)] lg:min-h-[34rem]">
      <div className="flex items-center justify-end gap-3">
        <span role="status" className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className={`h-2 w-2 rounded-full ${offline ? 'bg-amber-500' : 'bg-emerald-500'}`} />
          {offline ? 'Connection lost, showing data from ' : 'Live, updated '}
          {updatedAt?.toLocaleTimeString()}
        </span>
        <button
          onClick={goToJobs}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
        >
          Open job board <ArrowRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <Stat icon={Inbox} label="Unassigned" value={unassigned.length} note="Waiting for an engineer" color="#F59E0B" />
        <Stat icon={Activity} label="In progress" value={inProgress} note={`of ${open.length} open tickets`} color="#2563EB" />
        <Stat icon={Users} label="Engineers available" value={`${available}/${technicians.length}`} note="Ready to assign" color="#10B981" />
        <Stat icon={Clock} label="SLA breaches" value={breaches} note={breaches ? 'Need attention now' : 'All within SLA'} color={breaches ? '#EF4444' : '#10B981'} />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:gap-4 lg:grid-cols-5">
        {/* Queue: the dispatcher's main job, so it gets the most room */}
        <section className={`${PANEL} flex min-h-0 flex-col overflow-hidden lg:col-span-3`}>
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700/60">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Unassigned queue</h2>
            <span className="text-xs tabular-nums text-slate-500">{queue.length} waiting</span>
          </div>
          {queue.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-slate-500">
              <CheckCircle2 size={28} className="text-emerald-500" />
              <p className="text-sm">All open tickets are assigned.</p>
            </div>
          ) : (
            <ul className="max-h-96 flex-1 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-700/50 lg:max-h-none">
              {queue.map((t) => {
                const sev = severityOf(t);
                return (
                  <li key={t.id}>
                    <button
                      onClick={goToJobs}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 focus-visible:bg-blue-50 focus-visible:outline-none dark:hover:bg-slate-700/40 dark:focus-visible:bg-slate-700"
                    >
                      <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: sev.color }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{t.title}</span>
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <MapPin size={12} /> {t.region || 'No region'}
                        </span>
                      </span>
                      {t.sla_breached && (
                        <span className="flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">
                          <AlertTriangle size={12} /> SLA
                        </span>
                      )}
                      <span className="w-16 shrink-0 text-right text-xs text-slate-600 dark:text-slate-300">{t.severity || 'Other'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="flex min-h-0 flex-col gap-3 md:gap-4 lg:col-span-2">
          <section className={`${PANEL} p-4`}>
            <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Open tickets by severity</h2>
            {severity.length === 0 ? (
              <p className="text-sm text-slate-500">No open tickets.</p>
            ) : (
              <>
                <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
                  {severity.map((s) => (
                    <div key={s.key} style={{ flexGrow: s.count, backgroundColor: s.color }} title={`${s.label}: ${s.count}`} />
                  ))}
                </div>
                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {severity.map((s) => (
                    <li key={s.key} className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                      {s.label} <strong className="tabular-nums">{s.count}</strong>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className={`${PANEL} flex min-h-0 flex-1 flex-col p-4`}>
            <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Busiest regions</h2>
            {regions.length === 0 ? (
              <p className="text-sm text-slate-500">No open tickets.</p>
            ) : (
              <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto">
                {regions.map(([name, count]) => (
                  <li key={name}>
                    <div className="mb-1 flex justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span className="truncate">{name}</span>
                      <span className="tabular-nums font-medium">{count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-700">
                      <div className="h-full rounded-full bg-blue-600" style={{ width: `${(count / maxRegion) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

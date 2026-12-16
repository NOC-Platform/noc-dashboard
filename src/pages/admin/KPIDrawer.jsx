import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  X, User, Users, CheckCircle, Clock, AlertTriangle, TrendingUp,
  History, Trophy, Crown, MapPin, Mail, ShieldCheck, ChevronRight, Activity,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'jobs', label: 'Jobs', icon: CheckCircle },
  { id: 'history', label: 'History', icon: History },
  { id: 'rankings', label: 'Rankings', icon: Trophy },
];

const STATUS_COLORS = {
  resolved: 'bg-emerald-500/10 text-emerald-600',
  closed: 'bg-emerald-500/10 text-emerald-600',
  pending: 'bg-orange-500/10 text-orange-600',
  in_progress: 'bg-blue-500/10 text-blue-600',
  en_route: 'bg-purple-500/10 text-purple-600',
  on_job: 'bg-indigo-500/10 text-indigo-600',
  new: 'bg-gray-500/10 text-gray-600',
};

const SEVERITY_COLORS = {
  disaster: 'bg-red-500/10 text-red-600',
  high: 'bg-orange-500/10 text-orange-600',
  average: 'bg-yellow-500/10 text-yellow-600',
  warning: 'bg-blue-500/10 text-blue-600',
};

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

const formatDuration = (mins) => {
  if (!mins) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
};

export default function KPIDrawer({ type, entityId, onClose, rankingsData }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const token = localStorage.getItem('token');
  const isTeam = type === 'team';

  useEffect(() => {
    if (!entityId) return;
    setLoading(true);
    const endpoint = isTeam
      ? `${API_URL}/analytics/teams/${entityId}/history`
      : `${API_URL}/analytics/engineers/${entityId}/history`;

    axios.get(endpoint, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setData(res.data))
      .catch(err => console.error('History load failed:', err))
      .finally(() => setLoading(false));
  }, [entityId, isTeam, token]);

  // Close on ESC
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const profile = isTeam ? data?.team : data?.engineer;
  const metrics = data?.metrics;
  const displayName = isTeam ? profile?.name : profile?.name;

  // Rankings data for the chart
  const chartData = useMemo(() => {
    if (!rankingsData) return [];
    return rankingsData.slice(0, 10).map((item, idx) => ({
      name: item.name,
      resolved: item.resolved || item.resolved_count || 0,
      sla: item.sla_compliance_pct || item.sla_compliance || 0,
      avg: item.avg_resolution_hours || 0,
      isCurrent: item.id === entityId,
      rank: idx + 1,
    }));
  }, [rankingsData, entityId]);

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex justify-end backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-3xl h-full flex flex-col bg-white dark:bg-gray-900 shadow-2xl">

        {/* HEADER */}
        <div className="shrink-0 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="p-5 flex justify-between items-start gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-lg shrink-0 ${
                isTeam ? 'bg-gradient-to-br from-purple-500 to-indigo-600' : 'bg-gradient-to-br from-blue-500 to-indigo-600'
              }`}>
                {isTeam ? <Users size={26} /> : <User size={26} />}
              </div>
              <div className="min-w-0">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white truncate">{displayName || 'Loading...'}</h2>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  {isTeam ? (
                    <>
                      {profile?.lead_name && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-yellow-500/10 text-yellow-600">
                          <Crown size={11} /> Lead: {profile.lead_name}
                        </span>
                      )}
                      <span className="text-xs text-gray-500">{profile?.member_count || 0} members</span>
                    </>
                  ) : (
                    <>
                      {profile?.email && (
                        <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                          <Mail size={11} /> {profile.email}
                        </span>
                      )}
                      {profile?.region && (
                        <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                          <MapPin size={11} /> {profile.region}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
            <button onClick={onClose} aria-label="Close" className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <X size={20} />
            </button>
          </div>

          {/* TABS */}
          <div className="flex px-5 gap-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-3 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === id
                    ? 'border-indigo-500 text-indigo-500'
                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-gray-500">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mr-3"></div>
              Loading history...
            </div>
          ) : !data ? (
            <div className="text-center py-12 text-gray-500">Failed to load data.</div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  {/* Stat grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <StatBox label="Resolved" value={metrics.resolved_count} icon={CheckCircle} color="text-emerald-500 bg-emerald-500/10" />
                    <StatBox label="Pended" value={metrics.pended_count} icon={Clock} color="text-orange-500 bg-orange-500/10" />
                    <StatBox label="Active" value={metrics.active_count} icon={Activity} color="text-blue-500 bg-blue-500/10" />
                    <StatBox label="SLA Breaches" value={metrics.sla_breaches} icon={AlertTriangle} color="text-red-500 bg-red-500/10" />
                  </div>

                  {/* Detail stats */}
                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 space-y-3">
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">Performance</h3>
                    <Row label="Total Tickets" value={metrics.total_tickets} />
                    <Row
                      label="SLA Compliance"
                      value={`${metrics.sla_compliance_pct}%`}
                      valueClass={
                        metrics.sla_compliance_pct >= 90 ? 'text-emerald-500' :
                        metrics.sla_compliance_pct >= 75 ? 'text-orange-500' : 'text-red-500'
                      }
                    />
                    <Row label="Avg Resolution Time" value={formatDuration(metrics.avg_resolution_minutes)} />
                  </div>
                </div>
              )}

              {activeTab === 'jobs' && (
                <div className="space-y-4">
                  <JobSection title={`Resolved (${data.resolved_tickets.length})`} tickets={data.resolved_tickets} defaultOpen />
                  <JobSection title={`Pended (${data.pended_tickets.length})`} tickets={data.pended_tickets} defaultOpen />
                  {data.active_tickets.length > 0 && (
                    <JobSection title={`Active (${data.active_tickets.length})`} tickets={data.active_tickets} defaultOpen />
                  )}
                </div>
              )}

              {activeTab === 'history' && (
                <div className="space-y-3">
                  {data.events.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">No history events yet.</div>
                  ) : (
                    <div className="space-y-2">
                      {data.events.map((e) => (
                        <div key={e.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                          <span className="p-1.5 rounded-md bg-indigo-500/10 text-indigo-500 mt-0.5 shrink-0">
                            <History size={13} />
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white capitalize">
                              {e.event_type.replace(/_/g, ' ')}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">{formatDate(e.timestamp)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'rankings' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white mb-1">
                      Top 10 {isTeam ? 'Teams' : 'Engineers'} by Resolved
                    </h3>
                    <p className="text-xs text-gray-500 mb-4">
                      Your current {isTeam ? 'team' : 'engineer'} is highlighted in blue.
                    </p>

                    <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4">
                      <ResponsiveContainer width="100%" height={Math.max(220, chartData.length * 40)}>
                        <BarChart
                          data={chartData}
                          layout="vertical"
                          margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                          <XAxis type="number" tick={{ fontSize: 11 }} />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={140}
                            tick={{ fontSize: 11 }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#1f2937',
                              border: '1px solid #374151',
                              color: '#fff',
                              borderRadius: '8px',
                              fontSize: '12px',
                            }}
                            formatter={(value, name) => {
                              if (name === 'resolved') return [`${value} tickets`, 'Resolved'];
                              return [value, name];
                            }}
                          />
                          <Bar dataKey="resolved" radius={[0, 4, 4, 0]} barSize={20}>
                            {chartData.map((entry) => (
                              <Cell
                                key={entry.name}
                                fill={entry.isCurrent ? '#4f46e5' : '#c7d2fe'}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* SLA comparison bars */}
                    <h3 className="font-bold text-gray-900 dark:text-white mt-8 mb-4">
                      SLA Compliance — Top 10
                    </h3>
                    <div className="space-y-2">
                      {chartData.map((item) => (
                        <div key={item.name} className="flex items-center gap-3 text-sm">
                          <span className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 text-xs font-bold flex items-center justify-center text-gray-500 shrink-0">
                            {item.rank}
                          </span>
                          <span className={`w-32 truncate ${item.isCurrent ? 'font-bold text-indigo-500' : 'text-gray-700 dark:text-gray-300'}`}>
                            {item.name}
                          </span>
                          <div className="flex-1 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                item.isCurrent ? 'bg-indigo-500' :
                                item.sla >= 90 ? 'bg-emerald-500' :
                                item.sla >= 75 ? 'bg-orange-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${item.sla}%` }}
                            />
                          </div>
                          <span className="w-12 text-right text-xs font-bold tabular-nums">{item.sla}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Small helpers ─── */
function StatBox({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-3.5">
      <div className="flex items-center gap-2 mb-1">
        <span className={`p-1.5 rounded-md ${color}`}><Icon size={14} /></span>
        <p className="text-xs font-medium text-gray-500">{label}</p>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">{value}</p>
    </div>
  );
}

function Row({ label, value, valueClass = '' }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-gray-500">{label}</span>
      <span className={`font-bold tabular-nums ${valueClass || 'text-gray-900 dark:text-white'}`}>{value}</span>
    </div>
  );
}

function JobSection({ title, tickets, defaultOpen }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800"
      >
        <span className="font-bold text-sm text-gray-900 dark:text-white">{title}</span>
        <ChevronRight size={16} className={`text-gray-400 transition-transform ${open ? 'rotate-90' : ''}`} />
      </button>
      {open && (
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {tickets.length === 0 ? (
            <p className="text-sm text-gray-400 italic p-4">No tickets</p>
          ) : tickets.map(t => (
            <div key={t.id} className="p-3 hover:bg-gray-50 dark:hover:bg-gray-800/50">
              <div className="flex justify-between items-start gap-2 mb-1">
                <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">{t.title}</p>
                <span className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${STATUS_COLORS[t.status] || 'bg-gray-500/10 text-gray-600'}`}>
                  {t.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-gray-500 truncate mb-2">{t.description}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${SEVERITY_COLORS[t.severity] || 'bg-gray-500/10 text-gray-600'}`}>
                  {t.severity}
                </span>
                <span className="text-gray-500">{t.region}</span>
                <span className="text-gray-400">·</span>
                <span className="text-gray-500">{formatDate(t.created_at)}</span>
                {t.sla_breached && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-600">SLA BREACH</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
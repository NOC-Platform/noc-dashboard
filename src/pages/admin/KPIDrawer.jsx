import { useState, useEffect } from 'react';
import axios from 'axios';
import { X, Crown, MapPin, Mail, ChevronDown, Ticket, CheckCircle2, Activity, PauseCircle, AlertTriangle, Clock } from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const resolvedOf = (x) => x.resolved ?? x.resolved_count ?? 0;
const slaOf = (x) => x.sla_compliance_pct ?? x.sla_compliance ?? 0;

function Panel({ className = '', children }) {
  return <div className={`rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-700/70 dark:bg-gray-800 ${className}`}>{children}</div>;
}

function SlaBar({ value, large }) {
  if (value == null) return <span className="text-gray-400">—</span>;
  const color = value >= 90 ? 'bg-emerald-500' : value >= 75 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-3">
      <div className={`relative flex-1 rounded-full bg-gray-100 dark:bg-gray-700 ${large ? 'h-3' : 'h-2'}`}>
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(value, 100)}%` }} />
        <div className="absolute -inset-y-1 w-0.5 bg-gray-500" style={{ left: '90%' }} />
      </div>
      <span className={`text-right font-semibold tabular-nums text-gray-900 dark:text-white ${large ? 'text-3xl font-bold' : 'w-11'}`}>{value}%</span>
    </div>
  );
}

const TABS = [['overview', 'Overview'], ['jobs', 'Jobs'], ['history', 'History'], ['rankings', 'Rankings']];

const BADGE = {
  resolved: 'bg-emerald-500/10 text-emerald-600', closed: 'bg-emerald-500/10 text-emerald-600',
  pending: 'bg-amber-500/10 text-amber-600', in_progress: 'bg-blue-500/10 text-blue-600',
  en_route: 'bg-purple-500/10 text-purple-600', on_job: 'bg-indigo-500/10 text-indigo-600',
  disaster: 'bg-red-500/10 text-red-600', high: 'bg-orange-500/10 text-orange-600',
  average: 'bg-yellow-500/10 text-yellow-600', warning: 'bg-blue-500/10 text-blue-600',
};

const formatDate = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const formatDuration = (mins) => {
  if (!mins) return '—';
  const total = Math.round(mins);
  const h = Math.floor(total / 60);
  return h ? `${h}h ${total % 60}m` : `${total}m`;
};

function Badge({ value }) {
  if (!value) return null;
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${BADGE[value] || 'bg-gray-500/10 text-gray-500'}`}>{value.replace(/_/g, ' ')}</span>;
}

const Empty = ({ children }) => <p className="py-10 text-center text-sm text-gray-500">{children}</p>;

// Leaderboard chart: bar length = tickets resolved, solid part = resolved within SLA
function RankChart({ rows, currentId, title }) {
  const max = Math.max(1, ...rows.map(resolvedOf));
  const me = rows.find((r) => r.id === currentId);
  const medals = ['bg-amber-500/15 text-amber-600', 'bg-slate-400/20 text-slate-500', 'bg-orange-500/15 text-orange-600'];

  return (
    <>
      {me && (
        <div className="grid grid-cols-3 gap-3 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white shadow-sm">
          {[['Position', `#${me.rank}`], ['Resolved', resolvedOf(me)], ['SLA', resolvedOf(me) ? `${slaOf(me)}%` : '—']].map(([label, value]) => (
            <div key={label}>
              <p className="text-sm text-indigo-100">{label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
      )}
      <Panel className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-gray-900 dark:text-white">{title}</h3>
          <div className="flex gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-indigo-500" />Within SLA</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-red-400" />Breached</span>
          </div>
        </div>
        <ol className="space-y-1">
          {rows.map((r) => {
            const total = resolvedOf(r);
            const met = Math.round((total * slaOf(r)) / 100);
            return (
              <li key={r.id} className={`flex items-center gap-3 rounded-xl p-3 ${r.id === currentId ? 'bg-indigo-50 ring-1 ring-indigo-200 dark:bg-indigo-500/10 dark:ring-indigo-500/40' : ''}`}>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${medals[r.rank - 1] || 'bg-gray-100 text-gray-500 dark:bg-gray-700'}`}>{r.rank}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-gray-900 dark:text-white">{r.name}</span>
                    <span className="shrink-0 text-xs text-gray-500">{total ? `${slaOf(r)}% SLA` : 'No tickets yet'}</span>
                  </div>
                  <div className="mt-2 h-2.5 rounded-full bg-gray-100 dark:bg-gray-700">
                    <div className="flex h-full overflow-hidden rounded-full" style={{ width: `${(total / max) * 100}%` }}>
                      <div className="bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${total ? (met / total) * 100 : 0}%` }} title={`${met} within SLA`} />
                      <div className="flex-1 bg-red-400" title={`${total - met} breached`} />
                    </div>
                  </div>
                </div>
                <span className="w-10 text-right text-lg font-bold tabular-nums text-gray-900 dark:text-white">{total}</span>
              </li>
            );
          })}
        </ol>
      </Panel>
    </>
  );
}

export default function KPIDrawer({ type, entityId, onClose, rankingsData }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const token = localStorage.getItem('token');
  const isTeam = type === 'team';

  useEffect(() => {
    if (!entityId) return;
    let stale = false;
    setLoading(true);
    setData(null);
    axios.get(`${API_URL}/analytics/${isTeam ? 'teams' : 'engineers'}/${entityId}/history`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => !stale && setData(res.data))
      .catch((err) => console.error('History load failed:', err))
      .finally(() => !stale && setLoading(false));
    return () => { stale = true; };
  }, [entityId, isTeam, token]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const listed = (rankingsData || []).find((r) => r.id === entityId);
  const profile = (isTeam ? data?.team : data?.engineer) || listed || {};
  const m = data?.metrics || {};

  const ranked = [...(rankingsData || [])].sort((a, b) => resolvedOf(b) - resolvedOf(a)).map((r, i) => ({ ...r, rank: i + 1 }));
  const shown = ranked.filter((r) => r.rank <= 10 || r.id === entityId);
  const position = ranked.find((r) => r.id === entityId)?.rank;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-gray-900/50 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={profile.name || 'Details'} className="flex h-full w-full max-w-2xl flex-col bg-gray-50 shadow-2xl dark:bg-gray-900">
        <header className="shrink-0 border-b border-gray-200 bg-white px-6 pt-5 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-start gap-4">
            <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg font-semibold text-white">
              {(profile.name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-2xl font-bold text-gray-900 dark:text-white">{profile.name || 'Loading...'}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
                {isTeam ? (
                  <>
                    {profile.lead_name && <span className="flex items-center gap-1"><Crown size={13} className="text-amber-500" />{profile.lead_name}</span>}
                    <span>{profile.member_count ?? 0} members</span>
                  </>
                ) : (
                  <>
                    {profile.email && <span className="flex items-center gap-1"><Mail size={13} />{profile.email}</span>}
                    {profile.region && <span className="flex items-center gap-1"><MapPin size={13} />{profile.region}</span>}
                  </>
                )}
                {position && <span>Ranked {position} of {ranked.length}</span>}
              </div>
            </div>
            <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"><X size={20} /></button>
          </div>
          <nav className="mt-4 flex gap-5">
            {TABS.map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)} className={`border-b-2 pb-3 text-sm font-medium ${tab === id ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>{label}</button>
            ))}
          </nav>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
          {loading ? <Empty>Loading history...</Empty> : !data ? <Empty>Couldn’t load this record. Close the panel and try again.</Empty> : (
            <>
              {tab === 'overview' && (
                <>
                  <Panel className="p-5">
                    <p className="mb-3 text-sm text-gray-500">SLA compliance, target 90%</p>
                    <SlaBar value={m.resolved_count ? m.sla_compliance_pct : null} large />
                  </Panel>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {[
                      ['Total tickets', m.total_tickets, Ticket, 'bg-indigo-500/10 text-indigo-500'],
                      ['Resolved', m.resolved_count, CheckCircle2, 'bg-emerald-500/10 text-emerald-500'],
                      ['Active', m.active_count, Activity, 'bg-blue-500/10 text-blue-500'],
                      ['Pended', m.pended_count, PauseCircle, 'bg-amber-500/10 text-amber-500'],
                      ['SLA breaches', m.sla_breaches, AlertTriangle, 'bg-red-500/10 text-red-500'],
                      ['Avg resolution', formatDuration(m.avg_resolution_minutes), Clock, 'bg-violet-500/10 text-violet-500'],
                    ].map(([label, value, Icon, tint]) => (
                      <Panel key={label} className="p-4">
                        <span className={`inline-block rounded-xl p-2 ${tint}`}><Icon size={16} /></span>
                        <p className="mt-3 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">{value ?? 0}</p>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
                      </Panel>
                    ))}
                  </div>
                </>
              )}

              {tab === 'jobs' && [['Resolved', data.resolved_tickets], ['Pended', data.pended_tickets], ['Active', data.active_tickets]].map(([title, tickets = []]) => (
                <Panel key={title} className="overflow-hidden">
                  <details open className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between p-4 text-sm font-semibold text-gray-900 dark:text-white">
                      {title} ({tickets.length})
                      <ChevronDown size={16} className="text-gray-400 group-open:rotate-180" />
                    </summary>
                    <div className="divide-y divide-gray-100 border-t border-gray-100 dark:divide-gray-700 dark:border-gray-700">
                      {tickets.length === 0 && <p className="p-4 text-sm text-gray-500">No tickets here.</p>}
                      {tickets.map((t) => (
                        <div key={t.id} className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{t.title}</p>
                            <Badge value={t.status} />
                          </div>
                          <p className="mt-1 truncate text-sm text-gray-500">{t.description}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                            <Badge value={t.severity} />
                            <span>{t.region}</span>
                            <span>{formatDate(t.created_at)}</span>
                            {t.sla_breached && <span className="font-semibold text-red-600">SLA breached</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                </Panel>
              ))}

              {tab === 'history' && (!data.events?.length ? <Empty>No history events yet.</Empty> : (
                <ol className="ml-2 border-l border-gray-200 dark:border-gray-700">
                  {data.events.map((e) => (
                    <li key={e.id} className="relative pb-5 pl-5">
                      <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500" />
                      <p className="text-sm font-medium capitalize text-gray-900 dark:text-white">{e.event_type.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-gray-500">{formatDate(e.timestamp)}</p>
                    </li>
                  ))}
                </ol>
              ))}

              {tab === 'rankings' && <RankChart rows={shown} currentId={entityId} title={`${isTeam ? 'Teams' : 'Engineers'} by tickets resolved`} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

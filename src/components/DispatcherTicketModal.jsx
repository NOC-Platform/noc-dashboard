import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  X, Clock, MapPin, User, Wrench, AlertTriangle, ArrowUpRight, UserMinus,
  CheckCircle2, Building, Phone, Mail, FileText, Calendar, Tag, Activity,
  ShieldAlert, Users, ChevronRight, RefreshCw, Search,
} from 'lucide-react';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const TABS = [
  { key: 'overview',   label: 'Overview',   icon: FileText },
  { key: 'updates',    label: 'Updates',    icon: Activity },
  { key: 'assignment', label: 'Assignment', icon: Wrench },
  { key: 'timeline',   label: 'Timeline',   icon: Clock },
];

const STATUS_STYLES = {
  new:          'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  open:         'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  acknowledged: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
  assigned:     'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  en_route:     'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  on_site:      'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  in_progress:  'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  pending:      'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
  resolved:     'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  closed:       'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  cancelled:    'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
};

const PRIORITY_STYLES = {
  disaster: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  high:     'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
  average:  'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  warning:  'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  info:     'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  low:      'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
};

const EVENT_LABEL = {
  CREATED: 'Job created',
  ACKNOWLEDGED: 'Engineer acknowledged',
  ASSIGNED: 'Assignment changed',
  IN_PROGRESS: 'Work started',
  EN_ROUTE: 'Engineer en route',
  ON_SITE: 'Engineer arrived on site',
  PENDING: 'Moved to pending / hold',
  RESOLVED: 'Job resolved',
  CANCELLED: 'Job cancelled',
  CLOSED: 'Job closed',
  RELEASED: 'Released from pending',
  ESCALATED: 'Job escalated',
  SLA_BREACHED: 'SLA breached',
  COMMENT: 'Comment / note added',
  DUPLICATE_ALERT: 'Duplicate alert',
};

const pretty = (s = '') => String(s).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const relative = (iso) => {
  if (!iso) return 'N/A';
  const ms = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(ms)) return 'N/A';
  const m = Math.max(0, Math.floor(ms / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
};

const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : 'N/A');

export default function DispatcherTicketModal({
  ticket,
  technicians = [],
  teams = [],
  busy = false,
  onClose,
  onAssign,
  onUnassign,
  onEscalate,
}) {
  const [tab, setTab] = useState('overview');
  const [events, setEvents] = useState([]);
  const [comments, setComments] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  useEffect(() => {
    if (!ticket?.id) return undefined;
    let cancelled = false;
    const load = async () => {
      setDetailLoading(true);
      try {
        const res = await axios.get(`${API_URL}/tickets/${ticket.id}/full`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cancelled) return;
        setEvents(res.data.events || []);
        setComments(res.data.comments || []);
      } catch (err) {
        console.error('Failed to load ticket detail:', err);
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    };
    load();
    const id = setInterval(() => { if (!document.hidden) load(); }, 5000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [ticket?.id, token]);

  if (!ticket) return null;

  const tech = technicians.find((x) => String(x.id) === String(ticket.assigned_technician_id));
  const team = teams.find((x) => String(x.id) === String(ticket.assigned_team_id));

  const statusKey = (ticket.status || 'new').toLowerCase();
  const priorityKey = (ticket.severity || 'info').toLowerCase();
  const statusClass = STATUS_STYLES[statusKey] || STATUS_STYLES.new;
  const priorityClass = PRIORITY_STYLES[priorityKey] || PRIORITY_STYLES.info;

  const isAssigned = !!ticket.assigned_technician_id || !!ticket.assigned_team_id;
  const isClosed = statusKey === 'closed' || statusKey === 'resolved' || statusKey === 'cancelled';

  return (
    <div className="fixed inset-0 z-[90] flex" role="dialog" aria-modal="true" aria-labelledby="ticket-modal-title">
      <div className="flex-1 bg-slate-900/50 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />

      <div className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl dark:bg-slate-800">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-700">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500 text-white">
                <ShieldAlert size={20} />
              </span>
              <div className="min-w-0">
                <h2 id="ticket-modal-title" className="truncate text-lg font-bold text-slate-900 dark:text-white">
                  {ticket.title || 'Untitled job'}
                </h2>
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">ID: {ticket.id}</p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${statusClass}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                {pretty(ticket.status || 'new')}
              </span>
              <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${priorityClass}`}>
                {pretty(ticket.severity || 'info')}
              </span>
              {ticket.sla_breached && (
                <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600 dark:bg-red-500/15 dark:text-red-300">
                  <AlertTriangle size={12} /> SLA breached
                </span>
              )}
              {ticket.region && (
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                  <MapPin size={12} /> {ticket.region}
                </span>
              )}
            </div>
          </div>

          <button onClick={onClose} aria-label="Close details"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200">
            <X size={18} />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-200 px-6 dark:border-slate-700">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button key={key} onClick={() => setTab(key)}
                className={`relative flex items-center gap-1.5 whitespace-nowrap px-3 py-3 text-sm font-medium transition-colors focus:outline-none ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}>
                <Icon size={15} />
                {label}
                {key === 'updates' && events.length > 0 && (
                  <span className="ml-1 rounded-full bg-blue-100 px-1.5 text-[11px] font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                    {events.length}
                  </span>
                )}
                {active && (
                  <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-t bg-blue-600 dark:bg-blue-400" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'overview' && <OverviewTab ticket={ticket} tech={tech} team={team} />}
          {tab === 'updates' && <UpdatesTab events={events} comments={comments} loading={detailLoading} />}
          {tab === 'assignment' && (
            <AssignmentTab
              ticket={ticket}
              tech={tech}
              team={team}
              technicians={technicians}
              teams={teams}
              busy={busy}
              isAssigned={isAssigned}
              isClosed={isClosed}
              onAssign={onAssign}
              onUnassign={onUnassign}
            />
          )}
          {tab === 'timeline' && <TimelineTab events={events} ticket={ticket} tech={tech} team={team} />}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3 dark:border-slate-700 dark:bg-slate-900/40">
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            Created {relative(ticket.created_at)} · Updated {relative(ticket.updated_at || ticket.created_at)}
          </p>
          <div className="flex items-center gap-2">
            {isAssigned && !isClosed && (
              <button disabled={busy} onClick={() => onUnassign?.(ticket.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-red-400 hover:text-red-600 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">
                <UserMinus size={14} /> Unassign
              </button>
            )}
            {!isClosed && (
              <button disabled={busy} onClick={() => onEscalate?.(ticket.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50">
                <ArrowUpRight size={14} /> Escalate
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function OverviewTab({ ticket, tech, team }) {
  const assigneeDisplay = team?.name || tech?.name || (ticket.assigned_team_id ? 'Team assigned' : ticket.assigned_technician_id ? 'Assigned' : 'Unassigned');
  const PL_LABELS = {
    ftth: 'FTTH', fttb: 'FTTB', copper: 'Copper', radio: 'Radio',
    mobile: 'Mobile', core: 'Core', ipran: 'IPRAN', tx: 'TX',
    power: 'Power', other: 'Other', unknown: 'Unknown',
  };
  const pl = (ticket.product_line || 'unknown').toLowerCase();

  const cells = [
    { icon: Tag, label: 'Product line', value: PL_LABELS[pl] || pl.toUpperCase() },
    { icon: MapPin, label: 'Region', value: ticket.region || 'N/A' },
    { icon: User, label: 'Customer', value: ticket.customer_name || ticket.customer || 'N/A' },
    { icon: Building, label: 'Tenant', value: ticket.tenant_name || 'N/A' },
    { icon: Phone, label: 'Contact Phone', value: ticket.customer_phone || 'N/A' },
    { icon: Mail, label: 'Contact Email', value: ticket.customer_email || 'N/A' },
    { icon: User, label: team ? 'Assigned Team' : 'Assigned Engineer', value: assigneeDisplay },
    { icon: Calendar, label: 'Created', value: fmt(ticket.created_at) },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard label="Status" value={pretty(ticket.status || 'new')} />
        <SummaryCard label="Priority" value={pretty(ticket.severity || 'info')} />
        <SummaryCard label="SLA" value={ticket.sla_breached ? 'Breached' : 'On track'} tone={ticket.sla_breached ? 'danger' : 'ok'} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/60">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <FileText size={16} className="text-blue-600" /> Job Details
        </h3>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          {cells.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                <Icon size={14} />
              </span>
              <div className="min-w-0">
                <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
                <dd className="truncate text-sm font-medium text-slate-900 dark:text-white">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/60">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <FileText size={16} className="text-blue-600" /> Description
        </h3>
        <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
          {ticket.description || 'No description provided.'}
        </p>
      </div>
    </div>
  );
}

function UpdatesTab({ events, comments, loading }) {
  const combined = useMemo(() => {
    const evs = (events || []).map((e) => ({
      id: `ev-${e.id}`, type: 'event', event_type: e.event_type,
      label: EVENT_LABEL[e.event_type] || pretty(e.event_type),
      actor: e.actor_name || 'System',
      timestamp: e.timestamp, metadata: e.metadata || {},
    }));
    const cms = (comments || []).map((c) => ({
      id: `cm-${c.id}`, type: 'comment', event_type: 'COMMENT',
      label: 'Comment added', actor: c.author_name || 'User',
      timestamp: c.created_at, metadata: { comment: c.comment },
    }));
    return [...evs, ...cms].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [events, comments]);

  if (loading && combined.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 py-16 text-center">
        <RefreshCw size={24} className="animate-spin text-slate-400" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading updates…</p>
      </div>
    );
  }

  if (combined.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 py-16 text-center">
        <Activity size={28} className="text-slate-300 dark:text-slate-600" />
        <p className="text-sm text-slate-500 dark:text-slate-400">No updates yet on this job.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {combined.map((item) => (
        <li key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                item.type === 'comment'
                  ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300'
                  : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
              }`}>
                {item.type === 'comment' ? <FileText size={14} /> : <Activity size={14} />}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  by <span className="font-medium text-slate-700 dark:text-slate-300">{item.actor}</span>
                </p>
                {item.metadata?.comment && (
                  <p className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-2.5 text-sm text-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                    {item.metadata.comment}
                  </p>
                )}
                {item.metadata?.reason_code && (
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                    Reason: <span className="font-medium">{item.metadata.reason_label || item.metadata.reason_code}</span>
                  </p>
                )}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">{fmt(item.timestamp)}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{relative(item.timestamp)}</p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function AssignmentTab({
  ticket, tech, team, technicians, teams, busy, isAssigned, isClosed, onAssign, onUnassign,
}) {
  const [search, setSearch] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const q = search.trim().toLowerCase();
  const ticketPL = (ticket.product_line || 'other').toLowerCase();
  const isOther = ticketPL === 'other' || ticketPL === 'unknown';

  const SPEC_TO_PL = {
    fiber: ['ftth', 'fttb'],
    routing: ['core', 'ipran'],
    wireless: ['radio', 'mobile'],
    transmission: ['tx', 'ipran'],
    power: ['power'],
    customer_premises: ['ftth', 'fttb'],
    noc: ['core', 'ipran', 'tx', 'mobile'],
    security: ['core'],
    datacenter: ['core', 'power'],
    general: ['other'],
  };

  const isQualified = (eng) => {
    const specs = (eng.specialties && eng.specialties.length > 0)
      ? eng.specialties.map((s) => s.toLowerCase())
      : [(eng.specialty || '').toLowerCase()];
    const qualified = new Set();
    specs.forEach((s) => (SPEC_TO_PL[s] || []).forEach((pl) => qualified.add(pl)));
    return qualified.has(ticketPL);
  };

  const PL_LABELS = {
    ftth: 'FTTH', fttb: 'FTTB', copper: 'Copper', radio: 'Radio',
    mobile: 'Mobile', core: 'Core', ipran: 'IPRAN', tx: 'TX',
    power: 'Power', other: 'Other', unknown: 'Other',
  };
  const plLabel = PL_LABELS[ticketPL] || ticketPL.toUpperCase();

  const filteredTeams = useMemo(() => {
    const assignable = teams.filter(
      (tm) => tm.is_active !== false || String(tm.id) === String(ticket.assigned_team_id)
    );
    if (!q) return assignable;
    return assignable.filter((tm) =>
      [tm.name, tm.lead_name, tm.lead, tm.description, tm.region]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [teams, q, ticket.assigned_team_id]);

  const filteredTechsAll = useMemo(() => {
    return technicians
      .filter((x) => (onlyAvailable ? (x.status || '').toLowerCase() === 'available' : true))
      .filter((x) => {
        if (!q) return true;
        return [x.name, x.email, x.specialty, x.region, x.status, ...(x.specialties || [])]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      });
  }, [technicians, q, onlyAvailable]);

  const qualifiedTechs = useMemo(
    () => filteredTechsAll.filter(isQualified).sort(
      (a, b) => Number((b.status || '').toLowerCase() === 'available') - Number((a.status || '').toLowerCase() === 'available') ||
        String(a.name).localeCompare(String(b.name))
    ),
    [filteredTechsAll, ticketPL]
  );
  const unqualifiedTechs = useMemo(
    () => filteredTechsAll.filter((x) => !isQualified(x)),
    [filteredTechsAll, ticketPL]
  );

  // Auto-expand non-matching engineers when ticket is "other" or 0 qualified
  const forceShowAll = isOther || qualifiedTechs.length === 0;
  const effectiveShowAll = forceShowAll || showAll;
  const displayedTechs = effectiveShowAll
    ? [...qualifiedTechs, ...unqualifiedTechs]
    : qualifiedTechs;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/60">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Wrench size={16} className="text-blue-600" /> Current assignment
        </h3>
        {isAssigned ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                {(team?.name || tech?.name || 'A').charAt(0).toUpperCase()}
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {team?.name || tech?.name || 'Assigned'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {team
                    ? `Team${team.member_count ? ` · ${team.member_count} member${team.member_count === 1 ? '' : 's'}` : ''}`
                    : tech?.status ? pretty(tech.status) : 'Status unknown'}
                </p>
              </div>
            </div>
            {!isClosed && (
              <button disabled={busy} onClick={() => onUnassign?.(ticket.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-red-400 hover:text-red-600 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">
                <UserMinus size={14} /> Unassign
              </button>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No engineer or team is assigned to this job yet. Pick one below to assign.
          </p>
        )}
      </div>

      {!isClosed && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/60">
          {/* Product-line banner */}
          <div className="mb-4 flex items-start gap-3 rounded-lg border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-500/30 dark:bg-indigo-500/10">
            <Tag size={16} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-300" />
            <div className="text-xs">
              <p className="font-semibold text-indigo-700 dark:text-indigo-300">Product line: {plLabel}</p>
              <p className="mt-0.5 text-indigo-600 dark:text-indigo-400">
                {isOther
                  ? `General / uncategorised — showing all ${filteredTechsAll.length} available engineer${filteredTechsAll.length !== 1 ? 's' : ''}`
                  : qualifiedTechs.length > 0
                    ? `${qualifiedTechs.length} engineer${qualifiedTechs.length !== 1 ? 's' : ''} qualified · showing only matching specialties`
                    : `No specialists for ${plLabel} — showing all available engineers so you can assign manually`}
              </p>
            </div>
          </div>

          {isOther && (
            <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300">
              <strong>Uncategorised ticket.</strong> No specialty filter is applied — assign any available engineer or team, or update the alert to classify it properly.
            </div>
          )}
          {!isOther && qualifiedTechs.length === 0 && unqualifiedTechs.length > 0 && (
            <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300">
              <strong>No qualified engineer available.</strong>{' '}
              All available engineers are shown below so you can override if needed.
            </div>
          )}

          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Users size={16} className="text-blue-600" /> Assign an engineer or team
          </h3>

          <div className="mb-3">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search teams or engineers"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900">
              <button type="button" onClick={() => setOnlyAvailable(false)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${!onlyAvailable ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}>
                All engineers
              </button>
              <button type="button" onClick={() => setOnlyAvailable(true)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${onlyAvailable ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}>
                Available only
              </button>
            </div>
            {!forceShowAll && unqualifiedTechs.length > 0 && (
              <button type="button" onClick={() => setShowAll((v) => !v)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">
                {showAll ? 'Hide' : 'Show'} {unqualifiedTechs.length} non-matching engineer{unqualifiedTechs.length !== 1 ? 's' : ''}
              </button>
            )}
          </div>

          <div className="mb-5">
            <p className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <span>Teams</span>
              <span className="font-normal normal-case text-slate-400">{filteredTeams.length}</span>
            </p>
            {filteredTeams.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {teams.length === 0 ? 'No teams have been created yet.' : 'No teams match the search.'}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {filteredTeams.map((tm) => {
                  const isCurrent = String(tm.id) === String(ticket.assigned_team_id);
                  const isSuspended = tm.is_active === false;
                  const leadName = tm.lead_name || tm.lead || null;
                  const members = tm.member_count ?? tm.members_count ?? (Array.isArray(tm.members) ? tm.members.length : null);
                  return (
                    <li key={tm.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isSuspended ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300' : 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300'}`}>
                          {String(tm.name || 'T').charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{tm.name}</p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {isSuspended ? 'Suspended · not assignable' : `${leadName ? `Lead: ${leadName}` : 'No lead'}${members != null ? ` · ${members} member${members === 1 ? '' : 's'}` : ''}`}
                          </p>
                        </div>
                      </div>
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                          <CheckCircle2 size={12} /> Assigned
                        </span>
                      ) : isSuspended ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-700 dark:bg-red-500/15 dark:text-red-300">
                          <X size={12} /> Unavailable
                        </span>
                      ) : (
                        <button disabled={busy} onClick={() => onAssign?.(ticket.id, `team:${tm.id}`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                          Assign <ChevronRight size={12} />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div>
            <p className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <span>{isOther ? `All engineers (${displayedTechs.length})` : `Qualified engineers for ${plLabel}`}</span>
              <span className="font-normal normal-case text-slate-400">{displayedTechs.length}</span>
            </p>
            {displayedTechs.length === 0 ? (
              <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50 p-4 text-sm text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300">
                No engineers available to assign. {technicians.length === 0 ? 'No engineers found for this tenant.' : 'All engineers are currently unavailable.'}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {displayedTechs.map((x) => {
                  const isCurrent = String(x.id) === String(ticket.assigned_technician_id);
                  const available = (x.status || '').toLowerCase() === 'available';
                  const qualified = isQualified(x);
                  const isFallback = forceShowAll && !qualified;
                  return (
                    <li key={x.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
                          {String(x.name || 'E').charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 truncate text-sm font-medium text-slate-900 dark:text-white">
                            {x.name}
                            {isFallback && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                                Fallback
                              </span>
                            )}
                            {!qualified && !forceShowAll && (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                Not qualified
                              </span>
                            )}
                          </p>
                          <p className="flex items-center gap-1 truncate text-xs text-slate-500 dark:text-slate-400">
                            <span className={`h-1.5 w-1.5 rounded-full ${available ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                            {pretty(x.status || 'unknown')}
                            {x.specialties?.length ? ` · ${x.specialties.join(', ')}` : (x.specialty ? ` · ${x.specialty}` : '')}
                          </p>
                        </div>
                      </div>
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                          <CheckCircle2 size={12} /> Assigned
                        </span>
                      ) : !qualified && !forceShowAll ? (
                        <span className="text-xs text-rose-500 dark:text-rose-400">Wrong specialty</span>
                      ) : (
                        <button disabled={busy} onClick={() => onAssign?.(ticket.id, `tech:${x.id}`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                          Assign <ChevronRight size={12} />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TimelineTab({ events, ticket, tech, team }) {
  const sorted = [...(events || [])].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  if (sorted.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 py-16 text-center">
        <Clock size={28} className="text-slate-300 dark:text-slate-600" />
        <p className="text-sm text-slate-500 dark:text-slate-400">No timeline events yet.</p>
      </div>
    );
  }
  return (
    <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5 dark:border-slate-700">
      {sorted.map((ev) => {
        const label = EVENT_LABEL[ev.event_type] || pretty(ev.event_type);
        return (
          <li key={ev.id} className="relative">
            <span className="absolute -left-[27px] flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white dark:border-slate-800">
              <CheckCircle2 size={10} />
            </span>
            <p className="text-sm font-medium text-slate-900 dark:text-white">{label}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {fmt(ev.timestamp)} · {relative(ev.timestamp)} · {ev.actor_name || 'System'}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

function SummaryCard({ label, value, tone }) {
  const toneClass =
    tone === 'danger'
      ? 'text-red-600 dark:text-red-400'
      : tone === 'ok'
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-slate-900 dark:text-white';
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 text-sm font-bold ${toneClass}`}>{value}</p>
    </div>
  );
}
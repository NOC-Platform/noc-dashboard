import { useEffect, useMemo, useState } from 'react';
import {
  X, Clock, MapPin, User, Wrench, AlertTriangle, ArrowUpRight, UserMinus,
  CheckCircle2, Building, Phone, Mail, FileText, Calendar, Tag, Activity,
  ShieldAlert, Users, ChevronRight, RefreshCw, Search,
} from 'lucide-react';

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
  in_progress:  'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  pending:      'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
  resolved:     'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  closed:       'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
};

const PRIORITY_STYLES = {
  disaster: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  high:     'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
  average:  'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  warning:  'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  info:     'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  low:      'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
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

  if (!ticket) return null;

  const tech = technicians.find((x) => String(x.id) === String(ticket.assigned_technician_id));
  const team = teams.find((x) => String(x.id) === String(ticket.assigned_team_id));

  const statusKey = (ticket.status || 'new').toLowerCase();
  const priorityKey = (ticket.severity || 'info').toLowerCase();
  const statusClass = STATUS_STYLES[statusKey] || STATUS_STYLES.new;
  const priorityClass = PRIORITY_STYLES[priorityKey] || PRIORITY_STYLES.info;

  const isAssigned = !!ticket.assigned_technician_id || !!ticket.assigned_team_id;
  const isClosed = statusKey === 'closed' || statusKey === 'resolved';

  return (
    <div className="fixed inset-0 z-[90] flex" role="dialog" aria-modal="true" aria-labelledby="ticket-modal-title">
      <div className="flex-1 bg-slate-900/50 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />

      <div className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl dark:bg-slate-800">
        {/* Header */}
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

          <button
            onClick={onClose}
            aria-label="Close details"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-200 px-6 dark:border-slate-700">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`relative flex items-center gap-1.5 whitespace-nowrap px-3 py-3 text-sm font-medium transition-colors focus:outline-none ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon size={15} />
                {label}
                {active && (
                  <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-t bg-blue-600 dark:bg-blue-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'overview' && <OverviewTab ticket={ticket} tech={tech} team={team} />}
          {tab === 'updates' && <UpdatesTab ticket={ticket} />}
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
          {tab === 'timeline' && <TimelineTab ticket={ticket} tech={tech} team={team} />}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3 dark:border-slate-700 dark:bg-slate-900/40">
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            Created {relative(ticket.created_at)} · Updated {relative(ticket.updated_at || ticket.created_at)}
          </p>
          <div className="flex items-center gap-2">
            {isAssigned && !isClosed && (
              <button
                disabled={busy}
                onClick={() => onUnassign?.(ticket.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-red-400 hover:text-red-600 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                <UserMinus size={14} /> Unassign
              </button>
            )}
            {!isClosed && (
              <button
                disabled={busy}
                onClick={() => onEscalate?.(ticket.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
              >
                <ArrowUpRight size={14} /> Escalate
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- tabs ---------- */

function OverviewTab({ ticket, tech, team }) {
  const assigneeDisplay = team?.name || tech?.name || (ticket.assigned_team_id ? 'Team assigned' : ticket.assigned_technician_id ? 'Assigned' : 'Unassigned');

  const cells = [
    { icon: Tag, label: 'Category', value: ticket.category || 'N/A' },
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

function UpdatesTab({ ticket }) {
  const updates = ticket.updates || ticket.comments || ticket.activity || [];
  if (!Array.isArray(updates) || updates.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 py-16 text-center">
        <Activity size={28} className="text-slate-300 dark:text-slate-600" />
        <p className="text-sm text-slate-500 dark:text-slate-400">No updates yet on this job.</p>
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {updates.map((u, i) => (
        <li key={u.id || i} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{u.author_name || u.author || 'System'}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{relative(u.created_at)}</p>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{u.message || u.text || u.note}</p>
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

  const q = search.trim().toLowerCase();

  const filteredTeams = useMemo(() => {
    // Exclude suspended teams from the assignable list (but keep the current one visible)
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

  const filteredTechs = useMemo(() => {
    return technicians
      .filter((x) => (onlyAvailable ? x.status === 'available' : true))
      .filter((x) => {
        if (!q) return true;
        return [x.name, x.email, x.specialty, x.region, x.status]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      })
      .slice()
      .sort(
        (a, b) =>
          Number(b.status === 'available') - Number(a.status === 'available') ||
          String(a.name).localeCompare(String(b.name))
      );
  }, [technicians, q, onlyAvailable]);

  return (
    <div className="space-y-5">
      {/* Current assignment */}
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
                    : tech?.status
                    ? pretty(tech.status)
                    : 'Status unknown'}
                </p>
              </div>
            </div>
            {!isClosed && (
              <button
                disabled={busy}
                onClick={() => onUnassign?.(ticket.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-red-400 hover:text-red-600 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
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
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Users size={16} className="text-blue-600" /> Assign an engineer or team
          </h3>

          {/* Search */}
          <div className="mb-3">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search teams or engineers"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Availability toggle */}
          <div className="mb-4 inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setOnlyAvailable(false)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                !onlyAvailable
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              All engineers
            </button>
            <button
              type="button"
              onClick={() => setOnlyAvailable(true)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                onlyAvailable
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Available only
            </button>
          </div>

          {/* Teams */}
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
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isSuspended
                            ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                            : 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300'
                        }`}>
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
                        <button
                          disabled={busy}
                          onClick={() => onAssign?.(ticket.id, `team:${tm.id}`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          Assign <ChevronRight size={12} />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Engineers */}
          <div>
            <p className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <span>Engineers</span>
              <span className="font-normal normal-case text-slate-400">{filteredTechs.length}</span>
            </p>
            {filteredTechs.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {technicians.length === 0 ? 'No engineers available.' : 'No engineers match the search.'}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {filteredTechs.map((x) => {
                  const isCurrent = String(x.id) === String(ticket.assigned_technician_id);
                  const available = x.status === 'available';
                  return (
                    <li key={x.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
                          {String(x.name || 'E').charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{x.name}</p>
                          <p className="flex items-center gap-1 truncate text-xs text-slate-500 dark:text-slate-400">
                            <span className={`h-1.5 w-1.5 rounded-full ${available ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                            {pretty(x.status || 'unknown')}
                            {x.specialty ? ` · ${x.specialty}` : ''}
                          </p>
                        </div>
                      </div>
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                          <CheckCircle2 size={12} /> Assigned
                        </span>
                      ) : (
                        <button
                          disabled={busy}
                          onClick={() => onAssign?.(ticket.id, `tech:${x.id}`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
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

function TimelineTab({ ticket, tech, team }) {
  const events = [
    { label: 'Job created', at: ticket.created_at, icon: FileText },
    ticket.assigned_at && {
      label: `Assigned to ${team?.name || tech?.name || 'engineer'}`,
      at: ticket.assigned_at,
      icon: User,
    },
    ticket.pended_at && { label: 'Moved to pending', at: ticket.pended_at, icon: Clock },
    ticket.resolved_at && { label: 'Resolved', at: ticket.resolved_at, icon: CheckCircle2 },
    ticket.updated_at && { label: 'Last updated', at: ticket.updated_at, icon: RefreshCw },
  ].filter(Boolean);

  return (
    <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5 dark:border-slate-700">
      {events.map(({ label, at, icon: Icon }, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[27px] flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white dark:border-slate-800">
            <Icon size={10} />
          </span>
          <p className="text-sm font-medium text-slate-900 dark:text-white">{label}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{fmt(at)} · {relative(at)}</p>
        </li>
      ))}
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
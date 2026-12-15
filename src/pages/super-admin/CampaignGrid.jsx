import { useState, useMemo, useEffect } from 'react';
import { Mail, Plus, Edit, Trash2, Search, X, ChevronLeft, ChevronRight, Star, Save } from 'lucide-react';
import { GLOBAL_TEMPLATES, TENANT_TEMPLATES } from './EmailTemplates';

const PAGE_SIZE = 3;
const FILTERS = ['all', 'draft', 'tested', 'sent'];

const STATUS_STYLES = {
  sent: 'bg-emerald-500/10 text-emerald-500',
  tested: 'bg-orange-500/10 text-orange-500',
  draft: 'bg-slate-500/10 text-slate-500',
};

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : null;

function Thumb({ html, isDark }) {
  if (!html) {
    return (
      <div className={`h-full w-full flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-600' : 'bg-slate-100 text-slate-300'}`}>
        <Mail size={36} />
      </div>
    );
  }
  return (
    <iframe
      title="Email preview"
      sandbox=""
      loading="lazy"
      tabIndex={-1}
      scrolling="no"
      srcDoc={`<style>html,body{margin:0;overflow:hidden}</style>${html}`}
      className="border-0 pointer-events-none bg-white"
      style={{ width: '150%', height: '150%', transform: 'scale(0.6667)', transformOrigin: '0 0' }}
    />
  );
}

export default function CampaignGrid({
  campaigns, loading, isDark, onCreate, onEdit, onDelete,
  createLabel = 'New Email', emptyTitle = 'No emails yet', emptyText = 'Create your first email to get started.',
  getAudienceLabel,
  activeTemplateIds = [],
  onActiveTemplatesChange,
  onSaveActiveTemplates,
  customTemplates = [],
}) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  // Determine which template set to show based on the createLabel
  const isTenantView = createLabel?.toLowerCase().includes('custom') || createLabel?.toLowerCase().includes('tenant');

  // Merge built-in + custom templates
  const builtInTemplates = isTenantView ? TENANT_TEMPLATES : GLOBAL_TEMPLATES;
  const customList = (customTemplates || []).map(ct => ({
    id: `custom-${ct.id}`,
    name: ct.name,
    category: ct.category || 'Custom',
    previewColor: '#6366f1',
    isCustom: true,
    isSystem: false,
  }));
  const templates = [...builtInTemplates, ...customList];

  const statusOf = (c) => (c.status || 'draft').toLowerCase();

  const counts = useMemo(() => {
    const base = { all: campaigns.length, draft: 0, tested: 0, sent: 0 };
    campaigns.forEach(c => { const s = statusOf(c); if (base[s] !== undefined) base[s] += 1; });
    return base;
  }, [campaigns]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter(c => {
      if (status !== 'all' && statusOf(c) !== status) return false;
      if (!q) return true;
      return (c.name || '').toLowerCase().includes(q) || (c.subject || '').toLowerCase().includes(q);
    });
  }, [campaigns, search, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  useEffect(() => { setPage(1); }, [search, status]);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const surface = isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200';
  const muted = isDark ? 'text-slate-400' : 'text-slate-500';

  const toggleTemplate = (id) => {
    if (!onActiveTemplatesChange) return;
    const next = activeTemplateIds.includes(id)
      ? activeTemplateIds.filter(x => x !== id)
      : [...activeTemplateIds, id];
    onActiveTemplatesChange(next);
  };

  const featuredStrip = onActiveTemplatesChange ? (
    <div className={`rounded-xl border p-4 ${surface}`}>
      <div className="flex justify-between items-start gap-3 mb-3 flex-wrap">
        <div>
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Star size={14} className="text-amber-500" fill="currentColor" />
            Featured Templates
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
              {activeTemplateIds.length} active
            </span>
          </h3>
          <p className={`text-xs mt-1 ${muted}`}>
            {isTenantView
              ? 'Templates marked as featured appear at the top of the template picker and are used by automated emails like the tenant welcome email.'
              : 'Templates marked as featured appear at the top when creating a new broadcast.'}
          </p>
        </div>
        {onSaveActiveTemplates && (
          <button
            onClick={onSaveActiveTemplates}
            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shrink-0"
          >
            <Save size={12} /> Save Featured
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {templates.map(t => {
          const active = activeTemplateIds.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => toggleTemplate(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 ${
                active
                  ? 'bg-amber-500/10 border-amber-500 text-amber-500 ring-1 ring-amber-500/30'
                  : isDark
                    ? 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-600'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
              title={t.category}
            >
              <Star size={11} fill={active ? 'currentColor' : 'none'} />
              {t.name}
              {t.isCustom && <span className="text-[9px] uppercase opacity-60 ml-0.5">custom</span>}
              {t.isSystem && <span className="text-[9px] uppercase opacity-60 ml-0.5">auto</span>}
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  if (loading) {
    return (
      <div className="space-y-5">
        {featuredStrip}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2].map(i => (
            <div key={i} className={`h-72 rounded-xl border animate-pulse ${surface}`} />
          ))}
        </div>
      </div>
    );
  }

  if (campaigns.length === 0) {
    return (
      <div className="space-y-5">
        {featuredStrip}
        <div className={`p-12 text-center rounded-xl border ${surface}`}>
          <Mail size={48} className={`mx-auto mb-4 ${isDark ? 'text-slate-700' : 'text-slate-300'}`} />
          <h3 className="text-lg font-bold mb-2">{emptyTitle}</h3>
          <p className={`text-sm mb-6 ${muted}`}>{emptyText}</p>
          <button onClick={onCreate} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold">{createLabel}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {featuredStrip}

      <div className="flex flex-wrap items-center gap-3">
        <div className={`flex p-1 rounded-lg ${isDark ? 'bg-slate-900' : 'bg-slate-100'}`}>
          {FILTERS.map(f => (
            <button
              key={f}
              type="button"
              onClick={() => setStatus(f)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize transition flex items-center gap-1.5
                ${status === f
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}
            >
              {f}
              <span className={`text-[10px] ${status === f ? 'text-white/80' : muted}`}>{counts[f]}</span>
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 ${muted}`} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or subject…"
            className={`w-full pl-9 pr-8 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-indigo-500/40 ${isDark ? 'bg-slate-900 border-slate-700 text-white placeholder:text-slate-500' : 'bg-white border-slate-300'}`}
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-black/10" aria-label="Clear search">
              <X size={14} className={muted} />
            </button>
          )}
        </div>

        <button onClick={onCreate} className="ml-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold flex items-center gap-2">
          <Plus size={16} /> {createLabel}
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className={`p-10 text-center rounded-xl border ${surface}`}>
          <p className="font-bold mb-1">No emails match</p>
          <p className={`text-sm ${muted}`}>Try a different search or filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visible.map(c => {
            const s = statusOf(c);
            const audience = getAudienceLabel ? getAudienceLabel(c) : null;
            const when = c.sent_at ? `Sent ${new Date(c.sent_at).toLocaleString()} to ${c.recipient_count ?? 0} admins`
              : formatDate(c.updated_at || c.created_at) ? `Edited ${formatDate(c.updated_at || c.created_at)}` : null;

            return (
              <div key={c.id} className={`group rounded-xl border overflow-hidden flex flex-col transition-shadow hover:shadow-lg ${surface}`}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onEdit(c)}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEdit(c); } }}
                  className={`relative h-44 overflow-hidden border-b cursor-pointer ${isDark ? 'border-slate-800' : 'border-slate-200'}`}
                  aria-label={`Edit ${c.name}`}
                >
                  <Thumb html={c.html_body} isDark={isDark} />
                  <div className="absolute inset-0 bg-indigo-500/0 group-hover:bg-indigo-500/5 transition-colors" />
                </div>

                <div className="p-4 flex-1 space-y-2 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-bold truncate" title={c.name}>{c.name}</h3>
                    <span className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${STATUS_STYLES[s] || STATUS_STYLES.draft}`}>{s}</span>
                  </div>
                  <p className={`text-sm truncate ${muted}`} title={c.subject}>Subject: {c.subject || '(none)'}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {audience && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-500/10 text-indigo-500">{audience}</span>
                    )}
                    {when && <span className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{when}</span>}
                  </div>
                </div>

                <div className={`px-4 py-2.5 border-t flex items-center justify-between ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <button onClick={() => onEdit(c)} className={`px-2.5 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>
                    <Edit size={14} /> Edit
                  </button>
                  <button onClick={() => onDelete(c.id)} className="px-2.5 py-1.5 rounded-lg text-sm font-semibold text-red-500 hover:bg-red-500/10 flex items-center gap-1.5">
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className={`text-xs ${muted}`}>
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className={`p-2 rounded-lg border disabled:opacity-40 ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-3 text-sm font-semibold">{page} / {totalPages}</span>
            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage(p => p + 1)}
              className={`p-2 rounded-lg border disabled:opacity-40 ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
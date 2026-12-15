import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import {
  Save, Send, X, Eye, FileText, CheckCircle, AlertCircle, Trash2, ArrowLeft,
  LayoutTemplate, Bold, Italic, List, ListOrdered, Link as LinkIcon, Palette,
  ChevronDown, ChevronUp, Upload, Search, RotateCcw, Building2, Factory, Users,
  Undo2, Redo2, Baseline, ImagePlus, Image as ImageIcon, Star, Bookmark
} from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import { GLOBAL_TEMPLATES, TENANT_TEMPLATES, PLACEHOLDER_IMAGE } from './EmailTemplates';

const CONTENT_CSS = `
.eb-content h1 { font-size: 1.875rem; font-weight: 700; line-height: 1.2; margin: 0.75em 0 0.4em; }
.eb-content h2 { font-size: 1.5rem;   font-weight: 700; line-height: 1.25; margin: 0.75em 0 0.4em; }
.eb-content h3 { font-size: 1.25rem;  font-weight: 700; line-height: 1.3; margin: 0.75em 0 0.4em; }
.eb-content h4 { font-size: 1.1rem;   font-weight: 700; line-height: 1.3; margin: 0.75em 0 0.4em; }
.eb-content h5 { font-size: 0.95rem;  font-weight: 700; line-height: 1.3; margin: 0.75em 0 0.4em; }
.eb-content p  { margin: 0 0 0.75em; }
.eb-content ul { list-style: disc;    padding-left: 1.5rem; margin: 0 0 0.75em; }
.eb-content ol { list-style: decimal; padding-left: 1.5rem; margin: 0 0 0.75em; }
.eb-content li { margin: 0.2em 0; }
.eb-content b, .eb-content strong { font-weight: 700; }
.eb-content i, .eb-content em { font-style: italic; }
.eb-content a  { color: #2563eb; text-decoration: underline; }
.eb-content blockquote { border-left: 3px solid #cbd5e1; padding-left: 1rem; margin: 0 0 0.75em; color: #64748b; }
.eb-content:empty::before { content: attr(data-placeholder); color: #94a3b8; pointer-events: none; }
.eb-content img { max-width: 100%; height: auto; }
div[contenteditable] img { cursor: pointer; }
div[contenteditable] img[data-eb-selected] { outline: 3px solid #6366f1; outline-offset: 2px; }
`;

const TEXT_COLORS = [
  '#000000', '#1e293b', '#64748b', '#94a3b8', '#ffffff', '#dc2626', '#ea580c', '#d97706',
  '#16a34a', '#059669', '#0891b2', '#2563eb', '#4f46e5', '#7c3aed', '#db2777', '#be123c',
];

const stripMarks = (html) => html.replace(/\sdata-eb-(selected|new)="[^"]*"/g, '');

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

function ElementPanel({ isDark, selected, onApply, onRemove, onClose }) {
  const el = selected.el;
  const isImg = selected.type === 'img';
  const currentSrc = isImg ? (el.getAttribute('src') || '') : '';
  const embedded = currentSrc.startsWith('data:');

  const [url, setUrl] = useState(isImg ? (embedded ? '' : currentSrc) : (el.getAttribute('href') || ''));
  const [alt, setAlt] = useState(isImg ? (el.getAttribute('alt') || '') : '');
  const [width, setWidth] = useState(isImg ? (el.style.width || '100%') : '');
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const widths = ['100%', '75%', '50%', '33%', '25%'];
  if (width && !widths.includes(width)) widths.unshift(width);

  const inputCls = `w-full border rounded-md px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500/40 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`;

  const apply = () => {
    if (isImg) {
      if (!url.trim() && !embedded) return setError('Enter an image URL or upload a file.');
      onApply({ src: url.trim() || undefined, alt, width });
    } else {
      onApply({ href: url.trim() });
    }
    setError('');
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Please choose an image file.');
    if (file.size > 1024 * 1024) return setError('Image must be under 1MB.');
    const reader = new FileReader();
    reader.onloadend = () => { onApply({ src: reader.result, alt, width }); setUrl(''); setError(''); };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className={`flex flex-wrap items-end gap-3 p-3 border-b text-xs ${isDark ? 'border-slate-700 bg-indigo-500/5' : 'border-slate-200 bg-indigo-50/70'}`}>
      <div className="flex items-center gap-2 font-bold text-indigo-500 w-full">
        {isImg ? <ImageIcon size={14} /> : <LinkIcon size={14} />}
        {isImg ? 'Edit image' : 'Edit link / button'}
        <button type="button" onClick={onClose} className="ml-auto p-1 rounded hover:bg-black/10" aria-label="Close"><X size={14} /></button>
      </div>

      <label className="flex-1 min-w-[220px]">
        <span className="block mb-1 font-medium">{isImg ? 'Image URL' : 'Link URL'}</span>
        <input
          type="text"
          value={url}
          onChange={e => setUrl(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); apply(); } }}
          placeholder={isImg ? 'https://yourdomain.com/images/banner.png' : 'https://…'}
          className={inputCls}
        />
      </label>

      {isImg && (
        <>
          <label className="w-40">
            <span className="block mb-1 font-medium">Alt text</span>
            <input type="text" value={alt} onChange={e => setAlt(e.target.value)} placeholder="Describe the image" className={inputCls} />
          </label>
          <label className="w-24">
            <span className="block mb-1 font-medium">Width</span>
            <select value={width} onChange={e => setWidth(e.target.value)} className={inputCls}>
              {widths.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </label>
          <input type="file" accept="image/*" ref={fileRef} onChange={handleFile} className="hidden" />
          <button type="button" onClick={() => fileRef.current?.click()} className={`px-3 py-1.5 rounded-md border font-bold flex items-center gap-1.5 ${isDark ? 'border-slate-600 hover:bg-slate-800' : 'border-slate-300 bg-white hover:bg-slate-50'}`}>
            <Upload size={13} /> Upload
          </button>
        </>
      )}

      <button type="button" onClick={apply} className="px-3 py-1.5 rounded-md font-bold bg-indigo-600 hover:bg-indigo-500 text-white">Apply</button>
      {isImg && (
        <button type="button" onClick={onRemove} className="px-3 py-1.5 rounded-md font-bold text-red-500 hover:bg-red-500/10 flex items-center gap-1.5">
          <Trash2 size={13} /> Remove
        </button>
      )}
    </div>
  );
}

function AudiencePicker({
  isDark, audience, tenants, industries, search, setSearch,
  onSetType, onToggle, onSelectMany, onClearType, onResetAll
}) {
  const [open, setOpen] = useState(true);
  const type = audience.type === 'industries' ? 'industries' : 'tenants';

  const tenantIds = audience.tenant_ids || [];
  const industryIds = audience.industry_ids || [];
  const totalSelected = tenantIds.length + industryIds.length;

  const items = type === 'tenants'
    ? tenants.map(t => ({ id: t.id, label: t.company_name || '(Unnamed tenant)' }))
    : industries.map(i => ({ id: i.id, label: i.name || '(Unnamed industry)' }));
  const selectedIds = type === 'tenants' ? tenantIds : industryIds;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? items.filter(i => i.label.toLowerCase().includes(q)) : items;
  }, [tenants, industries, type, search]);

  const allShownSelected = filtered.length > 0 && filtered.every(i => selectedIds.includes(i.id));

  const chips = [
    ...tenantIds.map(id => ({ kind: 'tenants', id, label: tenants.find(t => t.id === id)?.company_name })),
    ...industryIds.map(id => ({ kind: 'industries', id, label: industries.find(i => i.id === id)?.name })),
  ].filter(c => c.label);

  const border = isDark ? 'border-slate-800' : 'border-slate-200';
  const muted = isDark ? 'text-slate-400' : 'text-slate-500';

  const Tab = ({ value, icon: Icon, label, count }) => {
    const active = type === value;
    return (
      <button
        type="button"
        onClick={() => onSetType(value)}
        className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-md transition
          ${active
            ? 'bg-indigo-600 text-white shadow-sm'
            : isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
      >
        <Icon size={15} />
        {label}
        <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold
          ${active ? 'bg-white/20 text-white' : isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-600'}`}>
          {count}
        </span>
      </button>
    );
  };

  return (
    <div className={`rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
      <div className="flex items-center justify-between gap-3 p-4">
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          className="flex items-center gap-3 text-left flex-1 min-w-0"
        >
          <div className={`p-2 rounded-lg ${isDark ? 'bg-indigo-500/10 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
            <Users size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold">Target audience</p>
            <p className={`text-xs ${muted}`}>
              {totalSelected === 0
                ? 'No recipients selected yet'
                : `${tenantIds.length} tenant${tenantIds.length === 1 ? '' : 's'} · ${industryIds.length} industr${industryIds.length === 1 ? 'y' : 'ies'} selected`}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {totalSelected > 0 && (
            <button
              type="button"
              onClick={onResetAll}
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 text-red-500 hover:bg-red-500/10 transition"
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(o => !o)}
            className={`p-1.5 rounded-lg ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
          >
            {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="px-4 pb-3 flex flex-wrap gap-1.5">
          {chips.map(c => (
            <span
              key={`${c.kind}-${c.id}`}
              className={`inline-flex items-center gap-1 pl-2 pr-1 py-1 text-xs rounded-md font-semibold border
                ${c.kind === 'tenants'
                  ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/30'
                  : 'bg-violet-500/10 text-violet-500 border-violet-500/30'}`}
            >
              {c.kind === 'tenants' ? <Building2 size={11} /> : <Factory size={11} />}
              {c.label}
              <button type="button" onClick={() => onToggle(c.kind, c.id)} className="p-0.5 rounded hover:bg-black/10">
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div className={`p-4 space-y-3 border-t ${border}`}>
          <div className={`flex gap-1 p-1 rounded-lg ${isDark ? 'bg-slate-900' : 'bg-slate-100'}`}>
            <Tab value="tenants" icon={Building2} label="Tenants" count={tenantIds.length} />
            <Tab value="industries" icon={Factory} label="Industries" count={industryIds.length} />
          </div>

          <div className="relative">
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 ${muted}`} size={15} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={`Search ${type}…`}
              className={`w-full pl-9 pr-9 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-indigo-500/40
                ${isDark ? 'bg-slate-900 border-slate-700 text-white placeholder:text-slate-500' : 'bg-white border-slate-300'}`}
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className={muted}>
              {filtered.length} {search ? 'match' + (filtered.length === 1 ? '' : 'es') : 'available'}
              {selectedIds.length > 0 && ` · ${selectedIds.length} selected`}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={filtered.length === 0}
                onClick={() => onSelectMany(type, filtered.map(i => i.id), !allShownSelected)}
                className="px-2 py-1 rounded font-bold text-indigo-500 hover:bg-indigo-500/10 disabled:opacity-40"
              >
                {allShownSelected ? 'Deselect shown' : search ? 'Select shown' : 'Select all'}
              </button>
              {selectedIds.length > 0 && (
                <button type="button" onClick={() => onClearType(type)} className="px-2 py-1 rounded font-bold text-red-500 hover:bg-red-500/10">
                  Clear {type}
                </button>
              )}
            </div>
          </div>

          <div className={`max-h-64 overflow-y-auto rounded-lg border divide-y
            ${isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'}`}>
            {filtered.length === 0 ? (
              <p className={`text-sm text-center py-8 ${muted}`}>
                {search ? `No ${type} match "${search}".` : `No ${type} available.`}
              </p>
            ) : (
              filtered.map(item => {
                const checked = selectedIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer text-sm transition-colors
                      ${checked
                        ? isDark ? 'bg-indigo-500/10' : 'bg-indigo-50'
                        : isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'}`}
                  >
                    <input type="checkbox" checked={checked} onChange={() => onToggle(type, item.id)} className="w-4 h-4 rounded accent-indigo-600" />
                    <span className={`truncate ${checked ? 'font-semibold' : ''}`}>{item.label}</span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Email builder                                                      */
/* ------------------------------------------------------------------ */
export default function EmailBuilder({
  campaign, tenants = [], industries = [], customTemplates = [],
  onBack, onSave, isTenantView, activeTemplateIds = []
}) {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const token = localStorage.getItem('super_admin_token');

  const initialAudience = campaign?.audience || { type: isTenantView ? 'tenants' : 'all', tenant_ids: [], industry_ids: [] };

  const [form, setForm] = useState(campaign || {
    name: '', subject: '', html_body: '',
    audience: initialAudience,
    attachments: []
  });

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [sending, setSending] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [showTestModal, setShowTestModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(!campaign?.id && !campaign?.html_body);
  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateCategory, setTemplateCategory] = useState('Custom');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [themeColor, setThemeColor] = useState('#2563EB');
  const [audienceSearch, setAudienceSearch] = useState('');
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [textColor, setTextColor] = useState('#dc2626');
  const [selected, setSelected] = useState(null);

  const fileInputRef = useRef(null);
  const editorRef = useRef(null);
  const colorMenuRef = useRef(null);
  const brandRef = useRef('#2563EB');
  const savedRangeRef = useRef(null);
  const editorHtmlRef = useRef(campaign?.html_body || '');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const builtInTemplates = isTenantView ? TENANT_TEMPLATES : GLOBAL_TEMPLATES;
  const customList = (customTemplates || []).map(ct => ({
    id: `custom-${ct.id}`,
    name: ct.name,
    category: ct.category || 'Custom',
    previewColor: '#6366f1',
    isCustom: true,
    fn: () => ({ subject: ct.subject, html: ct.html_body }),
  }));

  // Sort: featured first, then built-in, then custom
  const allTemplates = [...builtInTemplates, ...customList];
  const sortedTemplates = [...allTemplates].sort((a, b) => {
    const aF = activeTemplateIds.includes(a.id) ? 0 : 1;
    const bF = activeTemplateIds.includes(b.id) ? 0 : 1;
    if (aF !== bF) return aF - bF;
    return 0;
  });

  const audience = form.audience || initialAudience;
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = editorHtmlRef.current;
    }
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { /* not supported */ }
  }, []);

  useEffect(() => {
    const onSelectionChange = () => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount && editorRef.current?.contains(sel.anchorNode)) {
        savedRangeRef.current = sel.getRangeAt(0).cloneRange();
      }
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, []);

  useEffect(() => {
    if (!showColorMenu) return;
    const onDown = (e) => {
      if (colorMenuRef.current && !colorMenuRef.current.contains(e.target)) setShowColorMenu(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [showColorMenu]);

  const showMsg = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const isValidToken = () => {
    if (!token || token === 'undefined' || token === 'null') {
      showMsg('error', 'Session expired. Please log out and log back in.');
      return false;
    }
    return true;
  };

  const syncEditor = useCallback(() => {
    if (!editorRef.current) return;
    const html = stripMarks(editorRef.current.innerHTML);
    editorHtmlRef.current = html;
    setForm(prev => (prev.html_body === html ? prev : { ...prev, html_body: html }));
  }, []);

  const applyTemplate = (templateFn) => {
    const { subject, html } = templateFn({ companyName: 'NOC Platform', primaryColor: themeColor });
    editorHtmlRef.current = html;
    if (editorRef.current) editorRef.current.innerHTML = html;
    setForm(prev => ({ ...prev, subject, html_body: html, name: prev.name || 'New Campaign' }));
    setSelected(null);
    setShowTemplateModal(false);
    showMsg('success', 'Template loaded.');
  };

  const execCmd = (command, value = null) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const sel = window.getSelection();
    const insideEditor = sel.rangeCount && editor.contains(sel.anchorNode);
    if (!insideEditor) {
      sel.removeAllRanges();
      if (savedRangeRef.current) {
        sel.addRange(savedRangeRef.current);
      } else {
        const range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);
        sel.addRange(range);
      }
    }
    if (command === 'foreColor') document.execCommand('styleWithCSS', false, true);
    document.execCommand(command, false, value);
    if (command === 'foreColor') document.execCommand('styleWithCSS', false, false);
    syncEditor();
  };

  const handleHeadingChange = (e) => {
    const val = e.target.value;
    if (!val) return;
    execCmd('formatBlock', `<${val}>`);
  };

  const handleEditorClick = (e) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.querySelectorAll('[data-eb-selected]').forEach(n => n.removeAttribute('data-eb-selected'));
    const target = e.target;
    const imgEl = target.closest ? target.closest('img') : null;
    if (imgEl && editor.contains(imgEl)) {
      imgEl.setAttribute('data-eb-selected', 'true');
      setSelected({ type: 'img', el: imgEl, key: Date.now() });
      return;
    }
    const aEl = target.closest ? target.closest('a') : null;
    if (aEl && editor.contains(aEl)) {
      setSelected({ type: 'a', el: aEl, key: Date.now() });
      return;
    }
    setSelected(null);
  };

  const closePanel = () => {
    editorRef.current?.querySelectorAll('[data-eb-selected]').forEach(n => n.removeAttribute('data-eb-selected'));
    setSelected(null);
  };

  const applyToSelected = (changes) => {
    const el = selected?.el;
    if (!el || !editorRef.current?.contains(el)) return;
    if (selected.type === 'img') {
      if (changes.src) el.setAttribute('src', changes.src);
      if (changes.alt !== undefined) el.setAttribute('alt', changes.alt);
      if (changes.width) {
        el.style.width = changes.width;
        el.style.marginLeft = 'auto';
        el.style.marginRight = 'auto';
      }
    } else if (changes.href !== undefined) {
      el.setAttribute('href', changes.href);
    }
    syncEditor();
  };

  const removeSelected = () => {
    const el = selected?.el;
    if (el && editorRef.current?.contains(el)) el.remove();
    setSelected(null);
    syncEditor();
  };

  const insertImage = () => {
    execCmd('insertHTML', `<img data-eb-new="1" src="${PLACEHOLDER_IMAGE}" alt="Image" width="520" style="display:block;width:100%;max-width:520px;height:auto;border:0;border-radius:8px;margin:16px 0;" />`);
    const el = editorRef.current?.querySelector('img[data-eb-new]');
    if (el) {
      el.removeAttribute('data-eb-new');
      el.setAttribute('data-eb-selected', 'true');
      setSelected({ type: 'img', el, key: Date.now() });
      syncEditor();
    }
  };

  const handleThemeColorChange = (next) => {
    const prev = brandRef.current;
    brandRef.current = next;
    setThemeColor(next);
    const editor = editorRef.current;
    if (!editor) return;
    const html = stripMarks(editor.innerHTML)
      .replace(new RegExp(prev, 'gi'), next)
      .replace(new RegExp(hexToRgb(prev).replace(/[()]/g, '\\$&'), 'gi'), next);
    editor.innerHTML = html;
    setSelected(null);
    syncEditor();
  };

  const confirmPlaceholders = () => {
    const html = editorHtmlRef.current || form.html_body || '';
    const hasLeftovers = /\[[A-Za-z][^\]<>]{0,40}\]/.test(html) || html.includes('placehold.co');
    return !hasLeftovers || window.confirm('This email still has template placeholders. Send anyway?');
  };

  const applyTextColor = (color, closeMenu = true) => {
    setTextColor(color);
    execCmd('foreColor', color);
    if (closeMenu) setShowColorMenu(false);
  };

  const handleAddLink = () => {
    const url = window.prompt('Enter URL:');
    if (url) execCmd('createLink', url);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return showMsg('error', 'Attachment must be < 3MB.');
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result.split(',')[1];
      setForm(prev => ({ ...prev, attachments: [...(prev.attachments || []), { filename: file.name, content: base64 }] }));
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = async () => {
    if (!isValidToken()) return;
    const currentHtml = editorHtmlRef.current || form.html_body;
    if (!form.name || !form.subject || !currentHtml) {
      return showMsg('error', 'Name, Subject, and Body are required.');
    }
    setSaving(true);
    try {
      const payload = { ...form, html_body: currentHtml, scope: isTenantView ? 'tenant' : 'global' };
      if (form.id) {
        await axios.put(`${API_URL}/email-services/campaigns/${form.id}`, payload, authHeaders);
        const refreshed = await axios.get(`${API_URL}/email-services/campaigns/${form.id}`, authHeaders);
        setForm(refreshed.data);
        editorHtmlRef.current = refreshed.data.html_body || '';
        setSelected(null);
        if (editorRef.current) editorRef.current.innerHTML = refreshed.data.html_body || '';
      } else {
        const res = await axios.post(`${API_URL}/email-services/campaigns`, payload, authHeaders);
        setForm(prev => ({ ...prev, id: res.data.id }));
      }
      showMsg('success', 'Campaign saved.');
      onSave();
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to save.');
    } finally { setSaving(false); }
  };

  const handleSendTest = async () => {
    if (!testEmail) return showMsg('error', 'Enter a test email address.');
    if (!isValidToken()) return;
    setTesting(true);
    try {
      await axios.post(`${API_URL}/email-services/test-send`, {
        recipient_email: testEmail,
        subject: form.subject,
        html_body: editorHtmlRef.current || form.html_body,
        text_body: '',
        attachments: form.attachments || [],
      }, authHeaders);
      showMsg('success', `Test email sent to ${testEmail}!`);
      setShowTestModal(false);
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to send test.');
    } finally { setTesting(false); }
  };

  const handleSendReal = async () => {
    if (!form.id) return showMsg('error', 'Save the campaign before sending.');
    if (!isValidToken()) return;
    if (!confirmPlaceholders()) return;
    if (!window.confirm(`Send to ${isTenantView ? 'selected recipients' : 'ALL TENANTS'}? This cannot be undone.`)) return;
    setSending(true);
    try {
      const res = await axios.post(`${API_URL}/email-services/campaigns/${form.id}/send`, {}, authHeaders);
      showMsg('success', `Sent to ${res.data.sent} recipients!`);
      onSave();
      setTimeout(() => onBack(), 2000);
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to send.');
    } finally { setSending(false); }
  };

  const handleSaveAndSend = async () => {
    if (!isValidToken()) return;
    const currentHtml = editorHtmlRef.current || form.html_body;
    if (!form.name || !form.subject || !currentHtml) {
      return showMsg('error', 'Name, Subject, and Body are required.');
    }
    setSaving(true);
    let campaignId = form.id;
    try {
      const payload = { ...form, html_body: currentHtml, scope: isTenantView ? 'tenant' : 'global' };
      if (campaignId) {
        await axios.put(`${API_URL}/email-services/campaigns/${campaignId}`, payload, authHeaders);
      } else {
        const res = await axios.post(`${API_URL}/email-services/campaigns`, payload, authHeaders);
        campaignId = res.data.id;
        setForm(prev => ({ ...prev, id: campaignId }));
      }
      if (!confirmPlaceholders() || !window.confirm(`Send to ${isTenantView ? 'selected recipients' : 'ALL TENANTS'}? This cannot be undone.`)) {
        setSaving(false);
        return;
      }
      setSending(true);
      const sendRes = await axios.post(`${API_URL}/email-services/campaigns/${campaignId}/send`, {}, authHeaders);
      showMsg('success', `Sent to ${sendRes.data.sent} recipients!`);
      onSave();
      setTimeout(() => onBack(), 2000);
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to save or send.');
    } finally {
      setSaving(false);
      setSending(false);
    }
  };

  /* ─── Save as Template handlers ─── */
  const openSaveTemplateModal = () => {
    const html = editorHtmlRef.current || form.html_body;
    if (!form.subject || !html) {
      return showMsg('error', 'Need subject and body before saving as template.');
    }
    setTemplateName(form.name || 'Custom Template');
    setTemplateCategory('Custom');
    setShowSaveTemplateModal(true);
  };

  const confirmSaveTemplate = async () => {
    if (!templateName.trim()) return showMsg('error', 'Template name is required.');
    const html = editorHtmlRef.current || form.html_body;
    setSavingTemplate(true);
    try {
      await axios.post(`${API_URL}/super-admin/custom-templates`, {
        name: templateName.trim(),
        scope: isTenantView ? 'tenant' : 'global',
        category: templateCategory,
        subject: form.subject,
        html_body: html,
      }, authHeaders);
      showMsg('success', `Template "${templateName}" saved! It will appear in the Featured Templates strip as a custom template.`);
      setShowSaveTemplateModal(false);
      onSave();
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to save template.');
    } finally { setSavingTemplate(false); }
  };

  /* ─── Audience handlers ─── */
  const keyFor = (type) => (type === 'tenants' ? 'tenant_ids' : 'industry_ids');
  const updateAudience = (patch) => setForm(prev => ({ ...prev, audience: { ...(prev.audience || initialAudience), ...patch } }));
  const handleSetAudienceType = (type) => { updateAudience({ type }); setAudienceSearch(''); };
  const handleToggleAudience = (type, id) => {
    setForm(prev => {
      const aud = prev.audience || initialAudience;
      const key = keyFor(type);
      const current = aud[key] || [];
      const next = current.includes(id) ? current.filter(x => x !== id) : [...current, id];
      return { ...prev, audience: { ...aud, [key]: next } };
    });
  };
  const handleSelectMany = (type, ids, select) => {
    setForm(prev => {
      const aud = prev.audience || initialAudience;
      const key = keyFor(type);
      const current = aud[key] || [];
      const next = select ? Array.from(new Set([...current, ...ids])) : current.filter(id => !ids.includes(id));
      return { ...prev, audience: { ...aud, [key]: next } };
    });
  };
  const handleClearType = (type) => updateAudience({ [keyFor(type)]: [] });
  const handleResetAudience = () => {
    if (!window.confirm('Clear all selected recipients?')) return;
    updateAudience({ tenant_ids: [], industry_ids: [] });
    setAudienceSearch('');
    showMsg('success', 'Audience reset.');
  };

  const totalSelected = (audience.tenant_ids?.length || 0) + (audience.industry_ids?.length || 0);
  const isReadyToSend = !!(form.name && form.subject && (form.html_body || editorHtmlRef.current));

  return (
    <div className={`flex flex-col h-[calc(100vh-140px)] rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
      <style>{CONTENT_CSS}</style>

      {/* HEADER */}
      <div className={`p-4 border-b flex justify-between items-center shrink-0 flex-wrap gap-2 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
        <div className="flex items-center gap-3">
          <button onClick={onBack} className={`p-2 rounded-lg ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-lg font-bold">{form.id ? 'Edit Campaign' : 'New Campaign'}</h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isTenantView ? 'Targeted Tenant Email' : 'Global Broadcast'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 mr-4">
            <Palette size={16} className="text-slate-400" />
            <input type="color" value={themeColor} onChange={(e) => handleThemeColorChange(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0 p-0" />
          </div>
          <button onClick={() => setShowTemplateModal(true)} className={`px-3 py-2 text-sm font-bold rounded-lg border flex items-center gap-2 ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
            <LayoutTemplate size={16} /> Templates
          </button>
          <button onClick={openSaveTemplateModal} disabled={savingTemplate} className={`px-3 py-2 text-sm font-bold rounded-lg border flex items-center gap-2 ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`} title="Save this email as a reusable template">
            <Bookmark size={16} /> Save as Template
          </button>
          <button onClick={() => setShowTestModal(true)} className={`px-3 py-2 text-sm font-bold rounded-lg border flex items-center gap-2 ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
            <Eye size={16} /> Test Send
          </button>
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-2 disabled:opacity-50">
            <Save size={16} /> {saving ? 'Saving...' : 'Save Draft'}
          </button>
          {isReadyToSend && (
            <button
              onClick={form.id ? handleSendReal : handleSaveAndSend}
              disabled={saving || sending}
              className="px-4 py-2 text-sm font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-2 disabled:opacity-50"
            >
              <Send size={16} />
              {sending ? 'Sending...' : saving ? 'Saving...' : 'Send Now'}
            </button>
          )}
        </div>
      </div>

      {message.text && (
        <div className={`m-4 p-3 rounded-lg flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />} {message.text}
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* LEFT */}
        <div className={`w-1/2 p-6 overflow-y-auto border-r space-y-5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          {isTenantView && (
            <AudiencePicker
              isDark={isDark}
              audience={audience}
              tenants={tenants}
              industries={industries}
              search={audienceSearch}
              setSearch={setAudienceSearch}
              onSetType={handleSetAudienceType}
              onToggle={handleToggleAudience}
              onSelectMany={handleSelectMany}
              onClearType={handleClearType}
              onResetAll={handleResetAudience}
            />
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Internal Name</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Q1 Newsletter" className={`w-full border rounded-lg p-2.5 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Subject Line</label>
            <input type="text" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Important updates..." className={`w-full border rounded-lg p-2.5 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>

          <div className={`border rounded-lg ${isDark ? 'border-slate-700 bg-slate-950' : 'border-slate-300 bg-white'}`}>
            <div className={`flex flex-wrap items-center gap-1 p-2 border-b rounded-t-lg ${isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-50'}`}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd('undo')} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Undo"><Undo2 size={16} /></button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd('redo')} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Redo"><Redo2 size={16} /></button>
              <div className="w-px h-6 bg-slate-300 dark:bg-slate-700 mx-1"></div>

              <select value="" onChange={handleHeadingChange} className={`text-xs p-1.5 rounded border mr-2 ${isDark ? 'bg-slate-800 border-slate-600 text-white' : 'bg-white border-slate-300'}`}>
                <option value="" disabled>Heading</option>
                <option value="p">Paragraph</option>
                <option value="h1">Header 1</option>
                <option value="h2">Header 2</option>
                <option value="h3">Header 3</option>
                <option value="h4">Header 4</option>
                <option value="h5">Header 5</option>
              </select>

              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd('bold')} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Bold"><Bold size={16} /></button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd('italic')} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Italic"><Italic size={16} /></button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd('insertUnorderedList')} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Bullet List"><List size={16} /></button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd('insertOrderedList')} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Numbered List"><ListOrdered size={16} /></button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleAddLink} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Add Link"><LinkIcon size={16} /></button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={insertImage} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Insert image"><ImagePlus size={16} /></button>

              <div className="relative" ref={colorMenuRef}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setShowColorMenu(o => !o)} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 flex flex-col items-center" title="Text color">
                  <Baseline size={16} />
                  <span className="block h-1 w-4 rounded -mt-0.5 border border-black/10" style={{ background: textColor }} />
                </button>
                {showColorMenu && (
                  <div className={`absolute z-20 top-full left-0 mt-1 w-56 p-3 rounded-lg border shadow-xl ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                    <p className="text-xs font-bold mb-2">Text color</p>
                    <div className="grid grid-cols-8 gap-1.5">
                      {TEXT_COLORS.map(c => (
                        <button key={c} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyTextColor(c)} title={c} className={`w-5 h-5 rounded border border-black/20 hover:scale-110 transition ${textColor.toLowerCase() === c ? 'ring-2 ring-indigo-500 ring-offset-1' : ''}`} style={{ background: c }} />
                      ))}
                    </div>
                    <label className="mt-3 flex items-center justify-between text-xs font-medium cursor-pointer">
                      Custom color
                      <input type="color" value={textColor} onChange={(e) => applyTextColor(e.target.value, false)} className="w-7 h-7 rounded cursor-pointer border-0 p-0" />
                    </label>
                  </div>
                )}
              </div>

              <div className="w-px h-6 bg-slate-300 dark:bg-slate-700 mx-1"></div>

              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => fileInputRef.current?.click()} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1" title="Upload Attachment">
                <Upload size={16} />
                {form.attachments?.length > 0 && <span className="text-xs bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 rounded-full px-1.5">{form.attachments.length}</span>}
              </button>
            </div>

            {selected && (
              <ElementPanel key={selected.key} isDark={isDark} selected={selected} onApply={applyToSelected} onRemove={removeSelected} onClose={closePanel} />
            )}

            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              data-placeholder="Write your email here…"
              onInput={syncEditor}
              onBlur={syncEditor}
              onPaste={handlePaste}
              onClick={handleEditorClick}
              className={`eb-content p-4 min-h-[300px] outline-none text-sm overflow-y-auto ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
              style={{ fontFamily: 'sans-serif' }}
            />
          </div>

          {form.attachments?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Attached Files</p>
              {form.attachments.map((a, i) => (
                <div key={i} className={`flex justify-between items-center p-2 rounded border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-center gap-2 text-sm"><FileText size={14} className="text-slate-400" /> <span className="truncate max-w-[250px]">{a.filename}</span></div>
                  <button onClick={() => setForm(prev => ({ ...prev, attachments: prev.attachments.filter((_, idx) => idx !== i) }))} className="text-red-500 hover:text-red-400 p-1"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT: PREVIEW */}
        <div className={`w-1/2 p-6 overflow-y-auto ${isDark ? 'bg-slate-950' : 'bg-slate-100'}`}>
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg shadow-xl overflow-hidden border border-gray-200">
              <div className="p-4 border-b border-gray-200 bg-gray-50 text-xs space-y-1 text-slate-800">
                <div><span className="text-gray-500">From:</span> <span className="font-medium">NOC Platform &lt;alerts@updates.securenet-ghana.com&gt;</span></div>
                <div><span className="text-gray-500">To:</span> <span className="font-medium">{isTenantView ? `${totalSelected} selected recipients` : 'All Tenant Admins'}</span></div>
                <div><span className="text-gray-500">Subject:</span> <span className="font-bold">{form.subject || '(No subject)'}</span></div>
              </div>
              <div className="eb-content text-slate-800" dangerouslySetInnerHTML={{ __html: form.html_body || '<p style="padding:40px;text-align:center;color:#94a3b8;font-style:italic;">Preview appears here...</p>' }} />
            </div>
          </div>
        </div>
      </div>

      {/* TEMPLATE PICKER MODAL */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-4xl rounded-xl shadow-2xl border overflow-hidden ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
            <div className={`flex justify-between items-center p-5 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <h2 className="text-lg font-bold">Choose a Template</h2>
              <button onClick={() => setShowTemplateModal(false)} className={`p-2 rounded-full ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}><X size={20} /></button>
            </div>
            <div className="p-6 max-h-[70vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedTemplates.map(t => {
                const isFeatured = activeTemplateIds.includes(t.id);
                return (
                  <button key={t.id} onClick={() => applyTemplate(t.fn)} className={`relative text-left p-4 rounded-lg border-2 transition-all hover:scale-[1.02] ${isDark ? 'border-slate-700 hover:border-indigo-500 bg-slate-800' : 'border-slate-200 hover:border-indigo-500 bg-white'}`}>
                    {isFeatured && (
                      <span className="absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white uppercase">★ Featured</span>
                    )}
                    {t.isCustom && (
                      <span className="absolute top-2 left-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-500 text-white uppercase">Custom</span>
                    )}
                    <div className="w-full h-20 rounded mb-3 flex items-center justify-center" style={{ background: `${t.previewColor}15` }}>
                      <div className="w-16 h-12 rounded shadow" style={{ background: t.previewColor }} />
                    </div>
                    <p className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{t.category}</p>
                    <h3 className="font-bold text-sm">{t.name}</h3>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TEST SEND MODAL */}
      {showTestModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-xl shadow-2xl p-6 border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
            <h3 className="text-lg font-bold mb-2">Send Test Email</h3>
            <input type="email" value={testEmail} onChange={e => setTestEmail(e.target.value)} placeholder="you@example.com" className={`w-full border rounded-lg p-2.5 mb-4 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowTestModal(false)} className={`px-4 py-2 rounded-lg font-medium text-sm ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>Cancel</button>
              <button onClick={handleSendTest} disabled={testing} className="px-4 py-2 rounded-lg font-bold text-sm bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50">
                {testing ? 'Sending...' : 'Send Test'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SAVE AS TEMPLATE MODAL */}
      {showSaveTemplateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-xl shadow-2xl p-6 border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
            <h3 className="text-lg font-bold mb-1">Save as Template</h3>
            <p className={`text-xs mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              This will save the current subject and body as a reusable template. After saving, toggle ★ on the Featured Templates strip to use it in automated emails.
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Template Name</label>
                <input type="text" value={templateName} onChange={e => setTemplateName(e.target.value)} placeholder="e.g. My Custom Welcome" className={`w-full border rounded-lg p-2.5 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select value={templateCategory} onChange={e => setTemplateCategory(e.target.value)} className={`w-full border rounded-lg p-2.5 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}>
                  <option>Custom</option>
                  <option>Onboarding</option>
                  <option>Account</option>
                  <option>Announcement</option>
                  <option>Alert</option>
                  <option>Newsletter</option>
                  <option>Event</option>
                </select>
              </div>
              <div className={`text-xs p-3 rounded-lg border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                <strong>Tip:</strong> Use <code>{'{{variable}}'}</code> placeholders like <code>{'{{company_name}}'}</code>, <code>{'{{temporary_password}}'}</code> for dynamic content. System emails substitute these automatically.
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setShowSaveTemplateModal(false)} className={`px-4 py-2 rounded-lg font-medium text-sm ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>Cancel</button>
              <button onClick={confirmSaveTemplate} disabled={savingTemplate || !templateName.trim()} className="px-4 py-2 rounded-lg font-bold text-sm bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50">
                {savingTemplate ? 'Saving...' : 'Save Template'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
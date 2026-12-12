import { useState, useRef, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Save, Send, X, Eye, FileText, CheckCircle, AlertCircle, Trash2, ArrowLeft, LayoutTemplate, Bold, Italic, List, ListOrdered, Link as LinkIcon, Palette, ChevronDown, ChevronUp, Upload, Search, RotateCcw } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import { GLOBAL_TEMPLATES, TENANT_TEMPLATES } from './EmailTemplates';

export default function EmailBuilder({ campaign, tenants = [], industries = [], onBack, onSave, isTenantView }) {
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
  const [testEmail, setTestEmail] = useState('');
  const [showTestModal, setShowTestModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(!campaign?.id && !campaign?.html_body);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [themeColor, setThemeColor] = useState('#2563EB');
  const [audienceOpen, setAudienceOpen] = useState(true);
  const [audienceSearch, setAudienceSearch] = useState('');
  
  const fileInputRef = useRef(null);
  const editorRef = useRef(null);
  
  // ▼▼▼ CRITICAL: Live DOM content, decoupled from React state ▼▼▼
  const editorHtmlRef = useRef(campaign?.html_body || '');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const templates = isTenantView ? TENANT_TEMPLATES : GLOBAL_TEMPLATES;

  // Initialize editor ONCE on mount
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = editorHtmlRef.current;
    }
  }, []);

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

  const applyTemplate = (templateFn) => {
    const { subject, html } = templateFn({ companyName: 'NOC Platform', primaryColor: themeColor });
    
    // Update BOTH ref AND DOM directly
    editorHtmlRef.current = html;
    if (editorRef.current) editorRef.current.innerHTML = html;
    
    setForm(prev => ({ ...prev, subject, html_body: html, name: prev.name || 'New Campaign' }));
    setShowTemplateModal(false);
    showMsg('success', 'Template loaded.');
  };

  // ▼▼▼ Update the REF, not React state. This keeps formatting visible. ▼▼▼
  const execCmd = (command, value = null) => {
    if (!editorRef.current) return;
    
    editorRef.current.focus();
    
    // Ensure there's a valid selection
    const sel = window.getSelection();
    if (!sel.rangeCount || sel.isCollapsed) {
      const range = document.createRange();
      range.selectNodeContents(editorRef.current);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    
    document.execCommand(command, false, value);
    
    // Update ref (NOT state — state stays stale until blur/save)
    editorHtmlRef.current = editorRef.current.innerHTML;
  };

  const handleEditorBlur = () => {
    if (editorRef.current) {
      editorHtmlRef.current = editorRef.current.innerHTML;
      // Sync to state so preview pane updates
      setForm(prev => ({ ...prev, html_body: editorRef.current.innerHTML }));
    }
  };

  const handleEditorInput = () => {
    if (editorRef.current) {
      editorHtmlRef.current = editorRef.current.innerHTML;
    }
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
    
    // Read from ref (source of truth), not stale state
    const currentHtml = editorHtmlRef.current || form.html_body;
    if (!form.name || !form.subject || !currentHtml) {
      return showMsg('error', 'Name, Subject, and Body are required.');
    }
    
    setSaving(true);
    try {
      const payload = { ...form, html_body: currentHtml, scope: isTenantView ? 'tenant' : 'global' };

      if (form.id) {
        await axios.put(`${API_URL}/email-services/campaigns/${form.id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
        const refreshed = await axios.get(`${API_URL}/email-services/campaigns/${form.id}`, { headers: { Authorization: `Bearer ${token}` } });
        setForm(refreshed.data);
        editorHtmlRef.current = refreshed.data.html_body || '';
        if (editorRef.current) editorRef.current.innerHTML = refreshed.data.html_body || '';
      } else {
        const res = await axios.post(`${API_URL}/email-services/campaigns`, payload, { headers: { Authorization: `Bearer ${token}` } });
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
        // ▼▼▼ Read from ref — has the latest formatting ▼▼▼
        html_body: editorHtmlRef.current || form.html_body,
        text_body: '',
        attachments: form.attachments || [],
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      showMsg('success', `Test email sent to ${testEmail}!`);
      setShowTestModal(false);
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to send test.');
    } finally { setTesting(false); }
  };

  const handleSendReal = async () => {
    if (!form.id) return showMsg('error', 'Save the campaign before sending.');
    if (!isValidToken()) return;
    if (!window.confirm(`Send to ${isTenantView ? 'selected recipients' : 'ALL TENANTS'}? This cannot be undone.`)) return;

    setSending(true);
    try {
      const res = await axios.post(`${API_URL}/email-services/campaigns/${form.id}/send`, {}, { headers: { Authorization: `Bearer ${token}` } });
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
        await axios.put(`${API_URL}/email-services/campaigns/${campaignId}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      } else {
        const res = await axios.post(`${API_URL}/email-services/campaigns`, payload, { headers: { Authorization: `Bearer ${token}` } });
        campaignId = res.data.id;
        setForm(prev => ({ ...prev, id: campaignId }));
      }
      
      if (!window.confirm(`Send to ${isTenantView ? 'selected recipients' : 'ALL TENANTS'}? This cannot be undone.`)) {
        setSaving(false);
        return;
      }
      
      setSending(true);
      const sendRes = await axios.post(`${API_URL}/email-services/campaigns/${campaignId}/send`, {}, { headers: { Authorization: `Bearer ${token}` } });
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

  const handleToggleAudience = (type, id) => {
    const key = type === 'tenants' ? 'tenant_ids' : 'industry_ids';
    const currentIds = form.audience[key] || [];
    const newIds = currentIds.includes(id) ? currentIds.filter(x => x !== id) : [...currentIds, id];
    
    setForm(prev => ({
      ...prev,
      audience: { ...prev.audience, [key]: newIds }
    }));
  };

  const handleResetAudience = () => {
    if (!window.confirm('Clear all selected recipients?')) return;
    setForm(prev => ({ ...prev, audience: { ...prev.audience, tenant_ids: [], industry_ids: [] } }));
    setAudienceSearch('');
    showMsg('success', 'Audience reset.');
  };

  const isReadyToSend = !!(form.name && form.subject && (editorHtmlRef.current || form.html_body));

  const selectedTenantLabels = (form.audience?.tenant_ids || []).map(id => tenants.find(t => t.id === id)?.company_name).filter(Boolean);
  const selectedIndustryLabels = (form.audience?.industry_ids || []).map(id => industries.find(i => i.id === id)?.name).filter(Boolean);

  const filteredTenants = useMemo(() => {
    if (!audienceSearch) return tenants;
    const q = audienceSearch.toLowerCase();
    return tenants.filter(t => t.company_name?.toLowerCase().includes(q));
  }, [tenants, audienceSearch]);

  const filteredIndustries = useMemo(() => {
    if (!audienceSearch) return industries;
    const q = audienceSearch.toLowerCase();
    return industries.filter(i => i.name?.toLowerCase().includes(q));
  }, [industries, audienceSearch]);

  return (
    <div className={`flex flex-col h-[calc(100vh-140px)] rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
      
      {/* HEADER */}
      <div className={`p-4 border-b flex justify-between items-center shrink-0 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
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
        
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 mr-4">
            <Palette size={16} className="text-slate-400" />
            <input type="color" value={themeColor} onChange={(e) => {
              setThemeColor(e.target.value);
              if (editorRef.current) {
                const newHtml = editorRef.current.innerHTML.replace(/#[0-9A-Fa-f]{6}/g, e.target.value);
                editorRef.current.innerHTML = newHtml;
                editorHtmlRef.current = newHtml;
                setForm(prev => ({ ...prev, html_body: newHtml }));
              }
            }} className="w-6 h-6 rounded cursor-pointer border-0 p-0" title="Theme Color" />
          </div>
          <button onClick={() => setShowTemplateModal(true)} className={`px-3 py-2 text-sm font-bold rounded-lg border flex items-center gap-2 ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
            <LayoutTemplate size={16} /> Templates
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
        {/* LEFT: EDITOR */}
        <div className={`w-1/2 p-6 overflow-y-auto border-r space-y-5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          
          {isTenantView && (
            <div className={`rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
              <button onClick={() => setAudienceOpen(!audienceOpen)} className={`w-full p-4 flex justify-between items-center font-bold text-sm ${isDark ? 'hover:bg-slate-900' : 'hover:bg-slate-50'} rounded-t-lg`}>
                <span>Target Audience ({selectedTenantLabels.length + selectedIndustryLabels.length} selected)</span>
                {audienceOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>

              {/* Selected chips */}
              {(selectedTenantLabels.length > 0 || selectedIndustryLabels.length > 0) && (
                <div className="px-4 pb-3 flex flex-wrap gap-1.5">
                  {selectedTenantLabels.map((label, i) => (
                    <span key={`t-${i}`} className="px-2 py-1 text-xs rounded-md bg-indigo-500/10 text-indigo-500 font-bold border border-indigo-500/30">
                      {label}
                    </span>
                  ))}
                  {selectedIndustryLabels.map((label, i) => (
                    <span key={`i-${i}`} className="px-2 py-1 text-xs rounded-md bg-purple-500/10 text-purple-500 font-bold border border-purple-500/30">
                      {label}
                    </span>
                  ))}
                </div>
              )}

              {audienceOpen && (
                <div className={`p-4 pt-3 space-y-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                  
                  {/* Mode tabs */}
                  <div className={`flex p-1 rounded-lg ${isDark ? 'bg-slate-900' : 'bg-slate-100'}`}>
                    <button 
                      onClick={() => setForm({ ...form, audience: { ...form.audience, type: 'tenants' } })}
                      className={`flex-1 py-2 text-sm font-bold rounded-md transition ${form.audience?.type === 'tenants' ? 'bg-indigo-600 text-white shadow' : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600'}`}
                    >
                      Tenants
                    </button>
                    <button 
                      onClick={() => setForm({ ...form, audience: { ...form.audience, type: 'industries' } })}
                      className={`flex-1 py-2 text-sm font-bold rounded-md transition ${form.audience?.type === 'industries' ? 'bg-indigo-600 text-white shadow' : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600'}`}
                    >
                      Industries
                    </button>
                  </div>

                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                    <input
                      type="text"
                      value={audienceSearch}
                      onChange={(e) => setAudienceSearch(e.target.value)}
                      placeholder={`Search ${form.audience?.type === 'tenants' ? 'tenants' : 'industries'}...`}
                      className={`w-full pl-9 pr-3 py-2 rounded-lg border text-sm outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                    />
                  </div>

                  {/* List */}
                  <div className={`max-h-60 overflow-y-auto space-y-1 p-2 border rounded-lg ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                    {form.audience?.type === 'tenants' && (
                      filteredTenants.length === 0 ? <p className="text-xs text-slate-500 p-2">No tenants match your search.</p> :
                      filteredTenants.map(t => (
                        <label key={t.id} className={`flex items-center gap-3 p-2 rounded cursor-pointer text-sm transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-white'}`}>
                          <input 
                            type="checkbox" 
                            checked={form.audience.tenant_ids?.includes(t.id) || false} 
                            onChange={() => handleToggleAudience('tenants', t.id)} 
                            className="w-4 h-4 rounded"
                          />
                          <span>{t.company_name}</span>
                        </label>
                      ))
                    )}
                    {form.audience?.type === 'industries' && (
                      filteredIndustries.length === 0 ? <p className="text-xs text-slate-500 p-2">No industries match your search.</p> :
                      filteredIndustries.map(i => (
                        <label key={i.id} className={`flex items-center gap-3 p-2 rounded cursor-pointer text-sm transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-white'}`}>
                          <input 
                            type="checkbox" 
                            checked={form.audience.industry_ids?.includes(i.id) || false} 
                            onChange={() => handleToggleAudience('industries', i.id)} 
                            className="w-4 h-4 rounded"
                          />
                          <span>{i.name}</span>
                        </label>
                      ))
                    )}
                  </div>

                  {/* Reset Button */}
                  {(selectedTenantLabels.length > 0 || selectedIndustryLabels.length > 0) && (
                    <button 
                      onClick={handleResetAudience} 
                      className="w-full py-2 text-sm font-bold text-red-500 hover:bg-red-500/10 rounded-lg flex items-center justify-center gap-2 transition"
                    >
                      <RotateCcw size={14} /> Reset Selections
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Internal Name</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Q1 Newsletter" className={`w-full border rounded-lg p-2.5 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Subject Line</label>
            <input type="text" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Important updates..." className={`w-full border rounded-lg p-2.5 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>

          {/* WYSIWYG EDITOR — THE CRITICAL PART */}
          <div className={`border rounded-lg overflow-hidden ${isDark ? 'border-slate-700 bg-slate-950' : 'border-slate-300 bg-white'}`}>
            <div className={`flex flex-wrap items-center gap-1 p-2 border-b ${isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-50'}`}>
              
              {/* Header Dropdown */}
              <select 
                onMouseDown={(e) => e.stopPropagation()}
                onChange={(e) => {
                  const val = e.target.value;
                  e.target.blur();
                  setTimeout(() => {
                    execCmd('formatBlock', val);
                  }, 10);
                }}
                className={`text-xs p-1.5 rounded border mr-2 ${isDark ? 'bg-slate-800 border-slate-600 text-white' : 'bg-white border-slate-300'}`}
                defaultValue=""
              >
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
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { const url = prompt('Enter URL:'); if (url) execCmd('createLink', url); }} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Add Link"><LinkIcon size={16} /></button>
              
              <div className="w-px h-6 bg-slate-300 dark:bg-slate-700 mx-1"></div>
              
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => fileInputRef.current?.click()} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1" title="Upload Attachment">
                <Upload size={16} />
                {form.attachments?.length > 0 && <span className="text-xs bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 rounded-full px-1.5">{form.attachments.length}</span>}
              </button>
            </div>
            
            {/* EDITABLE AREA — decoupled from React re-renders */}
            <div 
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={handleEditorInput}
              onBlur={handleEditorBlur}
              className={`p-4 min-h-[300px] outline-none text-sm overflow-y-auto ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
              style={{ fontFamily: 'sans-serif', whiteSpace: 'pre-wrap' }}
            />
          </div>

          {/* ATTACHMENT LIST */}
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
              <div className="p-4 border-b border-gray-200 bg-gray-50 text-xs space-y-1">
                <div><span className="text-gray-500">From:</span> <span className="font-medium">NOC Platform &lt;alerts@updates.securenet-ghana.com&gt;</span></div>
                <div><span className="text-gray-500">To:</span> <span className="font-medium">{isTenantView ? `${selectedTenantLabels.length + selectedIndustryLabels.length} selected recipients` : 'All Tenant Admins'}</span></div>
                <div><span className="text-gray-500">Subject:</span> <span className="font-bold">{form.subject || '(No subject)'}</span></div>
              </div>
              <div dangerouslySetInnerHTML={{ __html: form.html_body || editorHtmlRef.current || '<p style="padding:40px;text-align:center;color:#94a3b8;font-style:italic;">Preview appears here...</p>' }} />
            </div>
          </div>
        </div>
      </div>

      {/* MODALS */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-4xl rounded-xl shadow-2xl border overflow-hidden ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
            <div className={`flex justify-between items-center p-5 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <h2 className="text-lg font-bold">Choose a Template</h2>
              <button onClick={() => setShowTemplateModal(false)} className={`p-2 rounded-full ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}><X size={20} /></button>
            </div>
            <div className="p-6 max-h-[70vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map(t => (
                <button key={t.id} onClick={() => applyTemplate(t.fn)} className={`text-left p-4 rounded-lg border-2 transition-all hover:scale-[1.02] ${isDark ? 'border-slate-700 hover:border-indigo-500 bg-slate-800' : 'border-slate-200 hover:border-indigo-500 bg-white'}`}>
                  <div className="w-full h-20 rounded mb-3 flex items-center justify-center" style={{ background: `${t.previewColor}15` }}>
                    <div className="w-16 h-12 rounded shadow" style={{ background: t.previewColor }} />
                  </div>
                  <p className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{t.category}</p>
                  <h3 className="font-bold text-sm">{t.name}</h3>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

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
    </div>
  );
}
import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Save, Send, Paperclip, X, Eye, FileText, CheckCircle, AlertCircle, Trash2, ArrowLeft, LayoutTemplate } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';
import { TEMPLATE_LIBRARY } from './EmailTemplates';

export default function EmailBuilder({ campaign, tenants, onBack, onSave, isTenantView }) {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const token = localStorage.getItem('super_admin_token');

  const [form, setForm] = useState(campaign || {
    name: '', subject: '', html_body: '',
    tenant_id: isTenantView ? (tenants?.[0]?.id || '') : null,
    attachments: []
  });

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [showTestModal, setShowTestModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(!campaign?.id && !campaign?.html_body);
  const [message, setMessage] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  const showMsg = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const applyTemplate = (templateFn) => {
    const { subject, html } = templateFn({ companyName: 'NOC Platform', primaryColor: '#2563EB' });
    setForm(prev => ({
      ...prev,
      subject,
      html_body: html,
      name: prev.name || 'New Campaign',
    }));
    setShowTemplateModal(false);
    showMsg('success', 'Template loaded. You can edit the content below.');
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

  const removeAttachment = (idx) => setForm(prev => ({ ...prev, attachments: prev.attachments.filter((_, i) => i !== idx) }));

  const handleSave = async () => {
    if (!form.name || !form.subject || !form.html_body) return showMsg('error', 'Name, Subject, and HTML Body are required.');
    if (isTenantView && !form.tenant_id) return showMsg('error', 'Please select a tenant.');

    setSaving(true);
    try {
      const payload = { ...form, scope: isTenantView ? 'tenant' : 'global', tenant_id: isTenantView ? form.tenant_id : null };
      if (form.id) {
        await axios.put(`${API_URL}/email-services/campaigns/${form.id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      } else {
        const res = await axios.post(`${API_URL}/email-services/campaigns`, payload, { headers: { Authorization: `Bearer ${token}` } });
        setForm(prev => ({ ...prev, id: res.data.id })); // Store new id so test works immediately
      }
      showMsg('success', 'Campaign saved.');
      onSave();
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to save.');
    } finally { setSaving(false); }
  };

  // TEST SEND — works even without saving first (sends to backend to render template)
  const handleSendTest = async () => {
    if (!testEmail) return showMsg('error', 'Enter a test email address.');
    if (!form.subject || !form.html_body) return showMsg('error', 'Add a subject and body first.');

    setTesting(true);
    try {
      await axios.post(`${API_URL}/email-services/test-send`, {
        recipient_email: testEmail,
        subject: form.subject,
        html_body: form.html_body,
        text_body: form.text_body || '',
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
    if (!window.confirm(`Send to ${isTenantView ? 'this tenant' : 'ALL TENANTS'}? This cannot be undone.`)) return;

    setSaving(true);
    try {
      const res = await axios.post(`${API_URL}/email-services/campaigns/${form.id}/send`, {}, { headers: { Authorization: `Bearer ${token}` } });
      showMsg('success', `Sent to ${res.data.sent} recipients!`);
      onSave();
      setTimeout(() => onBack(), 2000);
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to send.');
    } finally { setSaving(false); }
  };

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
          <button onClick={() => setShowTemplateModal(true)} className={`px-3 py-2 text-sm font-bold rounded-lg border flex items-center gap-2 ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
            <LayoutTemplate size={16} /> Templates
          </button>
          <button onClick={() => setShowTestModal(true)} className={`px-3 py-2 text-sm font-bold rounded-lg border flex items-center gap-2 ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
            <Eye size={16} /> Test Send
          </button>
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-2 disabled:opacity-50">
            <Save size={16} /> {saving ? 'Saving...' : 'Save Draft'}
          </button>
          {form.id && (
            <button onClick={handleSendReal} disabled={saving} className="px-4 py-2 text-sm font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-2 disabled:opacity-50">
              <Send size={16} /> Send Now
            </button>
          )}
        </div>
      </div>

      {message.text && (
        <div className={`m-4 p-3 rounded-lg flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />} {message.text}
        </div>
      )}

      {/* BODY */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* LEFT: EDITOR */}
        <div className={`w-1/2 p-6 overflow-y-auto border-r space-y-5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          
          {isTenantView && (
            <div>
              <label className="block text-sm font-medium mb-1">Select Tenant</label>
              <select value={form.tenant_id || ''} onChange={e => setForm({ ...form, tenant_id: e.target.value })} className={`w-full border rounded-lg p-2.5 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}>
                <option value="">-- Choose Tenant --</option>
                {tenants?.map(t => <option key={t.id} value={t.id}>{t.company_name}</option>)}
              </select>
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

          <div>
            <label className="block text-sm font-medium mb-1 flex justify-between">
              <span>HTML Body</span>
              <span className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>&lt;h1&gt;, &lt;p&gt;, &lt;a&gt; supported</span>
            </label>
            <textarea value={form.html_body} onChange={e => setForm({ ...form, html_body: e.target.value })} placeholder="<h1>Hello!</h1>..." className={`w-full h-80 border rounded-lg p-3 font-mono text-sm resize-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Attachments</label>
            <div className="flex flex-col gap-2">
              {form.attachments?.map((a, i) => (
                <div key={i} className={`flex justify-between items-center p-2 rounded border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-center gap-2 text-sm"><FileText size={14} className="text-slate-400" /> <span className="truncate max-w-[250px]">{a.filename}</span></div>
                  <button onClick={() => removeAttachment(i)} className="text-red-500 hover:text-red-400 p-1"><Trash2 size={14} /></button>
                </div>
              ))}
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
              <button onClick={() => fileInputRef.current?.click()} className={`w-full py-3 border-2 border-dashed rounded-lg flex items-center justify-center gap-2 text-sm font-medium ${isDark ? 'border-slate-700 text-slate-400 hover:border-slate-500' : 'border-slate-300 text-slate-500 hover:border-slate-400'}`}>
                <Paperclip size={16} /> Upload Attachment (Max 3MB)
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: PREVIEW (matches actual email wrapper) */}
        <div className={`w-1/2 p-6 overflow-y-auto ${isDark ? 'bg-slate-950' : 'bg-slate-100'}`}>
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg shadow-xl overflow-hidden">
              {/* Email header */}
              <div className="p-4 border-b border-gray-200 bg-gray-50 text-xs space-y-1">
                <div><span className="text-gray-500">From:</span> <span className="font-medium">NOC Platform &lt;alerts@updates.securenet-ghana.com&gt;</span></div>
                <div><span className="text-gray-500">To:</span> <span className="font-medium">{isTenantView ? 'Tenant Admin' : 'All Tenant Admins'}</span></div>
                <div><span className="text-gray-500">Subject:</span> <span className="font-bold">{form.subject || '(No subject)'}</span></div>
              </div>
              {/* Full email rendering — exactly how it appears in the inbox */}
              <div dangerouslySetInnerHTML={{ __html: form.html_body || '<p style="padding:40px;text-align:center;color:#94a3b8;font-style:italic;">Preview appears here...</p>' }} />
            </div>
            <p className={`text-xs text-center mt-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              This is how the email will appear in the recipient's inbox.
            </p>
          </div>
        </div>
      </div>

      {/* TEMPLATE PICKER MODAL */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-4xl rounded-xl shadow-2xl border overflow-hidden ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
            <div className={`flex justify-between items-center p-5 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div>
                <h2 className="text-lg font-bold">Choose a Template</h2>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Start with a pre-designed layout. You can edit everything after.</p>
              </div>
              <button onClick={() => setShowTemplateModal(false)} className={`p-2 rounded-full ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}><X size={20} /></button>
            </div>
            <div className="p-6 max-h-[70vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {TEMPLATE_LIBRARY.map(t => (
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

      {/* TEST SEND MODAL */}
      {showTestModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-xl shadow-2xl p-6 border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
            <h3 className="text-lg font-bold mb-2">Send Test Email</h3>
            <p className={`text-sm mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Send a test copy to review before blasting the list.</p>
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
import { useState, useRef } from 'react';
import axios from 'axios';
import { Save, Send, Paperclip, X, Eye, FileText, CheckCircle, AlertCircle, Trash2, ArrowLeft } from 'lucide-react';
import { useSuperAdminTheme } from '../../SuperAdminThemeContext';

export default function EmailBuilder({ campaign, tenants, onBack, onSave, isTenantView }) {
  const { theme } = useSuperAdminTheme();
  const isDark = theme === 'dark';
  const token = localStorage.getItem('super_admin_token');

  const [form, setForm] = useState(campaign || {
    name: '',
    subject: '',
    html_body: '',
    tenant_id: isTenantView ? (tenants[0]?.id || '') : null,
    attachments: []
  });
  
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [showTestModal, setShowTestModal] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  const showMsg = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showMsg('error', 'Attachment must be smaller than 3MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result.split(',')[1];
      setForm(prev => ({
        ...prev,
        attachments: [...(prev.attachments || []), { filename: file.name, content: base64 }]
      }));
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (idx) => {
    setForm(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== idx)
    }));
  };

  const handleSave = async () => {
    if (!form.name || !form.subject || !form.html_body) {
      showMsg('error', 'Name, Subject, and Email Body are required.');
      return;
    }
    if (isTenantView && !form.tenant_id) {
      showMsg('error', 'Please select a tenant.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        scope: isTenantView ? 'tenant' : 'global',
        tenant_id: isTenantView ? form.tenant_id : null
      };

      if (form.id) {
        await axios.put(`${API_URL}/email-services/campaigns/${form.id}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post(`${API_URL}/email-services/campaigns`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      showMsg('success', 'Campaign saved successfully.');
      onSave(); // Refresh list
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to save campaign.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    if (!testEmail) return showMsg('error', 'Enter a test email address.');
    if (!form.id) return showMsg('error', 'You must save the campaign before sending a test.');
    
    setTesting(true);
    try {
      await axios.post(`${API_URL}/email-services/campaigns/${form.id}/send-test`, 
        { recipient_email: testEmail },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showMsg('success', `Test email sent to ${testEmail}!`);
      setShowTestModal(false);
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to send test.');
    } finally {
      setTesting(false);
    }
  };

  const handleSendReal = async () => {
    if (!form.id) return showMsg('error', 'You must save the campaign before sending.');
    const confirm = window.confirm(`Are you sure you want to send this to ${isTenantView ? 'this tenant' : 'ALL TENANTS'}? This cannot be undone.`);
    if (!confirm) return;

    setSaving(true);
    try {
      const res = await axios.post(`${API_URL}/email-services/campaigns/${form.id}/send`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showMsg('success', `Sent to ${res.data.sent} recipients!`);
      onSave();
      setTimeout(() => onBack(), 2000);
    } catch (err) {
      showMsg('error', err.response?.data?.detail || 'Failed to send campaign.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`flex flex-col h-[calc(100vh-140px)] rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
      
      {/* HEADER */}
      <div className={`p-4 border-b flex justify-between items-center shrink-0 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
        <div className="flex items-center gap-3">
          <button onClick={onBack} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-lg font-bold">{form.id ? 'Edit Campaign' : 'New Campaign'}</h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isTenantView ? 'Targeted Tenant Email' : 'Global Broadcast (All Tenants)'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button onClick={() => setShowTestModal(true)} disabled={!form.id} className={`px-3 py-2 text-sm font-bold rounded-lg border flex items-center gap-2 disabled:opacity-50 transition ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}>
            <Eye size={16} /> Test Send
          </button>
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-2">
            <Save size={16} /> {saving ? 'Saving...' : 'Save Draft'}
          </button>
          {form.id && (
            <button onClick={handleSendReal} disabled={saving} className="px-4 py-2 text-sm font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-2">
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

      {/* BODY: 2-COLUMN LAYOUT */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* LEFT PANEL: EDITOR */}
        <div className={`w-1/2 p-6 overflow-y-auto border-r space-y-5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          
          {isTenantView && (
            <div>
              <label className="block text-sm font-medium mb-1">Select Tenant</label>
              <select 
                value={form.tenant_id || ''} 
                onChange={e => setForm({ ...form, tenant_id: e.target.value })}
                className={`w-full border rounded-lg p-2.5 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
              >
                <option value="">-- Choose Tenant --</option>
                {tenants.map(t => <option key={t.id} value={t.id}>{t.company_name}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Internal Name (for your records)</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Q1 Newsletter" className={`w-full border rounded-lg p-2.5 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Email Subject Line</label>
            <input type="text" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Important updates to your platform..." className={`w-full border rounded-lg p-2.5 text-sm ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>

          <div className="flex-1">
            <label className="block text-sm font-medium mb-1 flex justify-between">
              <span>HTML Body</span>
              <span className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>&lt;h1&gt;, &lt;p&gt;, &lt;a&gt; supported</span>
            </label>
            <textarea 
              value={form.html_body} 
              onChange={e => setForm({ ...form, html_body: e.target.value })}
              placeholder="<h1>Hello!</h1><p>Here is your update...</p>"
              className={`w-full h-64 border rounded-lg p-3 font-mono text-sm resize-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`}
            />
          </div>

          {/* ATTACHMENTS */}
          <div>
            <label className="block text-sm font-medium mb-2">Attachments</label>
            <div className="flex flex-col gap-2">
              {form.attachments?.map((a, i) => (
                <div key={i} className={`flex justify-between items-center p-2 rounded border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-center gap-2 text-sm">
                    <FileText size={14} className="text-slate-400" />
                    <span className="truncate max-w-[200px]">{a.filename}</span>
                  </div>
                  <button onClick={() => removeAttachment(i)} className="text-red-500 hover:text-red-400 p-1"><Trash2 size={14} /></button>
                </div>
              ))}
              
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
              <button onClick={() => fileInputRef.current?.click()} className={`w-full py-3 border-2 border-dashed rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-colors ${isDark ? 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-300' : 'border-slate-300 text-slate-500 hover:border-slate-400 hover:text-slate-600'}`}>
                <Paperclip size={16} /> Upload Attachment (Max 3MB)
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: PREVIEW */}
        <div className={`w-1/2 p-6 overflow-y-auto ${isDark ? 'bg-slate-950' : 'bg-slate-100'}`}>
          <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-xl overflow-hidden min-h-full">
            {/* Mock Email Header */}
            <div className="p-4 border-b border-gray-200 bg-gray-50 flex flex-col gap-2">
              <div className="text-sm"><span className="text-gray-500">From:</span> <span className="font-medium text-gray-900">NOC Platform &lt;alerts@updates.securenet-ghana.com&gt;</span></div>
              <div className="text-sm"><span className="text-gray-500">To:</span> <span className="font-medium text-gray-900">{isTenantView ? 'Tenant Admin' : 'All Tenant Admins'}</span></div>
              <div className="text-sm"><span className="text-gray-500">Subject:</span> <span className="font-bold text-gray-900">{form.subject || '(No subject)'}</span></div>
            </div>
            {/* Live HTML Injection */}
            <div className="p-6 text-gray-800" dangerouslySetInnerHTML={{ __html: form.html_body || '<p style="color:#94a3b8; text-align:center; font-style:italic; margin-top:50px;">Preview appears here...</p>' }} />
          </div>
        </div>
      </div>

      {/* TEST MODAL */}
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
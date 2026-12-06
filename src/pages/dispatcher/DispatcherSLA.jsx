import { useState, useEffect } from 'react';
import axios from 'axios';
import { Clock, AlertCircle, Download, X } from 'lucide-react';
import * as XLSX from 'xlsx-js-style';
import { saveAs } from 'file-saver';

const CLEAR_REASONS = [
    'Vendor delay',
    'Force majeure',
    'Customer unreachable',
    'Scope change approved by customer',
    'False alarm',
    'Duplicate ticket',
    'Resolved outside SLA but accepted by customer',
    'Other',
];

export default function DispatcherSLA() {
    const [breaches, setBreaches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [reason, setReason] = useState('');
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
    const token = localStorage.getItem('token');

    const fetchBreaches = async () => {
        try {
            setLoading(true);
            const res = await axios.get(`${API_URL}/tickets/sla-breaches`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setBreaches(res.data || []);
        } catch (err) {
            console.error(err);
            setMessage({ type: 'error', text: 'Failed to load SLA breaches.' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBreaches();
        const interval = setInterval(fetchBreaches, 15000);
        return () => clearInterval(interval);
    }, []);

    const formatOverdue = (minutes) => {
        if (minutes < 60) return `${minutes}m`;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        if (hours < 24) return `${hours}h ${mins}m`;
        const days = Math.floor(hours / 24);
        const remHours = hours % 24;
        return `${days}d ${remHours}h`;
    };

    const handleClearSLA = async (e) => {
        e.preventDefault();
        if (!reason) {
            alert('Please select a reason');
            return;
        }
        if (!comment.trim()) {
            alert('Please add a comment');
            return;
        }
        setSubmitting(true);
        try {
            await axios.post(
                `${API_URL}/tickets/${selectedTicket.id}/clear-sla`,
                { reason, comment },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setSelectedTicket(null);
            setReason('');
            setComment('');
            setMessage({ type: 'success', text: 'SLA breach cleared successfully.' });
            setTimeout(() => setMessage({ type: '', text: '' }), 4000);
            fetchBreaches();
        } catch (err) {
            const detail = err.response?.data?.detail || 'Failed to clear SLA';
            alert(detail);
        } finally {
            setSubmitting(false);
        }
    };

    // ─── EXCEL EXPORT ───
    const handleExport = async () => {
        try {
            // Fetch tenant info for letterhead
            const meRes = await axios.get(`${API_URL}/auth/me`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const tenantRes = await axios.get(`${API_URL}/tenants/me`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const companyName = tenantRes.data.company_name || 'NOC Platform';

            // Build data rows
            const rows = breaches.map((b, idx) => ({
                No: idx + 1,
                'Ticket ID': b.id.slice(0, 8),
                Title: b.title,
                Severity: b.severity?.toUpperCase() || 'N/A',
                Status: b.status?.toUpperCase() || 'N/A',
                Region: b.region || 'N/A',
                'SLA Deadline': b.sla_deadline ? new Date(b.sla_deadline).toLocaleString() : 'N/A',
                'Overdue (minutes)': b.overdue_minutes,
                'Overdue (formatted)': formatOverdue(b.overdue_minutes),
            }));

            // Build worksheet with letterhead
            const ws = XLSX.utils.aoa_to_sheet([
                [companyName.toUpperCase()],
                ['SLA Breach Report'],
                [`Generated: ${new Date().toLocaleString()}`],
                [`Total Breaches: ${breaches.length}`],
                [],
                ['No', 'Ticket ID', 'Title', 'Severity', 'Status', 'Region', 'SLA Deadline', 'Overdue (minutes)', 'Overdue'],
            ]);

            // Append rows
            rows.forEach((r) => {
                XLSX.utils.sheet_add_aoa(
                    ws,
                    [[r.No, r['Ticket ID'], r.Title, r.Severity, r.Status, r.Region, r['SLA Deadline'], r['Overdue (minutes)'], r['Overdue (formatted)']]],
                    { origin: -1 }
                );
            });

            // Apply styles (letterhead)
            const headerStyle = {
                font: { bold: true, sz: 14, color: { rgb: 'FFFFFF' } },
                fill: { fgColor: { rgb: '1F4E78' } },
                alignment: { horizontal: 'center', vertical: 'center' },
            };

            const companyStyle = {
                font: { bold: true, sz: 18, color: { rgb: '1F4E78' } },
                alignment: { horizontal: 'center', vertical: 'center' },
            };

            const titleStyle = {
                font: { bold: true, sz: 14, color: { rgb: '333333' } },
                alignment: { horizontal: 'center' },
            };

            const subStyle = {
                font: { sz: 10, color: { rgb: '666666' } },
                alignment: { horizontal: 'center' },
            };

            // Style the header block
            ws['A1'].s = companyStyle;
            ws['A2'].s = titleStyle;
            ws['A3'].s = subStyle;
            ws['A4'].s = subStyle;

            // Style the table header row (row 6)
            for (let col = 0; col < 9; col++) {
                const cell = ws[XLSX.utils.encode_cell({ r: 5, c: col })];
                if (cell) cell.s = headerStyle;
            }

            // Column widths
            ws['!cols'] = [
                { wch: 5 },   // No
                { wch: 10 },  // Ticket ID
                { wch: 40 },  // Title
                { wch: 10 },  // Severity
                { wch: 10 },  // Status
                { wch: 18 },  // Region
                { wch: 22 },  // SLA Deadline
                { wch: 16 },  // Overdue minutes
                { wch: 12 },  // Overdue formatted
            ];

            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'SLA Report');

            const filename = `${companyName.replace(/\s+/g, '_')}_SLA_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
            const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
            const blob = new Blob([wbout], { type: 'application/octet-stream' });
            saveAs(blob, filename);
        } catch (err) {
            console.error(err);
            alert('Failed to generate Excel file.');
        }
    };

    if (loading) return <p className="text-gray-500">Loading SLA breaches...</p>;

    return (
        <div className="flex flex-col h-[calc(100vh-130px)]">
            <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 shrink-0">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">SLA Breaches</h1>
                    <p className="text-gray-500 dark:text-gray-400">
                        {breaches.length} ticket{breaches.length === 1 ? '' : 's'} currently breaching SLA
                    </p>
                </div>
                <button
                    onClick={handleExport}
                    disabled={breaches.length === 0}
                    className={`px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition ${breaches.length === 0
                            ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                            : 'bg-green-600 hover:bg-green-500 text-white'
                        }`}
                >
                    <Download size={16} /> Export to Excel
                </button>
            </div>

            {message.text && (
                <div
                    className={`mb-4 p-3 rounded-lg text-sm ${message.type === 'success'
                            ? 'bg-green-100 dark:bg-green-900/30 border border-green-500 text-green-700 dark:text-green-300'
                            : 'bg-red-100 dark:bg-red-900/30 border border-red-500 text-red-700 dark:text-red-300'
                        }`}
                >
                    {message.text}
                </div>
            )}

            <div className="rounded-lg border overflow-hidden bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 flex-1 min-h-0">
                <div className="overflow-auto h-full">
                    <table className="w-full text-left text-sm">
                        <thead className="sticky top-0 z-10 border-b uppercase text-xs bg-gray-50 border-gray-200 text-gray-500 dark:bg-gray-900 dark:border-gray-700 dark:text-gray-400">
                            <tr>
                                <th className="px-4 py-3">Ticket</th>
                                <th className="px-4 py-3">Severity</th>
                                <th className="px-4 py-3">Region</th>
                                <th className="px-4 py-3">SLA Deadline</th>
                                <th className="px-4 py-3">Overdue</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {breaches.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-12 text-green-500 font-medium">
                                        No active SLA breaches. Excellent service levels.
                                    </td>
                                </tr>
                            ) : (
                                breaches.map((b) => (
                                    <tr key={b.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-gray-900 dark:text-white">{b.title}</div>
                                            <div className="text-xs text-gray-500 truncate max-w-md">{b.description}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`px-2 py-1 rounded text-xs font-bold border uppercase ${b.severity === 'disaster'
                                                        ? 'bg-red-500/20 text-red-500 border-red-500/50'
                                                        : b.severity === 'high'
                                                            ? 'bg-orange-500/20 text-orange-500 border-orange-500/50'
                                                            : b.severity === 'average'
                                                                ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50'
                                                                : 'bg-blue-500/20 text-blue-400 border-blue-500/50'
                                                    }`}
                                            >
                                                {b.severity}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{b.region || '—'}</td>
                                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400 text-xs">
                                            {b.sla_deadline ? new Date(b.sla_deadline).toLocaleString() : 'N/A'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="text-red-500 font-bold text-sm flex items-center gap-1">
                                                <Clock size={14} /> {formatOverdue(b.overdue_minutes)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                onClick={() => setSelectedTicket(b)}
                                                className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded text-xs font-medium"
                                            >
                                                Clear Breach
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* CLEAR SLA MODAL */}
            {selectedTicket && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-[100]">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-lg w-full border border-gray-200 dark:border-gray-700">
                        <div className="flex justify-between items-center p-5 border-b border-gray-200 dark:border-gray-700">
                            <div>
                                <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                    <AlertCircle size={18} className="text-orange-500" />
                                    Clear SLA Breach
                                </h3>
                                <p className="text-xs text-gray-500 mt-1 truncate">{selectedTicket.title}</p>
                            </div>
                            <button onClick={() => setSelectedTicket(null)} className="text-gray-400 hover:text-gray-900 dark:hover:text-white">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleClearSLA} className="p-5 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase mb-1">
                                    Reason <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    required
                                    className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                                >
                                    <option value="">Select a reason...</option>
                                    {CLEAR_REASONS.map((r) => (
                                        <option key={r} value={r}>{r}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase mb-1">
                                    Comment <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    required
                                    rows="3"
                                    placeholder="Explain why this SLA breach is being cleared..."
                                    className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                                />
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedTicket(null)}
                                    className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white py-2.5 rounded-lg font-bold text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white py-2.5 rounded-lg font-bold text-sm"
                                >
                                    {submitting ? 'Clearing...' : 'Clear Breach'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
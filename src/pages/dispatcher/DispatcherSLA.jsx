import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { Clock, AlertCircle, CheckCircle2, Download, Search, ShieldCheck, RefreshCw, X } from 'lucide-react';
import * as XLSX from 'xlsx-js-style';
import { saveAs } from 'file-saver';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
const REFRESH_MS = 5000;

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

const SEVERITY_TONES = {
    red: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-400/30',
    orange: 'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-400 dark:ring-orange-400/30',
    amber: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-400/30',
    blue: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-400 dark:ring-sky-400/30',
};

const SEVERITY_COLOR = {
    disaster: 'red',
    critical: 'red',
    high: 'orange',
    average: 'amber',
    medium: 'amber',
};

const severityClass = (severity) =>
    SEVERITY_TONES[SEVERITY_COLOR[String(severity || '').toLowerCase()] || 'blue'];

const FIELD =
    'rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 dark:border-gray-700 dark:bg-gray-900 dark:text-white';

export default function DispatcherSLA() {
    const [breaches, setBreaches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [reason, setReason] = useState('');
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');
    const [success, setSuccess] = useState('');
    const [query, setQuery] = useState('');
    const [severityFilter, setSeverityFilter] = useState('all');
    const inFlight = useRef(false);
    const dataVersion = useRef(0);

    const token = localStorage.getItem('token');

    // Refreshes quietly: the loading state is only shown on the first load
    const fetchBreaches = useCallback(async () => {
        if (inFlight.current) return;
        inFlight.current = true;
        const version = dataVersion.current;
        try {
            const res = await axios.get(`${API_URL}/tickets/sla-breaches`, {
                headers: { Authorization: `Bearer ${token}` },
                timeout: 30000,
            });
            // Ignore a response requested before a breach was cleared
            if (version !== dataVersion.current) return;
            setBreaches(Array.isArray(res.data) ? res.data : []);
            setLoadError('');
        } catch (err) {
            console.error(err);
            setLoadError('Failed to load SLA breaches. Retrying automatically.');
        } finally {
            inFlight.current = false;
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        fetchBreaches();
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') fetchBreaches();
        }, REFRESH_MS);
        return () => clearInterval(interval);
    }, [fetchBreaches]);

    useEffect(() => {
        if (!success) return undefined;
        const timer = setTimeout(() => setSuccess(''), 4000);
        return () => clearTimeout(timer);
    }, [success]);

    const formatOverdue = (minutes) => {
        if (minutes == null) return 'N/A';
        if (minutes < 60) return `${minutes}m`;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        if (hours < 24) return `${hours}h ${mins}m`;
        const days = Math.floor(hours / 24);
        const remHours = hours % 24;
        return `${days}d ${remHours}h`;
    };

    const openModal = (ticket) => {
        setReason('');
        setComment('');
        setFormError('');
        setSelectedTicket(ticket);
    };

    const closeModal = () => {
        if (!submitting) setSelectedTicket(null);
    };

    const handleClearSLA = async (e) => {
        e.preventDefault();
        if (!reason) {
            setFormError('Please select a reason.');
            return;
        }
        if (!comment.trim()) {
            setFormError('Please add a comment.');
            return;
        }
        setSubmitting(true);
        setFormError('');
        const id = selectedTicket.id;
        try {
            await axios.post(
                `${API_URL}/tickets/${id}/clear-sla`,
                { reason, comment },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setSelectedTicket(null);
            setSuccess('SLA breach cleared successfully.');
            dataVersion.current += 1;
            setBreaches((prev) => prev.filter((b) => b.id !== id));
            fetchBreaches();
        } catch (err) {
            const detail = err.response?.data?.detail;
            setFormError(typeof detail === 'string' ? detail : 'Failed to clear SLA.');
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
                'Ticket ID': String(b.id).slice(0, 8),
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

    const q = query.trim().toLowerCase();
    const severities = [...new Set(breaches.map((b) => b.severity).filter(Boolean))];
    const visible = breaches.filter(
        (b) =>
            (severityFilter === 'all' || b.severity === severityFilter) &&
            (!q || [b.title, b.description, b.region, b.id].some((v) => String(v || '').toLowerCase().includes(q)))
    );
    const hasFilters = query || severityFilter !== 'all';

    return (
        <div className="flex h-[calc(100vh-130px)] min-h-[28rem] flex-col gap-3">
            {success && (
                <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <CheckCircle2 size={16} /> {success}
                </div>
            )}
            {loadError && (
                <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                    <AlertCircle size={16} /> {loadError}
                </div>
            )}

            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
                {/* Top bar: count, filters, export */}
                <div className="flex shrink-0 flex-col gap-3 border-b border-gray-200 p-4 dark:border-gray-700">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 dark:bg-red-500/10 dark:text-red-400">
                            <AlertCircle size={13} />
                            {breaches.length} ticket{breaches.length === 1 ? '' : 's'} breaching SLA
                        </span>
                        <button
                            type="button"
                            onClick={handleExport}
                            disabled={breaches.length === 0}
                            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500 dark:disabled:bg-gray-700"
                        >
                            <Download size={15} /> Export to Excel
                        </button>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="relative flex-1">
                            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search by ticket, description or region"
                                aria-label="Search SLA breaches"
                                className={`${FIELD} w-full pl-9`}
                            />
                        </div>
                        <select aria-label="Severity" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className={`${FIELD} capitalize`}>
                            <option value="all">All Severities</option>
                            {severities.map((s) => (
                                <option key={s} value={s}>{s}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-auto">
                    {loading ? (
                        <div className="animate-pulse space-y-3 p-4" aria-label="Loading SLA breaches">
                            {[0, 1, 2, 3, 4].map((i) => (
                                <div key={i} className="h-14 rounded-lg bg-gray-100 dark:bg-gray-700/50" />
                            ))}
                        </div>
                    ) : (
                        <table className="w-full min-w-[52rem] text-left text-sm">
                            <thead className="sticky top-0 z-10 bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                                <tr>
                                    {['Ticket', 'Severity', 'Region', 'SLA Deadline', 'Overdue'].map((h) => (
                                        <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>
                                    ))}
                                    <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                                {visible.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-16 text-center">
                                            {breaches.length === 0 && !loadError ? (
                                                <span className="inline-flex flex-col items-center gap-2 font-medium text-emerald-600 dark:text-emerald-400">
                                                    <ShieldCheck size={28} />
                                                    No active SLA breaches. Excellent service levels.
                                                </span>
                                            ) : (
                                                <span className="text-gray-500">
                                                    {hasFilters ? 'No breaches match your filters.' : 'No data to show yet.'}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ) : (
                                    visible.map((b) => (
                                        <tr key={b.id} className="transition hover:bg-gray-50 dark:hover:bg-gray-700/40">
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-gray-900 dark:text-white">{b.title}</div>
                                                <div className="max-w-md truncate text-xs text-gray-500" title={b.description}>{b.description}</div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${severityClass(b.severity)}`}>
                                                    {b.severity || 'N/A'}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-gray-600 dark:text-gray-300">{b.region || '—'}</td>
                                            <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-gray-600 dark:text-gray-400">
                                                {b.sla_deadline ? new Date(b.sla_deadline).toLocaleString() : 'N/A'}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3">
                                                <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-red-600 dark:text-red-400">
                                                    <Clock size={14} /> {formatOverdue(b.overdue_minutes)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => openModal(b)}
                                                    className="whitespace-nowrap rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:border-blue-600 hover:bg-blue-600 hover:text-white dark:border-blue-500/40 dark:text-blue-400 dark:hover:bg-blue-600 dark:hover:text-white"
                                                >
                                                    Clear Breach
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* CLEAR SLA MODAL */}
            {selectedTicket && (
                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="clear-sla-title"
                        onKeyDown={(e) => e.key === 'Escape' && closeModal()}
                        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-lg w-full border border-gray-200 dark:border-gray-700">
                        <div className="flex justify-between items-center p-5 border-b border-gray-200 dark:border-gray-700">
                            <div>
                                <h3 id="clear-sla-title" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                    <AlertCircle size={18} className="text-orange-500" />
                                    Clear SLA Breach
                                </h3>
                                <p className="text-xs text-gray-500 mt-1 truncate">{selectedTicket.title}</p>
                            </div>
                            <button type="button" aria-label="Close" onClick={closeModal} className="text-gray-400 hover:text-gray-900 dark:hover:text-white">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleClearSLA} className="p-5 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase mb-1">
                                    Reason <span className="text-red-500">*</span>
                                </label>
                                <select
                                    autoFocus
                                    aria-label="Reason"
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
                                    aria-label="Comment"
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    required
                                    rows="3"
                                    placeholder="Explain why this SLA breach is being cleared..."
                                    className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                                />
                            </div>

                            {formError && (
                                <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
                                    {formError}
                                </p>
                            )}

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white py-2.5 rounded-lg font-bold text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white py-2.5 rounded-lg font-bold text-sm"
                                >
                                    {submitting && <RefreshCw size={14} className="animate-spin" />}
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
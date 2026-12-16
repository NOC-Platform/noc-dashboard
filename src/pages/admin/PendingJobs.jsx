import { useState, useEffect } from 'react';
import axios from 'axios';
import { Clock, AlertCircle, ChevronRight } from 'lucide-react';
import { useTerminology } from '../../TerminologyContext'; 

export default function PendingJobs() {
  const { t, tp } = useTerminology(); 
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [releasing, setReleasing] = useState(null);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const fetchData = async () => {
    try {
      const res = await axios.get(`${API_URL}/analytics/pending-tickets`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTickets(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000); // Auto-refresh
    return () => clearInterval(interval);
  }, []);

  const formatTime = (iso) => {
    if (!iso) return 'N/A';
    return new Date(iso).toLocaleString();
  };

  const handleRelease = async (ticketId) => {
    if (!window.confirm('Release this ticket back to the dispatch queue?')) return;
    setReleasing(ticketId);
    try {
      await axios.post(
        `${API_URL}/tickets/${ticketId}/transition`,
        { status: 'assigned' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Release failed');
    } finally {
      setReleasing(null);
    }
  };

  if (loading) return <p className="text-gray-500">Loading pending jobs...</p>;

  return (
    <div className="flex flex-col h-[calc(100vh-130px)]">
      <div className="mb-4 shrink-0">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Pending {tp('jobs')}</h1>
        <p className="text-gray-500 dark:text-gray-400">
          {tickets.length} {t('tickets', 'ticket').toLowerCase()}{tickets.length === 1 ? '' : 's'} awaiting parts, vendor response, or customer action
        </p>
      </div>

      <div className="rounded-lg border overflow-hidden bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 flex-1 min-h-0">
        <div className="overflow-auto h-full">
          {tickets.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No pending tickets. All jobs are in progress or completed.
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {tickets.map((t) => (
                <div key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <button
                    onClick={() => setExpandedId(expandedId === t.id ? null : t.id)}
                    className="w-full text-left px-4 py-3 flex items-start gap-3"
                  >
                    <AlertCircle size={20} className="text-orange-500 mt-1 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-sm text-gray-900 dark:text-white truncate">
                            {t.title}
                          </h3>
                          <p className="text-xs text-gray-500 truncate">{t.description}</p>
                        </div>
                        <ChevronRight
                          size={16}
                          className={`text-gray-400 shrink-0 transition-transform ${
                            expandedId === t.id ? 'rotate-90' : ''
                          }`}
                        />
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                        <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 font-bold uppercase">
                          {t.severity}
                        </span>
                        <span>{t.region}</span>
                        {t.assigned_technician && (
                          <span>Assigned: {t.assigned_technician}</span>
                        )}
                      </div>
                    </div>
                  </button>

                  {expandedId === t.id && (
                    <div className="px-4 pb-4 pl-14 space-y-3">
                      <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
                        <p className="text-xs font-bold text-orange-700 dark:text-orange-400 mb-1">
                          Reason / Comment:
                        </p>
                        <p className="text-sm text-gray-700 dark:text-gray-300">{t.latest_reason}</p>
                        <p className="text-[10px] text-gray-500 mt-1">
                          <Clock size={10} className="inline" /> {formatTime(t.reason_at)}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <p className="text-gray-500">Created:</p>
                          <p className="font-medium text-gray-900 dark:text-white">{formatTime(t.created_at)}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">SLA Deadline:</p>
                          <p className={`font-medium ${t.sla_breached ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
                            {formatTime(t.sla_deadline)}
                          </p>
                        </div>
                      </div>

                      <button 
                        onClick={() => handleRelease(t.id)}
                        disabled={releasing === t.id}
                        className="w-full mt-2 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-colors disabled:opacity-50"
                      >
                        {releasing === t.id ? 'Releasing...' : 'Release Job'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
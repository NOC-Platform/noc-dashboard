import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useTheme } from './ThemeContext';
import { Clock, ChevronRight, CheckCircle, Play } from 'lucide-react';
import {
  isShiftStarted, startShift, broadcastShiftStarted,
  isBeforeStart, isAfterCutoff, SHIFT_EVENT_ENDED, SHIFT_EVENT_STARTED,
} from './utils/workday';

export default function EngineerJobs() {
  const { isDark } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [forceShiftDate, setForceShiftDate] = useState(null);
  const [shiftActive, setShiftActive] = useState(() => isShiftStarted());
  const navigate = useNavigate();

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const onEnd = () => { setShiftActive(false); setTickets([]); };
    const onStart = () => setShiftActive(true);
    window.addEventListener(SHIFT_EVENT_ENDED, onEnd);
    window.addEventListener(SHIFT_EVENT_STARTED, onStart);
    return () => {
      window.removeEventListener(SHIFT_EVENT_ENDED, onEnd);
      window.removeEventListener(SHIFT_EVENT_STARTED, onStart);
    };
  }, []);

  useEffect(() => {
    const onPending = (e) => {
      const id = e.detail;
      setTickets((prev) => prev.filter((t) => t.id !== id));
    };
    window.addEventListener('job-pending', onPending);
    return () => window.removeEventListener('job-pending', onPending);
  }, []);

  // Poll /engineer/me for force-shift override
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const forced = res.data?.force_shift_date || null;
        setForceShiftDate(forced);
        if (forced && isShiftStarted(forced)) setShiftActive(true);
      } catch (err) {
        console.error(err);
      }
    };
    fetchProfile();
    const interval = setInterval(fetchProfile, 30000);
    return () => clearInterval(interval);
  }, [token, API_URL]);

  useEffect(() => {
    if (!shiftActive) { setLoading(false); return undefined; }
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/tickets/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTickets(res.data || []);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [shiftActive, token, API_URL]);

  const handleBeginShift = () => {
    startShift();
    broadcastShiftStarted();
    setShiftActive(true);
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DISASTER': return 'bg-red-500/20 text-red-500 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-500 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
    }
  };

  if (!shiftActive) {
    const now = new Date();
    const beforeStart = isBeforeStart(now, forceShiftDate);
    const afterCutoff = isAfterCutoff(now, forceShiftDate);

    const headline = afterCutoff
      ? 'Shift Ended'
      : beforeStart
        ? 'Shift Not Yet Started'
        : 'Ready to Begin Your Shift?';

    const body = afterCutoff
      ? 'Your workday has ended. Jobs will be available again tomorrow.'
      : beforeStart
        ? 'Your shift starts at 6:00 AM. Please come back then — or ask your admin to start your shift early.'
        : 'Tap the button below to start your workday and see your assigned jobs.';

    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center">
        <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-5">
          <Play size={34} className="text-blue-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{headline}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mb-6">{body}</p>

        {!afterCutoff && !beforeStart && (
          <button
            onClick={handleBeginShift}
            className="w-full max-w-xs py-3.5 rounded-xl font-bold text-white shadow-lg active:scale-95 transition"
            style={{ backgroundColor: 'var(--tenant-primary)' }}
          >
            Begin Shift
          </button>
        )}
      </div>
    );
  }

  if (loading) return <p className="text-gray-500">Loading jobs...</p>;

  return (
    <div>
      {forceShiftDate && (
        <div className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400">
          <strong>Admin has started your shift.</strong> You can access your jobs now.
        </div>
      )}

      <div className="mb-4 md:mb-6">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">My Assigned Jobs</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">{tickets.length} open tickets</p>
      </div>

      {tickets.length === 0 ? (
        <div className="text-center py-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <CheckCircle size={48} className="mx-auto mb-3 text-green-500" />
          <p className="text-sm text-gray-500 dark:text-gray-400">No jobs assigned to you.</p>
        </div>
      ) : (
        <div className="h-[calc(100vh-260px)] md:h-[calc(100vh-240px)] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                onClick={() => navigate(`/engineer/jobs/${ticket.id}`)}
                className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 cursor-pointer hover:border-blue-500 dark:hover:border-blue-500 transition-colors"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${getSeverityColor(ticket.severity)}`}>
                    {ticket.severity}
                  </span>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <Clock size={10} /> SLA: {ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'N/A'}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1">{ticket.title}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-3">{ticket.description}</p>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                    {ticket.status.replace('_', ' ')}
                  </span>
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
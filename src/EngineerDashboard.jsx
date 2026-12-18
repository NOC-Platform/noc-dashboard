import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Clock, CheckCircle, Play, TrendingUp, AlertTriangle, ChevronRight } from 'lucide-react';
import {
  isShiftStarted, startShift, broadcastShiftStarted,
  isBeforeStart, isAfterCutoff, SHIFT_EVENT_ENDED, SHIFT_EVENT_STARTED,
} from './utils/workday';

export default function EngineerDashboard() {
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

  // 5-second poll for force-shift overrides
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const forced = res.data?.force_shift_date || null;
        setForceShiftDate(forced);
        const forcedToday = forced && isShiftStarted(forced);
        if (forcedToday) {
          setShiftActive(true);
        } else if (shiftActive && !forcedToday && !isShiftStarted()) {
          setShiftActive(false);
          setTickets([]);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchProfile();
    const interval = setInterval(fetchProfile, 5000);
    return () => clearInterval(interval);
  }, [token, API_URL, shiftActive]);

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

  if (!shiftActive) {
    const now = new Date();
    const beforeStart = isBeforeStart(now, forceShiftDate);
    const afterCutoff = isAfterCutoff(now, forceShiftDate);

    const headline = afterCutoff
      ? 'Shift Ended'
      : beforeStart
        ? 'Shift Not Yet Started'
        : 'Ready to Begin Your Shift?';

    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center">
        <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-5">
          <Play size={34} className="text-blue-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{headline}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mb-6">
          {afterCutoff
            ? 'Your workday has ended. Jobs will be available again tomorrow.'
            : beforeStart
              ? 'Your shift starts at 6:00 AM. Please come back then — or ask your admin to start your shift early.'
              : 'Tap the button below to start your workday and see your assigned jobs.'}
        </p>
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

  if (loading) return <p className="text-gray-500 p-6">Loading...</p>;

  const activeCount = tickets.length;
  const resolvedCount = tickets.filter(t => t.status === 'resolved').length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">Good morning!</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Here's your workload for today.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <p className="text-xs text-gray-500">Active Jobs</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{activeCount}</p>
        </div>
        <div className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <p className="text-xs text-gray-500">Resolved Today</p>
          <p className="text-2xl font-bold text-green-600">{resolvedCount}</p>
        </div>
      </div>

      <h2 className="font-bold text-gray-900 dark:text-white">Assigned to You</h2>
      {tickets.length === 0 ? (
        <div className="text-center py-12 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <CheckCircle size={48} className="mx-auto mb-3 text-green-500" />
          <p className="text-sm text-gray-500">No active jobs assigned.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {tickets.slice(0, 6).map((ticket) => (
            <div
              key={ticket.id}
              onClick={() => navigate(`/engineer/jobs/${ticket.id}`)}
              className="p-4 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 cursor-pointer hover:border-blue-500 transition"
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded border">
                  {ticket.severity}
                </span>
              </div>
              <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1">{ticket.title}</h3>
              <p className="text-xs text-gray-500 line-clamp-2 mb-2">{ticket.description}</p>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                  {ticket.status.replace('_', ' ')}
                </span>
                <ChevronRight size={16} className="text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
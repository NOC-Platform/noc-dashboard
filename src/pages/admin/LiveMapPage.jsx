import { useState, useEffect } from 'react';
import axios from 'axios';
import { MapPin, RefreshCw, Users, Clock } from 'lucide-react';
import { useTheme } from '../../ThemeContext';
import MapView from '../../components/MapView';

export default function LiveMapPage() {
  const { isDark } = useTheme();
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState('');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  const fetchEngineers = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/analytics/live-engineers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEngineers(res.data.engineers || []);
      setLastUpdated(new Date());
      setError('');
    } catch (err) {
      if (err.response?.status === 403) {
        setError('Live location tracking requires the Enterprise plan. Contact your administrator to upgrade.');
      } else {
        setError(err.response?.data?.detail || 'Failed to load live engineers');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchEngineers();
    const interval = setInterval(() => fetchEngineers(true), 10000);
    return () => clearInterval(interval);
  }, []);

  const totalCount = engineers.length;
  const activeCount = engineers.filter((e) => e.is_tracking && e.ticket).length;
  const availableCount = engineers.filter((e) => e.is_tracking && !e.ticket).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-500"><Users size={20} /></div>
            <div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Engineers Online</p>
              <p className="text-2xl font-bold">{totalCount}</p>
            </div>
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500"><MapPin size={20} /></div>
            <div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>En Route / On Job</p>
              <p className="text-2xl font-bold">{activeCount}</p>
            </div>
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500"><Clock size={20} /></div>
            <div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Available</p>
              <p className="text-2xl font-bold">{availableCount}</p>
            </div>
          </div>
        </div>
      </div>

      <div className={`rounded-xl border p-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Live Engineer Map</h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {lastUpdated ? `Last updated: ${lastUpdated.toLocaleTimeString()}` : 'Loading...'}
            </p>
          </div>
          <button
            onClick={() => fetchEngineers()}
            className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}
            title="Refresh now"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/50 text-red-500 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="h-96 flex items-center justify-center text-slate-500">Loading map...</div>
        ) : engineers.length === 0 ? (
          <div className={`h-96 flex flex-col items-center justify-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            <MapPin size={48} className="mb-3" />
            <p className="font-bold">No engineers are currently tracking</p>
            <p className="text-sm mt-1">Engineers only appear when they're en route or on a job</p>
          </div>
        ) : (
          <MapView engineers={engineers} height="600px" />
        )}
      </div>
    </div>
  );
}
import { useState, useEffect, useRef, useMemo } from 'react';
import axios from 'axios';
import { MapPin, RefreshCw, Users, Clock, Search, Navigation } from 'lucide-react';
import { useTheme } from '../../ThemeContext';
import MapView from '../../components/MapView';

export default function LiveMapPage() {
  const { isDark } = useTheme();
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [focusedTechId, setFocusedTechId] = useState(null);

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
        setError('Live location tracking requires the Enterprise plan.');
      } else {
        setError(err.response?.data?.detail || 'Failed to load live engineers');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchEngineers();
    const interval = setInterval(() => fetchEngineers(true), 5000);
    return () => clearInterval(interval);
  }, []);

  const isOnline = (eng) => {
    if (!eng.last_ping_at) return false;
    return Date.now() - new Date(eng.last_ping_at).getTime() < 3 * 60 * 1000;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [...engineers].sort((a, b) => {
      const aOn = isOnline(a) ? 0 : 1;
      const bOn = isOnline(b) ? 0 : 1;
      return aOn - bOn || (a.name || '').localeCompare(b.name || '');
    });
    if (!q) return list;
    return list.filter((e) =>
      [e.name, e.email, e.region, e.ticket?.title]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [engineers, search]);

  const totalOnline = engineers.filter(isOnline).length;
  const activeCount = engineers.filter((e) => isOnline(e) && e.ticket).length;
  const availableCount = engineers.filter((e) => isOnline(e) && !e.ticket).length;

  const focusedEngineer = focusedTechId
    ? engineers.find((e) => e.technician_id === focusedTechId)
    : null;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500"><Users size={20} /></div>
            <div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Engineers Online</p>
              <p className="text-2xl font-bold">{totalOnline}</p>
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
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500"><Clock size={20} /></div>
            <div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Available</p>
              <p className="text-2xl font-bold">{availableCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Split layout: map left, panel right */}
      <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px]">
          {/* Left: map */}
          <div>
            <div className="flex justify-between items-center p-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Live Engineer Map</h2>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {lastUpdated ? `Last updated: ${lastUpdated.toLocaleTimeString()}` : 'Loading...'}
                </p>
              </div>
              <button onClick={() => fetchEngineers()} title="Refresh now"
                className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}
              >
                <RefreshCw size={18} />
              </button>
            </div>

            {error && (
              <div className="m-4 p-3 rounded-lg bg-red-500/10 border border-red-500/50 text-red-500 text-sm">{error}</div>
            )}

            <div className="p-4">
              {loading ? (
                <div className="h-[520px] flex items-center justify-center text-slate-500">Loading map...</div>
              ) : engineers.length === 0 ? (
                <div className={`h-[520px] flex flex-col items-center justify-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  <MapPin size={48} className="mb-3" />
                  <p className="font-bold">No engineers are currently tracking</p>
                  <p className="text-sm mt-1">Engineers appear when their shift is active</p>
                </div>
              ) : (
                <MapView engineers={engineers} height="520px" focusedTechId={focusedTechId} />
              )}
            </div>
          </div>

          {/* Right: engineer list */}
          <aside className={`border-t lg:border-t-0 lg:border-l ${isDark ? 'border-slate-800' : 'border-slate-200'} flex flex-col`}>
            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className={`text-sm font-bold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Engineers ({filtered.length})
              </h3>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, email, region…"
                  className={`w-full pl-9 pr-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500 ${
                    isDark ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </div>
              <div className="flex items-center gap-3 mt-3 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> Online
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-slate-400" /> Offline
                </span>
              </div>
            </div>

            <ul className={`flex-1 overflow-y-auto divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`} style={{ maxHeight: '580px' }}>
              {filtered.length === 0 ? (
                <li className={`p-6 text-center text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No engineers match your search.</li>
              ) : filtered.map((eng) => {
                const online = isOnline(eng);
                const focused = focusedTechId === eng.technician_id;
                return (
                  <li key={eng.technician_id}
                    onClick={() => setFocusedTechId(eng.technician_id)}
                    className={`p-3 cursor-pointer transition-colors ${
                      focused
                        ? isDark ? 'bg-blue-500/10' : 'bg-blue-50'
                        : isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${online ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-semibold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {eng.name}
                        </p>
                        <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {eng.region}{eng.specialty ? ` · ${eng.specialty}` : ''}
                        </p>
                        {eng.ticket ? (
                          <p className={`mt-1 text-xs truncate ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                             {eng.ticket.title}
                          </p>
                        ) : online ? (
                          <p className={`mt-1 text-xs ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Available</p>
                        ) : (
                          <p className={`mt-1 text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Offline</p>
                        )}
                        <p className={`mt-1 text-[11px] tabular-nums ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                          {online ? `Last ping: ${new Date(eng.last_ping_at).toLocaleTimeString()}` : 'No recent ping'}
                        </p>
                      </div>
                      <Navigation size={14} className={`mt-1 shrink-0 ${focused ? 'text-blue-500' : isDark ? 'text-slate-600' : 'text-slate-300'}`} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      </div>
    </div>
  );
}
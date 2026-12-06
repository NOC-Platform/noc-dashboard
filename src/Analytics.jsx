import { useState, useEffect } from 'react';
import axios from 'axios';
import { useTheme } from './ThemeContext';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';

export default function Analytics() {
  const { isDark } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/tickets/`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
        setTickets(res.data || []);
      } catch (err) {
        console.error("Failed to fetch tickets", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <p className="text-gray-500">Loading Analytics...</p>;

  const regionData = tickets.reduce((acc, t) => {
    const r = t.region || 'Unknown';
    const existing = acc.find(item => item.name === r);
    if (existing) existing.value += 1; else acc.push({ name: r, value: 1 });
    return acc;
  }, []).sort((a, b) => b.value - a.value);

  const trendData = tickets.reduce((acc, t) => {
    const date = new Date(t.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const existing = acc.find(item => item.date === date);
    if (existing) existing.alerts += 1; else acc.push({ date, alerts: 1 });
    return acc;
  }, []);

  return (
    <div>
      <div className="mb-4 md:mb-8">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">Analytics Insights</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">Full network breakdown and regional heatmap.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8 mb-6 md:mb-8">
        <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-base md:text-lg font-bold mb-3 md:mb-4 text-gray-900 dark:text-white">Alarm Trends</h2>
          <div className="h-56 md:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} />
                <XAxis dataKey="date" stroke={isDark ? "#9ca3af" : "#4b5563"} tick={{ fontSize: 10 }} />
                <YAxis stroke={isDark ? "#9ca3af" : "#4b5563"} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', borderColor: isDark ? '#374151' : '#e5e7eb', color: isDark ? '#fff' : '#000' }} />
                <Line type="monotone" dataKey="alerts" stroke="#3b82f6" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
          <h2 className="text-base md:text-lg font-bold mb-3 md:mb-4 text-gray-900 dark:text-white">Regional Alarm Density</h2>
          <div className="h-56 md:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? "#374151" : "#e5e7eb"} />
                <XAxis type="number" stroke={isDark ? "#9ca3af" : "#4b5563"} tick={{ fontSize: 10 }} />
                <YAxis dataKey="name" type="category" stroke={isDark ? "#9ca3af" : "#4b5563"} width={90} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', borderColor: isDark ? '#374151' : '#e5e7eb', color: isDark ? '#fff' : '#000' }} />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
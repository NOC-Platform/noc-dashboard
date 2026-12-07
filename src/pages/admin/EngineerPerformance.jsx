import { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { useTheme } from '../../ThemeContext';

export default function EngineerPerformance() {
  const { isDark } = useTheme();
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/analytics/engineer-performance`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setStats(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <p className="text-gray-500">Loading performance data...</p>;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Engineer Performance</h1>
        <p className="text-gray-500 dark:text-gray-400">Resolved tickets, average time, and SLA compliance per engineer.</p>
      </div>

      {/* Resolved tickets chart */}
      <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm mb-6">
        <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Tickets Resolved</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats} layout="vertical" margin={{ left: 100 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} horizontal={false} />
              <XAxis type="number" stroke={isDark ? "#9ca3af" : "#4b5563"} allowDecimals={false} />
              <YAxis dataKey="name" type="category" stroke={isDark ? "#9ca3af" : "#4b5563"} width={120} tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', color: isDark ? '#fff' : '#000' }} />
              <Bar dataKey="resolved_count" fill="#10b981" name="Resolved" radius={[0, 4, 4, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SLA compliance chart */}
      <div className="p-4 md:p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
        <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">SLA Compliance %</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats} layout="vertical" margin={{ left: 100 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} horizontal={false} />
              <XAxis type="number" domain={[0, 100]} stroke={isDark ? "#9ca3af" : "#4b5563"} />
              <YAxis dataKey="name" type="category" stroke={isDark ? "#9ca3af" : "#4b5563"} width={120} tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', color: isDark ? '#fff' : '#000' }} />
              <Bar dataKey="sla_compliance_pct" fill="#3b82f6" name="SLA Compliance %" radius={[0, 4, 4, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
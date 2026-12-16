import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useTheme } from '../../ThemeContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { API_URL, REGIONS, cleanRegion, Header, Summary, Select, Panel, RankTable } from './KpiUI';

export default function EngineerPerformance() {
  const { isDark } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState('all');
  const [engineer, setEngineer] = useState('all');
  const token = localStorage.getItem('token');

  useEffect(() => {
    const load = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const [t, e] = await Promise.all([
          axios.get(`${API_URL}/tickets/`, config),
          axios.get(`${API_URL}/technicians/`, config),
        ]);
        setTickets(t.data || []);
        setEngineers(e.data || []);
      } catch (err) {
        console.error('Failed to fetch data', err);
      } finally {
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, [token]);

  const data = useMemo(() => {
    const done = tickets.filter((t) =>
      (t.status === 'resolved' || t.status === 'closed') &&
      (region === 'all' || cleanRegion(t.region || t.customer_region) === region) &&
      (engineer === 'all' || String(t.assigned_technician_id) === engineer));

    let met = 0, ms = 0, timed = 0;
    const days = {}, people = {};
    done.forEach((t) => {
      const ok = !t.sla_breached;
      if (ok) met++;
      const end = new Date(t.resolved_at || NaN);
      const diff = end - new Date(t.created_at || NaN);
      if (diff > 0) { ms += diff; timed++; }
      if (!isNaN(end)) {
        const key = new Date(end).setHours(0, 0, 0, 0);
        days[key] = (days[key] || 0) + 1;
      }
      const id = t.assigned_technician_id;
      if (id) {
        people[id] = people[id] || { id, resolved: 0, met: 0 };
        people[id].resolved++;
        if (ok) people[id].met++;
      }
    });

    return {
      total: done.length,
      breaches: done.length - met,
      sla: done.length ? Math.round((met / done.length) * 100) : null,
      hours: timed ? (ms / timed / 3600000).toFixed(1) : null,
      daily: Object.keys(days).map(Number).sort((a, b) => a - b).map((d) => ({
        date: new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        tickets: days[d],
      })),
      top: Object.values(people)
        .sort((a, b) => b.resolved - a.resolved)
        .slice(0, 5)
        .map((p) => ({
          ...p,
          name: engineers.find((e) => String(e.id) === String(p.id))?.name || 'Unknown',
          sla_compliance: Math.round((p.met / p.resolved) * 100),
        })),
    };
  }, [tickets, engineers, region, engineer]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading performance data...</div>;

  const axis = { stroke: isDark ? '#9ca3af' : '#6b7280', tickLine: false, axisLine: false, tick: { fontSize: 12 } };

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-8">
      <Header title="Engineer Performance" subtitle="Resolved and closed tickets by engineer and region.">
        <Select label="Region" value={region} onChange={setRegion} options={[['all', 'All regions'], ...REGIONS.map((r) => [r, r])]} />
        <Select label="Engineer" value={engineer} onChange={setEngineer} options={[['all', 'All engineers'], ...engineers.map((e) => [String(e.id), e.name])]} />
      </Header>

      {data.total === 0 ? (
        <Panel className="p-12 text-center text-gray-500">No resolved tickets for these filters. Try another region or engineer.</Panel>
      ) : (
        <>
          <Summary sla={data.sla} items={[['Resolved', data.total], ['Breached', data.breaches], ['Avg resolution', data.hours && `${data.hours}h`]]} />
          <Panel className="p-5">
            <h2 className="mb-4 font-semibold text-gray-900 dark:text-white">Tickets resolved per day</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.daily}>
                  <CartesianGrid vertical={false} stroke={isDark ? '#374151' : '#e5e7eb'} />
                  <XAxis dataKey="date" {...axis} />
                  <YAxis allowDecimals={false} width={32} {...axis} />
                  <Tooltip cursor={{ fillOpacity: 0.1 }} contentStyle={{ background: isDark ? '#1f2937' : '#fff', border: '1px solid #9ca3af', borderRadius: 6 }} />
                  <Bar dataKey="tickets" fill="#6366f1" radius={[3, 3, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          <div className="space-y-2">
            <h2 className="font-semibold text-gray-900 dark:text-white">Top 5 engineers</h2>
            <RankTable rows={data.top} columns={[['Engineer', (p) => p.name], ['Resolved', (p) => p.resolved]]} />
          </div>
        </>
      )}
    </div>
  );
}

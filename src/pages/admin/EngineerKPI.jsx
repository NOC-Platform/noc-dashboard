import { useState, useEffect } from 'react';
import axios from 'axios';
import { useTerminology } from '../../TerminologyContext';
import KPIDrawer from './KPIDrawer';
import { API_URL, REGIONS, SORTS, cleanRegion, resolvedOf, summarize, sortRows, Header, Summary, Select, SearchBox, RankTable } from './KpiUI';

export default function EngineerKPI() {
  const { tp } = useTerminology();
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('resolved');
  const [selectedId, setSelectedId] = useState(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/analytics/engineer-performance`, { headers: { Authorization: `Bearer ${token}` } });
        setEngineers(res.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [token]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;

  const q = search.trim().toLowerCase();
  const rows = sortRows(engineers.filter((e) =>
    (region === 'all' || cleanRegion(e.region) === region) &&
    (!q || `${e.name || ''} ${e.email || ''}`.toLowerCase().includes(q))), sortBy);
  const stats = summarize(rows);
  const noun = tp('engineers', 'engineers');

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <Header title={`${noun} KPI`} subtitle="Select a row to see the full breakdown.">
        <SearchBox value={search} onChange={setSearch} placeholder={`Search ${noun.toLowerCase()}`} />
        <Select label="Region" value={region} onChange={setRegion} options={[['all', 'All regions'], ...REGIONS.map((r) => [r, r])]} />
        <Select label="Sort by" value={sortBy} onChange={setSortBy} options={SORTS} />
      </Header>
      <Summary sla={stats.sla} items={[[noun, rows.length], ['Resolved', stats.resolved], ['Avg resolution', stats.hours && `${stats.hours}h`]]} />
      <RankTable
        rows={rows}
        onSelect={setSelectedId}
        empty="No matches. Clear the search or choose another region."
        columns={[
          ['Name', (e) => (<><p className="font-semibold text-gray-900 dark:text-white">{e.name}</p><p className="text-xs text-gray-500">{e.email}</p></>)],
          ['Region', (e) => e.region || '—'],
          ['Resolved', resolvedOf],
          ['Avg time', (e) => (resolvedOf(e) ? `${e.avg_resolution_hours ?? '—'}h` : '—')],
        ]}
      />
      {selectedId && <KPIDrawer type="engineer" entityId={selectedId} onClose={() => setSelectedId(null)} rankingsData={engineers} />}
    </div>
  );
}

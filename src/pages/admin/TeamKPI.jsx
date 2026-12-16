import { useState, useEffect } from 'react';
import axios from 'axios';
import { Crown } from 'lucide-react';
import KPIDrawer from './KPIDrawer';
import { API_URL, SORTS, resolvedOf, summarize, sortRows, Header, Summary, Select, SearchBox, RankTable } from './KpiUI';

export default function TeamKPI() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('resolved');
  const [selectedId, setSelectedId] = useState(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/analytics/team-performance`, { headers: { Authorization: `Bearer ${token}` } });
        setTeams(res.data || []);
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
  const rows = sortRows(teams.filter((t) => !q || `${t.name || ''} ${t.lead_name || ''}`.toLowerCase().includes(q)), sortBy);
  const stats = summarize(rows);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <Header title="Team KPI" subtitle="Select a team to see the full breakdown.">
        <SearchBox value={search} onChange={setSearch} placeholder="Search teams or leads" />
        <Select label="Sort by" value={sortBy} onChange={setSortBy} options={SORTS} />
      </Header>
      <Summary sla={stats.sla} items={[['Teams', rows.length], ['Resolved', stats.resolved], ['Avg resolution', stats.hours && `${stats.hours}h`]]} />
      <RankTable
        rows={rows}
        onSelect={setSelectedId}
        empty="No teams match your search."
        columns={[
          ['Team', (t) => <span className="font-semibold text-gray-900 dark:text-white">{t.name}</span>],
          ['Lead', (t) => (t.lead_name ? <span className="inline-flex items-center gap-1"><Crown size={12} className="text-amber-500" />{t.lead_name}</span> : '—')],
          ['Members', (t) => t.member_count],
          ['Resolved', resolvedOf],
          ['Avg time', (t) => (resolvedOf(t) ? `${t.avg_resolution_hours ?? '—'}h` : '—')],
        ]}
      />
      {selectedId && <KPIDrawer type="team" entityId={selectedId} onClose={() => setSelectedId(null)} rankingsData={teams} />}
    </div>
  );
}

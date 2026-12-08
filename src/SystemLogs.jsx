import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { FileText, Activity, Download, Search, Filter, Calendar } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function SystemLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all'); // We will derive roles from data
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await axios.get(`${API_URL}/tickets/`, { 
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } 
        });
        // Sort by newest first
        const sorted = res.data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setLogs(sorted);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
    const interval = setInterval(fetchLogs, 10000);
    return () => clearInterval(interval);
  }, []);

  // --- EXPORT TO EXCEL FUNCTION ---
  const handleExport = () => {
    const dataToExport = filteredLogs.map(log => ({
      'Log ID': log.id,
      'Timestamp': new Date(log.created_at).toLocaleString(),
      'Ticket Title': log.title,
      'Action/Status': log.status.toUpperCase(),
      'Region': log.region || 'Unknown',
      'Assigned To': log.assigned_technician_id || 'Unassigned',
      'SLA Breached': log.sla_breached ? 'YES' : 'NO',
      'Severity': log.severity
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "System Logs");
    XLSX.writeFile(workbook, `NOC_System_Logs_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // --- FILTERING ENGINE ---
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      // 1. Text Search (Title or ID)
      const matchesSearch = 
        log.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        log.id?.toLowerCase().includes(searchTerm.toLowerCase());

      // 2. Action Filter (Status)
      const matchesAction = actionFilter === 'all' || log.status.toLowerCase() === actionFilter.toLowerCase();

      // 3. Date Filter
      const logDate = new Date(log.created_at);
      const matchesStartDate = !startDate || logDate >= new Date(startDate);
      // Add 1 day to end date to include the full day
      const matchesEndDate = !endDate || logDate <= new Date(new Date(endDate).setDate(new Date(endDate).getDate() + 1));

      // 4. Role Filter (Simulated: Since this is ticket data, we check if it's assigned or unassigned)
      let matchesRole = true;
      if (roleFilter === 'assigned') matchesRole = !!log.assigned_technician_id;
      if (roleFilter === 'unassigned') matchesRole = !log.assigned_technician_id;
      
      return matchesSearch && matchesAction && matchesStartDate && matchesEndDate && matchesRole;
    });
  }, [logs, searchTerm, actionFilter, roleFilter, startDate, endDate]);

  if (loading) return <div className="p-8 text-gray-500 animate-pulse">Loading system logs...</div>;

  return (
    <div className="flex flex-col h-[calc(100vh-130px)]">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">System Activity Logs</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Audit trail of all recent system events and alerts.</p>
        </div>
        <button 
          onClick={handleExport}
          className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors shadow-sm"
        >
          <Download size={16} /> Export to Excel
        </button>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm mb-4 shrink-0">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="Search ID or title..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white outline-none focus:border-blue-500"
            />
          </div>

          {/* Action Filter */}
          <div className="relative flex items-center">
            <Filter className="absolute left-3 text-gray-400 pointer-events-none" size={16} />
            <select 
              value={actionFilter} 
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white outline-none focus:border-blue-500 appearance-none"
            >
              <option value="all">All Actions</option>
              <option value="new">New</option>
              <option value="assigned">Assigned</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {/* Role/Assignment Filter */}
          <div className="relative flex items-center">
            <select 
              value={roleFilter} 
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white outline-none focus:border-blue-500 appearance-none"
            >
              <option value="all">All Roles</option>
              <option value="assigned">Assigned to Engineer</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </div>

          {/* Start Date */}
          <div className="relative flex items-center">
            <Calendar className="absolute left-3 text-gray-400 pointer-events-none" size={16} />
            <input 
              type="date" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white outline-none focus:border-blue-500"
              title="Start Date"
            />
          </div>

          {/* End Date */}
          <div className="relative flex items-center">
            <Calendar className="absolute left-3 text-gray-400 pointer-events-none" size={16} />
            <input 
              type="date" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white outline-none focus:border-blue-500"
              title="End Date"
            />
          </div>

        </div>
      </div>

      {/* TABLE WITH INTERNAL SCROLL */}
      <div className="rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm flex flex-col flex-1 min-h-0">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 shrink-0 bg-gray-50 dark:bg-gray-900/50 rounded-t-xl">
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-blue-500" />
            <h2 className="font-bold text-gray-900 dark:text-white">Event Stream</h2>
          </div>
          <span className="text-xs px-2.5 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full font-bold">
            {filteredLogs.length} EVENTS
          </span>
        </div>

        {/* THE SCROLLING CONTAINER */}
        <div className="overflow-auto flex-1 min-h-0">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 uppercase text-xs bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-3 font-semibold">Time</th>
                <th className="px-6 py-3 font-semibold">Event / Ticket</th>
                <th className="px-6 py-3 font-semibold">Action</th>
                <th className="px-6 py-3 font-semibold">Region</th>
                <th className="px-6 py-3 font-semibold">Log ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                    No logs match your current filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <FileText size={16} className="text-gray-400" />
                        <span className="font-medium text-gray-900 dark:text-white truncate max-w-xs">{log.title}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                        log.status === 'new' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                        log.status === 'assigned' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                        log.status === 'resolved' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                        'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                      {(log.region || 'Unknown').replace(' Region', '')}
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-gray-400">
                      {log.id.split('-')[0]}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
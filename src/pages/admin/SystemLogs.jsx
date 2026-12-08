import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Download, Search, Filter, Calendar, User, Activity } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function SystemLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/analytics/audit-logs`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        // Sort newest first
        const sorted = res.data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setLogs(sorted);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  // --- EXPORT TO EXCEL ---
  const handleExport = () => {
    const dataToExport = filteredLogs.map(log => ({
      'Timestamp': new Date(log.timestamp).toLocaleString(),
      'User Name': log.user_name,
      'User Email': log.user_email,
      'Role': log.user_role.toUpperCase(),
      'Action': log.action.replace(/_/g, ' ').toUpperCase(),
      'Entity Type': log.entity_type,
      'Entity ID': log.entity_id || 'N/A'
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Audit Logs");
    XLSX.writeFile(workbook, `NOC_Audit_Logs_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // --- FILTERING ENGINE ---
  // Get unique actions for the dropdown
  const uniqueActions = [...new Set(logs.map(l => l.action))];

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      // 1. Search (User Name, Email, or Action)
      const matchesSearch = 
        log.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.action?.toLowerCase().includes(searchTerm.toLowerCase());

      // 2. Role Filter
      const matchesRole = roleFilter === 'all' || log.user_role === roleFilter;

      // 3. Action Filter
      const matchesAction = actionFilter === 'all' || log.action === actionFilter;

      // 4. Date Filter
      const logDate = new Date(log.timestamp);
      const matchesStartDate = !startDate || logDate >= new Date(startDate);
      // Add 1 day to end date so it includes the full day
      const matchesEndDate = !endDate || logDate <= new Date(new Date(endDate).setDate(new Date(endDate).getDate() + 1));

      return matchesSearch && matchesRole && matchesAction && matchesStartDate && matchesEndDate;
    });
  }, [logs, searchTerm, roleFilter, actionFilter, startDate, endDate]);

  if (loading) return <div className="p-8 text-gray-500 animate-pulse">Loading system logs...</div>;

  return (
    <div className="flex flex-col h-[calc(100vh-130px)]">
      
      {/* HEADER & EXPORT BUTTON */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">System Logs</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Complete audit trail of all tenant activity.</p>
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
              placeholder="Search user or action..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white outline-none focus:border-blue-500"
            />
          </div>

          {/* Role Filter */}
          <div className="relative flex items-center">
            <User className="absolute left-3 text-gray-400 pointer-events-none" size={16} />
            <select 
              value={roleFilter} 
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm bg-gray-50 border-gray-300 text-gray-900 dark:bg-gray-900 dark:border-gray-600 dark:text-white outline-none focus:border-blue-500 appearance-none"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="dispatcher">Dispatcher</option>
              <option value="technician">Technician</option>
            </select>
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
              {uniqueActions.map(action => (
                <option key={action} value={action}>
                  {action.replace(/_/g, ' ').toUpperCase()}
                </option>
              ))}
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
            <h2 className="font-bold text-gray-900 dark:text-white">Audit Trail</h2>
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
                <th className="px-6 py-3 font-semibold">User</th>
                <th className="px-6 py-3 font-semibold">Role</th>
                <th className="px-6 py-3 font-semibold">Action</th>
                <th className="px-6 py-3 font-semibold">Entity</th>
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
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900 dark:text-white">{log.user_name}</div>
                      <div className="text-xs text-gray-500">{log.user_email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                        log.user_role === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                        : log.user_role === 'dispatcher' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                        : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      }`}>
                        {log.user_role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">
                      {log.action.replace(/_/g, ' ')}
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500">
                      <span className="font-semibold capitalize">{log.entity_type}</span> {log.entity_id ? `#${log.entity_id.slice(0, 8)}` : ''}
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
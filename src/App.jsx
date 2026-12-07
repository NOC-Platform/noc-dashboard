import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './Login';
import Dashboard from './Dashboard';
import AdminSettings from './AdminSettings';
import EngineerDashboard from './EngineerDashboard';
import ActiveJobs from './ActiveJobs';
import Analytics from './Analytics';
import SLAPage from './SLAPage';
import Customers from './Customers';
import SystemLogs from './SystemLogs';
import Settings from './Settings';
import ClosedJobs from './ClosedJobs';
import EngineerHistory from './EngineerHistory';
import EngineerJobs from './EngineerJobs';
import EngineerJobDetail from './EngineerJobDetail';
import EngineerPerformance from './EngineerPerformance';
import EngineerProfile from './EngineerProfile';
import DispatcherDashboard from './pages/dispatcher/DispatcherDashboard';
import DispatcherJobs from './pages/dispatcher/DispatcherJobs';
import DispatcherEngineers from './pages/dispatcher/DispatcherEngineers';
import DispatcherProfile from './pages/dispatcher/DispatcherProfile';
import DispatcherSLA from './pages/dispatcher/DispatcherSLA';
import PendingJobs from './pages/admin/PendingJobs';
import EngineerPerformanceAdmin from './pages/admin/EngineerPerformance';
import DispatcherActivity from './pages/admin/DispatcherActivity';
import SystemLogsAudit from './pages/admin/SystemLogs';
import AdminLayout from './AdminLayout';
import DispatcherLayout from './layouts/DispatcherLayout';
import EngineerLayout from './layouts/EngineerLayout';
import DispatcherManagement from './pages/admin/DispatcherManagement';

function App() {
  const isAuthenticated = !!localStorage.getItem('token');
  const auth = (el) => isAuthenticated ? el : <Navigate to="/" />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        {/* ═══════════ ADMIN ROUTES ═══════════ */}
        <Route path="/dashboard" element={auth(<AdminLayout><Dashboard /></AdminLayout>)} />
        <Route path="/jobs" element={auth(<AdminLayout><ActiveJobs /></AdminLayout>)} />
        <Route path="/pending-jobs" element={auth(<AdminLayout><PendingJobs /></AdminLayout>)} />
        <Route path="/admin" element={auth(<AdminLayout><AdminSettings /></AdminLayout>)} />
        <Route path="/closed-jobs" element={auth(<AdminLayout><ClosedJobs /></AdminLayout>)} />
        <Route path="/analytics" element={auth(<AdminLayout><Analytics /></AdminLayout>)} />
        <Route path="/performance" element={auth(<AdminLayout><EngineerPerformanceAdmin /></AdminLayout>)} />
        <Route path="/sla" element={auth(<AdminLayout><SLAPage /></AdminLayout>)} />
        <Route path="/customers" element={auth(<AdminLayout><Customers /></AdminLayout>)} />
        <Route path="/dispatcher-activity" element={auth(<AdminLayout><DispatcherActivity /></AdminLayout>)} />
        <Route path="/logs" element={auth(<AdminLayout><SystemLogsAudit /></AdminLayout>)} />
        <Route path="/settings" element={auth(<AdminLayout><Settings /></AdminLayout>)} />
        <Route path="/profile" element={auth(<AdminLayout><Settings /></AdminLayout>)} />

        {/* ═══════════ DISPATCHER ROUTES ═══════════ */}
        <Route path="/dispatcher" element={auth(<DispatcherLayout><DispatcherDashboard /></DispatcherLayout>)} />
        <Route path="/dispatcher/jobs" element={auth(<DispatcherLayout><DispatcherJobs /></DispatcherLayout>)} />
        <Route path="/dispatcher/pending-jobs" element={auth(<DispatcherLayout><PendingJobs /></DispatcherLayout>)} />
        <Route path="/dispatcher/engineers" element={auth(<DispatcherLayout><DispatcherEngineers /></DispatcherLayout>)} />
        <Route path="/dispatcher/profile" element={auth(<DispatcherLayout><DispatcherProfile /></DispatcherLayout>)} />
        <Route path="/dispatcher/closed-jobs" element={auth(<DispatcherLayout><ClosedJobs /></DispatcherLayout>)} />
        <Route path="/dispatcher/analytics" element={auth(<DispatcherLayout><Analytics /></DispatcherLayout>)} />
        <Route path="/dispatcher/performance" element={auth(<DispatcherLayout><EngineerPerformanceAdmin /></DispatcherLayout>)} />
        <Route path="/dispatcher/sla-breaches" element={auth(<DispatcherLayout><DispatcherSLA /></DispatcherLayout>)} />
        <Route path="/dispatcher/customers" element={auth(<DispatcherLayout><Customers /></DispatcherLayout>)} />
        <Route path="/dispatcher/logs" element={auth(<DispatcherLayout><SystemLogs /></DispatcherLayout>)} />
        <Route path="/dispatchers" element={auth(<AdminLayout><DispatcherManagement /></AdminLayout>)} />

        {/* ═══════════ ENGINEER ROUTES ═══════════ */}
        <Route path="/engineer" element={auth(<EngineerLayout><EngineerDashboard /></EngineerLayout>)} />
        <Route path="/engineer/jobs" element={auth(<EngineerLayout><EngineerJobs /></EngineerLayout>)} />
        <Route path="/engineer/jobs/:id" element={auth(<EngineerLayout><EngineerJobDetail /></EngineerLayout>)} />
        <Route path="/engineer/history" element={auth(<EngineerLayout><EngineerHistory /></EngineerLayout>)} />
        <Route path="/engineer/performance" element={auth(<EngineerLayout><EngineerPerformance /></EngineerLayout>)} />
        <Route path="/engineer/profile" element={auth(<EngineerLayout><EngineerProfile /></EngineerLayout>)} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
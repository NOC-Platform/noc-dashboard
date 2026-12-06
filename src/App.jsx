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

function App() {
  const isAuthenticated = !!localStorage.getItem('token');

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={isAuthenticated ? <Dashboard /> : <Navigate to="/" />} />
        <Route path="/jobs" element={isAuthenticated ? <ActiveJobs /> : <Navigate to="/" />} />
        <Route path="/admin" element={isAuthenticated ? <AdminSettings /> : <Navigate to="/" />} />
        <Route path="/closed-jobs" element={isAuthenticated ? <ClosedJobs /> : <Navigate to="/" />} />
        <Route path="/analytics" element={isAuthenticated ? <Analytics /> : <Navigate to="/" />} />
        <Route path="/sla" element={isAuthenticated ? <SLAPage /> : <Navigate to="/" />} />
        <Route path="/customers" element={isAuthenticated ? <Customers /> : <Navigate to="/" />} />
        <Route path="/logs" element={isAuthenticated ? <SystemLogs /> : <Navigate to="/" />} />
        <Route path="/settings" element={isAuthenticated ? <Settings /> : <Navigate to="/" />} />
        <Route path="/profile" element={isAuthenticated ? <Settings /> : <Navigate to="/" />} />
        <Route path="/engineer" element={isAuthenticated ? <EngineerDashboard /> : <Navigate to="/" />} />
        <Route path="/engineer/history" element={isAuthenticated ? <EngineerHistory /> : <Navigate to="/" />} />
        <Route path="/engineer/jobs" element={isAuthenticated ? <EngineerJobs /> : <Navigate to="/" />} />
        <Route path="/engineer/jobs/:id" element={isAuthenticated ? <EngineerJobDetail /> : <Navigate to="/" />} />
        <Route path="/engineer/performance" element={isAuthenticated ? <EngineerPerformance /> : <Navigate to="/" />} />
        <Route path="/engineer/profile" element={isAuthenticated ? <EngineerProfile /> : <Navigate to="/" />} />
        <Route path="/dispatcher" element={isAuthenticated ? <DispatcherDashboard /> : <Navigate to="/" />} />
        <Route path="/dispatcher/jobs" element={isAuthenticated ? <DispatcherJobs /> : <Navigate to="/" />} />
        <Route path="/dispatcher/engineers" element={isAuthenticated ? <DispatcherEngineers /> : <Navigate to="/" />} />
        <Route path="/dispatcher/profile" element={isAuthenticated ? <DispatcherProfile /> : <Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
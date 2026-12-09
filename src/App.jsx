import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Login from './Login';
import Dashboard from './Dashboard';
import AdminSettings from './AdminSettings';
import EngineerDashboard from './EngineerDashboard';
import ActiveJobs from './ActiveJobs';
import Analytics from './Analytics';
import SLAPage from './SLAPage';
import Customers from './Customers';
import SystemLogs from './SystemLogs';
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
import TenantSupport from './pages/TenantSupport';

// ─── NEW TENANT SETTINGS PAGES IMPORTS ───
import ProfileSettings from './pages/settings/ProfileSettings';
import SubscriptionSettings from './pages/settings/SubscriptionSettings';
import SecuritySettings from './pages/settings/SecuritySettings';

// ─── SUPER ADMIN IMPORTS ───
import SuperAdminLogin from './SuperAdminLogin';
import SuperAdminLayout from './SuperAdminLayout';
import SuperAdminDashboard from './SuperAdminDashboard';
import { SuperAdminThemeProvider } from './SuperAdminThemeContext';

// ─── SUPER ADMIN ENTERPRISE PAGES ───
import TenantDirectory from './pages/super-admin/TenantDirectory';
import GlobalBilling from './pages/super-admin/GlobalBilling';
import GlobalUtilization from './pages/super-admin/GlobalUtilization';
import GlobalLogs from './pages/super-admin/GlobalLogs';
import SupportTickets from './pages/super-admin/SupportTickets';
import ApiKeys from './pages/super-admin/ApiKeys';

// ─── NEW SUPER ADMIN SETTINGS PAGES ───
import PlatformSettingsProfile from './pages/super-admin/PlatformSettingsProfile';
import PlatformSettingsConfig from './pages/super-admin/PlatformSettingsConfig';
import PlatformSettingsDefaults from './pages/super-admin/PlatformSettingsDefaults';

// Protected Route Component for Tenants
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const location = useLocation();

  if (!token) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }
  return children;
};

// Protected Route Component for Super Admin
const SuperAdminProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('super_admin_token');
  const location = useLocation();

  if (!token) {
    return <Navigate to="/super-admin/login" state={{ from: location }} replace />;
  }
  return children;
};

function App() {
  return (
    <SuperAdminThemeProvider>
      <BrowserRouter>
        <Routes>
          {/* ═══════════ SUPER ADMIN ROUTES ═══════════ */}
          <Route path="/super-admin/login" element={<SuperAdminLogin />} />
          
          <Route 
            path="/super-admin/dashboard" 
            element={
              <SuperAdminProtectedRoute>
                <SuperAdminLayout>
                  <SuperAdminDashboard />
                </SuperAdminLayout>
              </SuperAdminProtectedRoute>
            } 
          />
          
          {/* Tenant Dropdown Routes */}
          <Route path="/super-admin/tenants" element={<SuperAdminProtectedRoute><SuperAdminLayout><TenantDirectory /></SuperAdminLayout></SuperAdminProtectedRoute>} />
          <Route path="/super-admin/billing" element={<SuperAdminProtectedRoute><SuperAdminLayout><GlobalBilling /></SuperAdminLayout></SuperAdminProtectedRoute>} />
          <Route path="/super-admin/utilization" element={<SuperAdminProtectedRoute><SuperAdminLayout><GlobalUtilization /></SuperAdminLayout></SuperAdminProtectedRoute>} />

          {/* Other Super Admin Routes */}
          <Route path="/super-admin/logs" element={<SuperAdminProtectedRoute><SuperAdminLayout><GlobalLogs /></SuperAdminLayout></SuperAdminProtectedRoute>} />
          <Route path="/super-admin/support" element={<SuperAdminProtectedRoute><SuperAdminLayout><SupportTickets /></SuperAdminLayout></SuperAdminProtectedRoute>} />
          <Route path="/super-admin/keys" element={<SuperAdminProtectedRoute><SuperAdminLayout><ApiKeys /></SuperAdminLayout></SuperAdminProtectedRoute>} />

          {/* NEW SUPER ADMIN SETTINGS ROUTES */}
          <Route path="/super-admin/settings/profile" element={<SuperAdminProtectedRoute><SuperAdminLayout><PlatformSettingsProfile /></SuperAdminLayout></SuperAdminProtectedRoute>} />
          <Route path="/super-admin/settings/config" element={<SuperAdminProtectedRoute><SuperAdminLayout><PlatformSettingsConfig /></SuperAdminLayout></SuperAdminProtectedRoute>} />
          <Route path="/super-admin/settings/defaults" element={<SuperAdminProtectedRoute><SuperAdminLayout><PlatformSettingsDefaults /></SuperAdminLayout></SuperAdminProtectedRoute>} />
          
          {/* Redirect old routes to new profile settings */}
          <Route path="/super-admin/settings" element={<Navigate to="/super-admin/settings/profile" replace />} />
          <Route path="/super-admin/profile" element={<Navigate to="/super-admin/settings/profile" replace />} />

          {/* ═══════════ TENANT LOGIN ═══════════ */}
          <Route path="/" element={<Login />} />

          {/* ═══════════ ADMIN ROUTES ═══════════ */}
          <Route path="/dashboard" element={<ProtectedRoute><AdminLayout><Dashboard /></AdminLayout></ProtectedRoute>} />
          <Route path="/jobs" element={<ProtectedRoute><AdminLayout><ActiveJobs /></AdminLayout></ProtectedRoute>} />
          <Route path="/pending-jobs" element={<ProtectedRoute><AdminLayout><PendingJobs /></AdminLayout></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><AdminLayout><AdminSettings /></AdminLayout></ProtectedRoute>} />
          <Route path="/closed-jobs" element={<ProtectedRoute><AdminLayout><ClosedJobs /></AdminLayout></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><AdminLayout><Analytics /></AdminLayout></ProtectedRoute>} />
          <Route path="/performance" element={<ProtectedRoute><AdminLayout><EngineerPerformanceAdmin /></AdminLayout></ProtectedRoute>} />
          <Route path="/sla" element={<ProtectedRoute><AdminLayout><SLAPage /></AdminLayout></ProtectedRoute>} />
          <Route path="/customers" element={<ProtectedRoute><AdminLayout><Customers /></AdminLayout></ProtectedRoute>} />
          <Route path="/dispatcher-activity" element={<ProtectedRoute><AdminLayout><DispatcherActivity /></AdminLayout></ProtectedRoute>} />
          <Route path="/logs" element={<ProtectedRoute><AdminLayout><SystemLogsAudit /></AdminLayout></ProtectedRoute>} />
          <Route path="/dispatchers" element={<ProtectedRoute><AdminLayout><DispatcherManagement /></AdminLayout></ProtectedRoute>} />
          
          {/* TENANT SUPPORT ROUTE */}
          <Route path="/support" element={<ProtectedRoute><AdminLayout><TenantSupport /></AdminLayout></ProtectedRoute>} />

          {/* ═══════════ SPLIT TENANT SETTINGS ROUTES ═══════════ */}
          <Route path="/settings/profile" element={<ProtectedRoute><AdminLayout><ProfileSettings /></AdminLayout></ProtectedRoute>} />
          <Route path="/settings/subscription" element={<ProtectedRoute><AdminLayout><SubscriptionSettings /></AdminLayout></ProtectedRoute>} />
          <Route path="/settings/security" element={<ProtectedRoute><AdminLayout><SecuritySettings /></AdminLayout></ProtectedRoute>} />
          
          {/* Redirect old tenant routes */}
          <Route path="/settings" element={<Navigate to="/settings/profile" replace />} />
          <Route path="/profile" element={<Navigate to="/settings/profile" replace />} />

          {/* ═══════════ DISPATCHER ROUTES ═══════════ */}
          <Route path="/dispatcher" element={<ProtectedRoute><DispatcherLayout><DispatcherDashboard /></DispatcherLayout></ProtectedRoute>} />
          <Route path="/dispatcher/jobs" element={<ProtectedRoute><DispatcherLayout><DispatcherJobs /></DispatcherLayout></ProtectedRoute>} />
          <Route path="/dispatcher/pending-jobs" element={<ProtectedRoute><DispatcherLayout><PendingJobs /></DispatcherLayout></ProtectedRoute>} />
          <Route path="/dispatcher/engineers" element={<ProtectedRoute><DispatcherLayout><DispatcherEngineers /></DispatcherLayout></ProtectedRoute>} />
          <Route path="/dispatcher/profile" element={<ProtectedRoute><DispatcherLayout><DispatcherProfile /></DispatcherLayout></ProtectedRoute>} />
          <Route path="/dispatcher/closed-jobs" element={<ProtectedRoute><DispatcherLayout><ClosedJobs /></DispatcherLayout></ProtectedRoute>} />
          <Route path="/dispatcher/analytics" element={<ProtectedRoute><DispatcherLayout><Analytics /></DispatcherLayout></ProtectedRoute>} />
          <Route path="/dispatcher/performance" element={<ProtectedRoute><DispatcherLayout><EngineerPerformanceAdmin /></DispatcherLayout></ProtectedRoute>} />
          <Route path="/dispatcher/sla-breaches" element={<ProtectedRoute><DispatcherLayout><DispatcherSLA /></DispatcherLayout></ProtectedRoute>} />
          <Route path="/dispatcher/customers" element={<ProtectedRoute><DispatcherLayout><Customers /></DispatcherLayout></ProtectedRoute>} />
          <Route path="/dispatcher/logs" element={<ProtectedRoute><DispatcherLayout><SystemLogs /></DispatcherLayout></ProtectedRoute>} />

          {/* ═══════════ ENGINEER ROUTES ═══════════ */}
          <Route path="/engineer" element={<ProtectedRoute><EngineerLayout><EngineerDashboard /></EngineerLayout></ProtectedRoute>} />
          <Route path="/engineer/jobs" element={<ProtectedRoute><EngineerLayout><EngineerJobs /></EngineerLayout></ProtectedRoute>} />
          <Route path="/engineer/jobs/:id" element={<ProtectedRoute><EngineerLayout><EngineerJobDetail /></EngineerLayout></ProtectedRoute>} />
          <Route path="/engineer/history" element={<ProtectedRoute><EngineerLayout><EngineerHistory /></EngineerLayout></ProtectedRoute>} />
          <Route path="/engineer/performance" element={<ProtectedRoute><EngineerLayout><EngineerPerformance /></EngineerLayout></ProtectedRoute>} />
          <Route path="/engineer/profile" element={<ProtectedRoute><EngineerLayout><EngineerProfile /></EngineerLayout></ProtectedRoute>} />

          {/* Catch all - redirect to login if route doesn't exist */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SuperAdminThemeProvider>
  );
}

export default App;
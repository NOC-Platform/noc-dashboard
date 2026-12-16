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
import MaintenanceGuard from './MaintenanceGuard';
import CustomModulePlaceholder from './pages/CustomModulePlaceholder';
import { TerminologyProvider } from './TerminologyContext';
import GlobalEmail from './pages/super-admin/GlobalEmail';
import TenantEmail from './pages/super-admin/TenantEmail';
import TeamManagement from './pages/admin/TeamManagement';
import PlanGuard from './PlanGuard';
import SetNewPassword from './SetNewPassword';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import EngineerKPI from './pages/admin/EngineerKPI';
import TeamKPI from './pages/admin/TeamKPI';

import IndustryProfiles from './pages/super-admin/IndustryProfiles';
import CustomIndustryProfiles from './pages/super-admin/CustomIndustryProfiles';

import ProfileSettings from './pages/settings/ProfileSettings';
import SubscriptionSettings from './pages/settings/SubscriptionSettings';
import SecuritySettings from './pages/settings/SecuritySettings';
import StaffSettings from './StaffSettings';

import SuperAdminLogin from './SuperAdminLogin';
import SuperAdminLayout from './SuperAdminLayout';
import SuperAdminDashboard from './SuperAdminDashboard';
import { SuperAdminThemeProvider } from './SuperAdminThemeContext';

import TenantDirectory from './pages/super-admin/TenantDirectory';
import GlobalBilling from './pages/super-admin/GlobalBilling';
import GlobalUtilization from './pages/super-admin/GlobalUtilization';
import GlobalLogs from './pages/super-admin/GlobalLogs';
import SupportTickets from './pages/super-admin/SupportTickets';
import ApiKeys from './pages/super-admin/ApiKeys';

import PlatformSettingsProfile from './pages/super-admin/PlatformSettingsProfile';
import PlatformSettingsConfig from './pages/super-admin/PlatformSettingsConfig';
import PlatformSettingsDefaults from './pages/super-admin/PlatformSettingsDefaults';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const location = useLocation();
  if (!token) return <Navigate to="/" state={{ from: location }} replace />;
  return children;
};

const SuperAdminProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('super_admin_token');
  const location = useLocation();
  if (!token) return <Navigate to="/super-admin/login" state={{ from: location }} replace />;
  return children;
};

function App() {
  return (
    <SuperAdminThemeProvider>
      <TerminologyProvider>
        <BrowserRouter>
          <Routes>
            {/* SUPER ADMIN ROUTES */}
            <Route path="/super-admin/login" element={<SuperAdminLogin />} />
            <Route path="/super-admin/dashboard" element={<SuperAdminProtectedRoute><SuperAdminLayout><SuperAdminDashboard /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/tenants" element={<SuperAdminProtectedRoute><SuperAdminLayout><TenantDirectory /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/billing" element={<SuperAdminProtectedRoute><SuperAdminLayout><GlobalBilling /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/utilization" element={<SuperAdminProtectedRoute><SuperAdminLayout><GlobalUtilization /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/logs" element={<SuperAdminProtectedRoute><SuperAdminLayout><GlobalLogs /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/support" element={<SuperAdminProtectedRoute><SuperAdminLayout><SupportTickets /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/keys" element={<SuperAdminProtectedRoute><SuperAdminLayout><ApiKeys /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/industries" element={<SuperAdminProtectedRoute><SuperAdminLayout><IndustryProfiles /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/custom-industries" element={<SuperAdminProtectedRoute><SuperAdminLayout><CustomIndustryProfiles /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/settings/profile" element={<SuperAdminProtectedRoute><SuperAdminLayout><PlatformSettingsProfile /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/settings/config" element={<SuperAdminProtectedRoute><SuperAdminLayout><PlatformSettingsConfig /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/settings/defaults" element={<SuperAdminProtectedRoute><SuperAdminLayout><PlatformSettingsDefaults /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/settings" element={<Navigate to="/super-admin/settings/profile" replace />} />
            <Route path="/super-admin/profile" element={<Navigate to="/super-admin/settings/profile" replace />} />

            {/* LOGIN */}
            <Route path="/" element={<Login />} />

            {/* ADMIN ROUTES (with PlanGuard) */}
            <Route path="/dashboard" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><Dashboard /></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/jobs" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><ActiveJobs /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/pending-jobs" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><PendingJobs /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><AdminSettings /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/closed-jobs" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><ClosedJobs /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><Analytics /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/performance" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><EngineerPerformanceAdmin /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/sla" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><SLAPage /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/customers" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><Customers /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher-activity" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><DispatcherActivity /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/logs" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><SystemLogsAudit /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatchers" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><DispatcherManagement /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/support" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><TenantSupport /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/teams" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><TeamManagement /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/settings/profile" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><ProfileSettings /></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/settings/subscription" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><SubscriptionSettings /></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/settings/security" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><SecuritySettings /></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/settings" element={<Navigate to="/settings/profile" replace />} />
            <Route path="/profile" element={<Navigate to="/settings/profile" replace />} />

            {/* DISPATCHER ROUTES */}
            <Route path="/dispatcher" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><DispatcherDashboard /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/jobs" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><DispatcherJobs /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/pending-jobs" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><PendingJobs /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/engineers" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><DispatcherEngineers /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/closed-jobs" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><ClosedJobs /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/analytics" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><Analytics /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/performance" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><EngineerPerformanceAdmin /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/sla-breaches" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><DispatcherSLA /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/customers" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><Customers /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/logs" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><SystemLogs /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/profile" element={<ProtectedRoute><MaintenanceGuard><DispatcherLayout><DispatcherProfile /></DispatcherLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/dispatcher/settings/profile" element={<ProtectedRoute><DispatcherLayout><StaffSettings /></DispatcherLayout></ProtectedRoute>} />
            <Route path="/dispatcher/settings/security" element={<ProtectedRoute><DispatcherLayout><StaffSettings /></DispatcherLayout></ProtectedRoute>} />

            {/* ENGINEER ROUTES */}
            <Route path="/engineer" element={<ProtectedRoute><MaintenanceGuard><EngineerLayout><EngineerDashboard /></EngineerLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/engineer/jobs" element={<ProtectedRoute><MaintenanceGuard><EngineerLayout><EngineerJobs /></EngineerLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/engineer/jobs/:id" element={<ProtectedRoute><MaintenanceGuard><EngineerLayout><EngineerJobDetail /></EngineerLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/engineer/history" element={<ProtectedRoute><MaintenanceGuard><EngineerLayout><EngineerHistory /></EngineerLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/engineer/performance" element={<ProtectedRoute><MaintenanceGuard><EngineerLayout><EngineerPerformance /></EngineerLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/engineer/profile" element={<ProtectedRoute><MaintenanceGuard><EngineerLayout><EngineerProfile /></EngineerLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/engineer/settings/profile" element={<ProtectedRoute><EngineerLayout><StaffSettings /></EngineerLayout></ProtectedRoute>} />
            <Route path="/engineer/settings/security" element={<ProtectedRoute><EngineerLayout><StaffSettings /></EngineerLayout></ProtectedRoute>} />

            {/* EMAIL */}
            <Route path="/super-admin/email/global" element={<SuperAdminProtectedRoute><SuperAdminLayout><GlobalEmail /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/email/tenants" element={<SuperAdminProtectedRoute><SuperAdminLayout><TenantEmail /></SuperAdminLayout></SuperAdminProtectedRoute>} />

            <Route path="/set-new-password" element={<ProtectedRoute><SetNewPassword /></ProtectedRoute>} />

            <Route path="/performance/general" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><EngineerPerformanceAdmin /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/performance/engineers" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><EngineerKPI /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="/performance/teams" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><PlanGuard><TeamKPI /></PlanGuard></AdminLayout></MaintenanceGuard></ProtectedRoute>} />

            {/* Keep the old /performance route as an alias for the general page */}
            <Route path="/performance" element={<Navigate to="/performance/general" replace />} />

            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route path="/custom/:moduleKey" element={<ProtectedRoute><MaintenanceGuard><AdminLayout><CustomModulePlaceholder /></AdminLayout></MaintenanceGuard></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </TerminologyProvider>
    </SuperAdminThemeProvider>
  );
}

export default App;
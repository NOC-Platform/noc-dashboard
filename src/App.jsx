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
import RoleRoute from './RoleRoute';
import ModuleGuard from './ModuleGuard';
import LiveMapPage from './pages/admin/LiveMapPage';
import DispatcherLiveMapPage from './pages/dispatcher/LiveMapPage';
import SdfaAccess from './pages/engineer/SdfaAccess';
import DataCapture from './pages/engineer/DataCapture';
import ProjectGreen from './pages/engineer/ProjectGreen';
import EngineerTodayReport from './pages/engineer/EngineerTodayReport';

import UpdatedJobs from './pages/admin/UpdatedJobs';
import DispatcherUpdatedJobs from './pages/dispatcher/UpdatedJobs';

import IndustryProfiles from './pages/super-admin/IndustryProfiles';
import CustomIndustryProfiles from './pages/super-admin/CustomIndustryProfiles';

import ProfileSettings from './pages/settings/ProfileSettings';
import SubscriptionSettings from './pages/settings/SubscriptionSettings';
import SecuritySettings from './pages/settings/SecuritySettings';
import StaffSettings from './StaffSettings';

import ProjectGreenLeads from './pages/admin/ProjectGreenLeads';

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

            {/* ADMIN ROUTES */}
            <Route path="/dashboard" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><ModuleGuard><Dashboard /></ModuleGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/jobs" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><ActiveJobs /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/pending-jobs" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><PendingJobs /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/admin" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><AdminSettings /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/closed-jobs" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><ClosedJobs /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/analytics" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><Analytics /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/performance" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><EngineerPerformanceAdmin /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/sla" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><SLAPage /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/customers" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><Customers /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher-activity" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><DispatcherActivity /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/logs" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><SystemLogsAudit /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatchers" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><DispatcherManagement /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/support" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><TenantSupport /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/teams" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><TeamManagement /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/settings/profile" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><ModuleGuard><ProfileSettings /></ModuleGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/settings/subscription" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><ModuleGuard><SubscriptionSettings /></ModuleGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/settings/security" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><ModuleGuard><SecuritySettings /></ModuleGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/settings" element={<Navigate to="/settings/profile" replace />} />
            <Route path="/profile" element={<Navigate to="/settings/profile" replace />} />
            <Route path="/map" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><LiveMapPage /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/updated-jobs" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><UpdatedJobs /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />

            <Route path="/admin/green-leads" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><ModuleGuard><ProjectGreenLeads /></ModuleGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />

            {/* DISPATCHER ROUTES */}
            <Route path="/dispatcher" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><DispatcherDashboard /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/jobs" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><DispatcherJobs /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/pending-jobs" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><PendingJobs /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/engineers" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><DispatcherEngineers /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/closed-jobs" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><ClosedJobs /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/analytics" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><Analytics /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/performance" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><EngineerPerformanceAdmin /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/sla-breaches" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><DispatcherSLA /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/customers" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><Customers /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/logs" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><SystemLogs /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/profile" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><DispatcherProfile /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/settings/profile" element={<RoleRoute allow={['dispatcher']}><DispatcherLayout><ModuleGuard><StaffSettings /></ModuleGuard></DispatcherLayout></RoleRoute>} />
            <Route path="/dispatcher/settings/security" element={<RoleRoute allow={['dispatcher']}><DispatcherLayout><ModuleGuard><StaffSettings /></ModuleGuard></DispatcherLayout></RoleRoute>} />
            <Route path="/dispatcher/map" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><PlanGuard><ModuleGuard><DispatcherLiveMapPage /></ModuleGuard></PlanGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/dispatcher/updated-jobs" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><DispatcherUpdatedJobs /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />

            <Route path="/dispatcher/green-leads" element={<RoleRoute allow={['dispatcher']}><MaintenanceGuard><DispatcherLayout><ModuleGuard><ProjectGreenLeads /></ModuleGuard></DispatcherLayout></MaintenanceGuard></RoleRoute>} />

            {/* ENGINEER ROUTES */}
            <Route path="/engineer" element={<RoleRoute allow={['engineer']}><MaintenanceGuard><EngineerLayout><ModuleGuard><EngineerDashboard /></ModuleGuard></EngineerLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/engineer/jobs" element={<RoleRoute allow={['engineer']}><MaintenanceGuard><EngineerLayout><ModuleGuard><EngineerJobs /></ModuleGuard></EngineerLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/engineer/jobs/:id" element={<RoleRoute allow={['engineer']}><MaintenanceGuard><EngineerLayout><ModuleGuard><EngineerJobDetail /></ModuleGuard></EngineerLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/engineer/history" element={<RoleRoute allow={['engineer']}><MaintenanceGuard><EngineerLayout><ModuleGuard><EngineerHistory /></ModuleGuard></EngineerLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/engineer/performance" element={<RoleRoute allow={['engineer']}><MaintenanceGuard><EngineerLayout><ModuleGuard><EngineerPerformance /></ModuleGuard></EngineerLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/engineer/profile" element={<RoleRoute allow={['engineer']}><MaintenanceGuard><EngineerLayout><ModuleGuard><EngineerProfile /></ModuleGuard></EngineerLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/engineer/settings/profile" element={<RoleRoute allow={['engineer']}><EngineerLayout><ModuleGuard><StaffSettings /></ModuleGuard></EngineerLayout></RoleRoute>} />
            <Route path="/engineer/settings/security" element={<RoleRoute allow={['engineer']}><EngineerLayout><ModuleGuard><StaffSettings /></ModuleGuard></EngineerLayout></RoleRoute>} />

            {/* EMAIL */}
            <Route path="/super-admin/email/global" element={<SuperAdminProtectedRoute><SuperAdminLayout><GlobalEmail /></SuperAdminLayout></SuperAdminProtectedRoute>} />
            <Route path="/super-admin/email/tenants" element={<SuperAdminProtectedRoute><SuperAdminLayout><TenantEmail /></SuperAdminLayout></SuperAdminProtectedRoute>} />

            <Route path="/set-new-password" element={<ProtectedRoute><SetNewPassword /></ProtectedRoute>} />

            <Route path="/performance/general" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><EngineerPerformanceAdmin /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/performance/engineers" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><EngineerKPI /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/performance/teams" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><PlanGuard><ModuleGuard><TeamKPI /></ModuleGuard></PlanGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />

            <Route path="/engineer/sdfa" element={<RoleRoute allow={['engineer']}><MaintenanceGuard><EngineerLayout><ModuleGuard><SdfaAccess /></ModuleGuard></EngineerLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/engineer/data-capture" element={<RoleRoute allow={['engineer']}><MaintenanceGuard><EngineerLayout><ModuleGuard><DataCapture /></ModuleGuard></EngineerLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="/engineer/green" element={<RoleRoute allow={['engineer']}><MaintenanceGuard><EngineerLayout><ModuleGuard><ProjectGreen /></ModuleGuard></EngineerLayout></MaintenanceGuard></RoleRoute>} />

            {/* Keep the old /performance route as an alias for the general page */}
            <Route path="/performance" element={<Navigate to="/performance/general" replace />} />

            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route path="/engineer/today-report" element={<RoleRoute allow={['engineer']}><MaintenanceGuard><EngineerLayout><ModuleGuard><EngineerTodayReport /></ModuleGuard></EngineerLayout></MaintenanceGuard></RoleRoute>} />

            <Route path="/custom/:moduleKey" element={<RoleRoute allow={['admin']}><MaintenanceGuard><AdminLayout><ModuleGuard><CustomModulePlaceholder /></ModuleGuard></AdminLayout></MaintenanceGuard></RoleRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </TerminologyProvider>
    </SuperAdminThemeProvider>
  );
}

export default App;
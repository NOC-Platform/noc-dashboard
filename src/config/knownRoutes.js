export const KNOWN_ROUTES = [
  { path: '/dashboard', label: 'Dashboard', module: 'dashboard' },
  { path: '/jobs', label: 'Active Jobs', module: 'jobs' },
  { path: '/updated-jobs', label: 'Updated Jobs', module: 'jobs' },
  { path: '/pending-jobs', label: 'Pending Jobs', module: 'job-archive' },
  { path: '/closed-jobs', label: 'Closed Jobs', module: 'job-archive' },
  { path: '/admin', label: 'Engineers', module: 'engineers' },
  { path: '/teams', label: 'Teams', module: 'engineers' },
  { path: '/dispatchers', label: 'Dispatchers', module: 'dispatchers' },
  { path: '/dispatcher-activity', label: 'Dispatcher Activity', module: 'dispatchers' },
  { path: '/analytics', label: 'Analytics', module: 'analytics' },
  { path: '/performance', label: 'Performance', module: 'performance' },
  { path: '/performance/general', label: 'General', module: 'performance' },
  { path: '/performance/engineers', label: 'Engineers KPI', module: 'performance' },
  { path: '/performance/teams', label: 'Team KPI', module: 'performance' },
  { path: '/sla', label: 'SLA Reports', module: 'sla' },
  { path: '/customers', label: 'Customers', module: 'customers' },
  { path: '/map', label: 'Live Map', module: 'map' },
  { path: '/logs', label: 'System Logs', module: 'logs' },
  { path: '/support', label: 'Support', module: 'support' },
  { path: '/settings/profile', label: 'Profile & Branding', module: 'settings' },
  { path: '/settings/subscription', label: 'Subscription', module: 'settings' },
  { path: '/settings/security', label: 'Security & MFA', module: 'settings' },

  // Dispatcher mirrors
  { path: '/dispatcher', label: 'Dashboard', module: 'dashboard' },
  { path: '/dispatcher/jobs', label: 'Active Jobs', module: 'jobs' },
  { path: '/dispatcher/updated-jobs', label: 'Updated Jobs', module: 'jobs' },
  { path: '/dispatcher/pending-jobs', label: 'Pending Jobs', module: 'job-archive' },
  { path: '/dispatcher/closed-jobs', label: 'Closed Jobs', module: 'job-archive' },
  { path: '/dispatcher/engineers', label: 'Engineers', module: 'engineers' },
  { path: '/dispatcher/analytics', label: 'Analytics', module: 'analytics' },
  { path: '/dispatcher/performance', label: 'Performance', module: 'performance' },
  { path: '/dispatcher/sla-breaches', label: 'SLA Breaches', module: 'sla' },
  { path: '/dispatcher/customers', label: 'Customers', module: 'customers' },
  { path: '/dispatcher/map', label: 'Live Map', module: 'map' },
  { path: '/dispatcher/logs', label: 'System Logs', module: 'logs' },
  { path: '/dispatcher/profile', label: 'Profile', module: 'settings' },
  { path: '/dispatcher/settings/profile', label: 'Profile', module: 'settings' },
  { path: '/dispatcher/settings/security', label: 'Security & MFA', module: 'settings' },

  // Engineer mirrors
  { path: '/engineer', label: 'Dashboard', module: 'dashboard' },
  { path: '/engineer/jobs', label: 'My Jobs', module: 'jobs' },
  { path: '/engineer/history', label: 'History', module: 'job-archive' },
  { path: '/engineer/performance', label: 'Performance', module: 'performance' },
  { path: '/engineer/profile', label: 'Profile', module: 'settings' },
  { path: '/engineer/settings/profile', label: 'Profile', module: 'settings' },
  { path: '/engineer/settings/security', label: 'Security & MFA', module: 'settings' },

  // ─── NEW ENGINEER TOOLS (each optional via Super Admin) ───
  { path: '/engineer/sdfa', label: 'SDFA Access', module: 'sdfa' },
  { path: '/engineer/data-capture', label: 'Data Capture', module: 'data-capture' },
  { path: '/engineer/green', label: 'Project Green', module: 'green' },
];

export const GROUP_MODULES = {
  'job-archive': {
    key: 'job-archive',
    label: 'Job Archive',
    description: 'Pending holds and closed jobs.',
    children: ['/pending-jobs', '/closed-jobs'],
  },
};

export function getRoutesForModule(moduleKey) {
  return KNOWN_ROUTES.filter((r) => r.module === moduleKey);
}

export function isKnownPath(path) {
  return KNOWN_ROUTES.some((r) => r.path === path);
}

export function getRouteLabel(path) {
  const r = KNOWN_ROUTES.find((x) => x.path === path);
  return r ? r.label : path;
}
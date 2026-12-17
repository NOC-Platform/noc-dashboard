export const KNOWN_ROUTES = [
  { path: '/dashboard', label: 'Dashboard', module: 'dashboard' },
  { path: '/jobs', label: 'Active Jobs', module: 'jobs' },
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
  { path: '/logs', label: 'System Logs', module: 'logs' },
  { path: '/support', label: 'Support', module: 'support' },
  { path: '/settings/profile', label: 'Profile & Branding', module: 'settings' },
  { path: '/settings/subscription', label: 'Subscription', module: 'settings' },
  { path: '/settings/security', label: 'Security & MFA', module: 'settings' },
];

// Modules that group multiple routes under one parent menu item.
export const GROUP_MODULES = {
  'job-archive': {
    key: 'job-archive',
    label: 'Job Archive',
    description: 'Pending holds and closed jobs.',
    // The parent is enabled if any of its sub-routes are enabled.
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
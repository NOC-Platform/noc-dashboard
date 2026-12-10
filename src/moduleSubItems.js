// Fixed sub-menus per module (Option B).
// To add more, extend the array here — no DB changes needed.

export const MODULE_SUBITEMS = {
  jobs: [
    { name: 'Active Jobs', path: '/jobs' },
    { name: 'Pending Jobs', path: '/pending-jobs' },
  ],
  'closed-jobs': [],
  customers: [],
  engineers: [],
  analytics: [],
  performance: [],
  sla: [],
  logs: [],
  support: [],
};

// For dispatcher paths
export const DISPATCHER_SUBITEMS = {
  jobs: [
    { name: 'Active Jobs', path: '/dispatcher/jobs' },
    { name: 'Pending Jobs', path: '/dispatcher/pending-jobs' },
  ],
  'closed-jobs': [],
  customers: [],
  engineers: [],
  analytics: [],
  performance: [],
  sla: [],
  logs: [],
};

// For engineer paths
export const ENGINEER_SUBITEMS = {
  jobs: [],
  'closed-jobs': [],
  performance: [],
};
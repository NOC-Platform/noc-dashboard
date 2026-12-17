// ─────────────────────────────────────────────────────────────
// jobStatusReasons.js
// Status metadata + searchable reason lists for field engineers.
// `requiresProof: true` means the engineer MUST attach photos.
// ─────────────────────────────────────────────────────────────

export const JOB_STATUSES = [
  { value: 'acknowledged', label: 'Acknowledge',         icon: '', requiresProof: false },
  { value: 'en_route',     label: 'En Route',            icon: '', requiresProof: false },
  { value: 'on_site',      label: 'On Job',              icon: '', requiresProof: false },
  { value: 'resolved',     label: 'Resolved / Delivered', icon: '', requiresProof: true  },
  { value: 'pending',      label: 'Pend / Hold',         icon: '', requiresProof: false },
  { value: 'cancelled',    label: 'Cancel',              icon: '', requiresProof: false },
];

// ── RESOLUTION REASONS ────────────────────────────────────────
export const RESOLUTION_REASONS = [
  // No proof needed (remote / informational)
  { code: 'resolved_phone',            label: 'Resolved via phone guidance to customer',         requiresProof: false },
  { code: 'resolved_outage_cleared',   label: 'Network outage cleared — service restored',       requiresProof: false },
  { code: 'resolved_remote_config',    label: 'Configuration change applied remotely',           requiresProof: false },
  { code: 'resolved_no_fault',         label: 'No fault found — tested OK',                      requiresProof: false },
  { code: 'resolved_duplicate',        label: 'Duplicate ticket — closed',                       requiresProof: false },
  { code: 'resolved_customer_fixed',   label: 'Customer resolved on their own',                  requiresProof: false },
  { code: 'resolved_maintenance',      label: 'Resolved by scheduled maintenance',               requiresProof: false },
  { code: 'resolved_escalated_remote', label: 'Escalated to remote support — resolved',          requiresProof: false },
  { code: 'resolved_customer_cancel',  label: 'Customer requested closure — no action needed',   requiresProof: false },
  { code: 'resolved_test_only',        label: 'Service tested and confirmed working',            requiresProof: false },
  { code: 'resolved_billing',          label: 'Billing / account issue resolved',                requiresProof: false },
  { code: 'resolved_sim_swap_remote',  label: 'SIM swap / provisioning done remotely',           requiresProof: false },

  // Proof required (physical on-site work)
  { code: 'resolved_replaced_cable',   label: 'Replaced cable / wiring',                         requiresProof: true },
  { code: 'resolved_replaced_equip',   label: 'Replaced defective equipment',                    requiresProof: true },
  { code: 'resolved_replaced_router',  label: 'Replaced router / modem / ONT',                   requiresProof: true },
  { code: 'resolved_replaced_power',   label: 'Replaced power supply / adapter',                 requiresProof: true },
  { code: 'resolved_reconnected',      label: 'Reconnected loose connection',                    requiresProof: true },
  { code: 'resolved_cleaned',          label: 'Cleaned / reseated components',                   requiresProof: true },
  { code: 'resolved_realigned',        label: 'Realigned antenna / dish / fibre',                requiresProof: true },
  { code: 'resolved_reconfigured',     label: 'Reconfigured device on site',                     requiresProof: true },
  { code: 'resolved_installed_new',    label: 'New installation completed',                      requiresProof: true },
  { code: 'resolved_replaced_sim',     label: 'Replaced SIM card on site',                       requiresProof: true },
  { code: 'resolved_terminated',       label: 'Terminated / spliced fibre',                      requiresProof: true },
  { code: 'resolved_tower_fixed',      label: 'Tower / mast repair completed',                   requiresProof: true },
  // Courier / delivery
  { code: 'resolved_delivered_recipient', label: 'Parcel delivered to recipient',               requiresProof: true },
  { code: 'resolved_delivered_locker',    label: 'Parcel delivered to locker / safe place',     requiresProof: true },
  { code: 'resolved_delivered_neighbor',  label: 'Parcel left with neighbour',                  requiresProof: true },
  { code: 'resolved_delivered_reception', label: 'Parcel delivered to reception',               requiresProof: true },
  { code: 'resolved_delivered_signature', label: 'Delivered — signature obtained',              requiresProof: true },
  { code: 'resolved_pickup_completed',    label: 'Pickup completed',                            requiresProof: true },
  { code: 'resolved_returned_to_sender',  label: 'Returned to sender',                          requiresProof: true },
  { code: 'resolved_customs_cleared',     label: 'Customs cleared and released',                requiresProof: true },
];

// ── CANCEL REASONS ────────────────────────────────────────────
export const CANCEL_REASONS = [
  { code: 'cancel_customer_unavailable', label: 'Customer not available at site' },
  { code: 'cancel_customer_refused',     label: 'Customer refused service / declined repair' },
  { code: 'cancel_access_gate',          label: 'Site access denied — no gate code / access' },
  { code: 'cancel_access_security',      label: 'Site access denied — security clearance missing' },
  { code: 'cancel_unsafe',               label: 'Site unsafe — hazardous conditions' },
  { code: 'cancel_wrong_address',        label: 'Wrong address / location provided' },
  { code: 'cancel_already_resolved',     label: 'Job already resolved by another engineer' },
  { code: 'cancel_by_dispatcher',        label: 'Job cancelled by dispatcher' },
  { code: 'cancel_by_customer',          label: 'Job cancelled by customer before arrival' },
  { code: 'cancel_no_parts',             label: 'Required parts not available' },
  { code: 'cancel_no_tools',             label: 'Required tools not available' },
  { code: 'cancel_vehicle_breakdown',    label: 'Vehicle breakdown / transport issue' },
  { code: 'cancel_weather',              label: 'Weather conditions prevent work' },
  { code: 'cancel_end_of_shift',         label: 'Engineer unavailable — end of shift' },
  { code: 'cancel_duplicate',            label: 'Duplicate ticket' },
  { code: 'cancel_wrong_skill',          label: 'Job requires different skill / specialist' },
  { code: 'cancel_customer_rescheduled', label: 'Customer requested reschedule' },
  { code: 'cancel_equipment_missing',    label: 'Equipment missing from customer site' },
  { code: 'cancel_false_alarm',          label: 'False alarm — no issue found remotely' },
];

// ── PENDING / HOLD REASONS ────────────────────────────────────
export const PENDING_REASONS = [
  { code: 'pending_awaiting_parts',     label: 'Awaiting spare parts from warehouse' },
  { code: 'pending_awaiting_vendor',    label: 'Awaiting vendor / third-party response' },
  { code: 'pending_awaiting_customer',  label: 'Awaiting customer action / confirmation' },
  { code: 'pending_awaiting_access',    label: 'Awaiting site access / gate code' },
  { code: 'pending_awaiting_approval',  label: 'Awaiting supervisor approval' },
  { code: 'pending_awaiting_schedule',  label: 'Awaiting scheduled window with customer' },
  { code: 'pending_awaiting_payment',   label: 'Awaiting customer payment confirmation' },
  { code: 'pending_awaiting_permit',    label: 'Awaiting permit / regulatory clearance' },
  { code: 'pending_weather',            label: 'Held due to weather conditions' },
  { code: 'pending_power_outage',       label: 'Held — site power outage' },
  { code: 'pending_network_down',       label: 'Held — upstream network down' },
  { code: 'pending_escalated',          label: 'Escalated to higher tier — on hold' },
  { code: 'pending_second_visit',       label: 'Requires second visit — scheduled later' },
  { code: 'pending_equipment_order',    label: 'Equipment ordered — awaiting delivery' },
  { code: 'pending_customer_not_ready', label: 'Customer site not ready' },
  { code: 'pending_docs_missing',       label: 'Required documentation missing' },
  { code: 'pending_security_clearance', label: 'Awaiting security clearance' },
  { code: 'pending_team_required',      label: 'Requires team — awaiting crew availability' },
];

export const filterReasons = (list, query) => {
  const q = (query || '').trim().toLowerCase();
  if (!q) return list;
  return list.filter((r) => r.label.toLowerCase().includes(q) || r.code.includes(q));
};

export const resolutionRequiresProof = (code) => {
  const r = RESOLUTION_REASONS.find((x) => x.code === code);
  return r ? !!r.requiresProof : true;
};
// workday.js — Engineer shift helpers.

export const SHIFT_END_HOUR = 18; // 6:00 PM

const KEY_DATE = 'engineer_shift_date';

export function todayKey(d = new Date()) {
  return d.toISOString().split('T')[0];
}

export function isShiftStarted() {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(KEY_DATE) === todayKey();
}

export function startShift() {
  localStorage.setItem(KEY_DATE, todayKey());
}

export function endShift() {
  localStorage.removeItem(KEY_DATE);
}

export function isAfterCutoff(d = new Date()) {
  return d.getHours() >= SHIFT_END_HOUR;
}

export const SHIFT_EVENT_ENDED = 'engineer-shift-ended';
export const SHIFT_EVENT_STARTED = 'engineer-shift-started';

export function broadcastShiftStarted() {
  window.dispatchEvent(new CustomEvent(SHIFT_EVENT_STARTED));
}
export function broadcastShiftEnded() {
  window.dispatchEvent(new CustomEvent(SHIFT_EVENT_ENDED));
}
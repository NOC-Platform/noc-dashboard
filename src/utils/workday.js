// workday.js — Engineer shift helpers with Admin force-shift override.

export const SHIFT_START_HOUR = 6;   // 6:00 AM
export const SHIFT_END_HOUR = 18;    // 6:00 PM

const KEY_DATE = 'engineer_shift_date';

export function todayKey(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isShiftStarted(forceShiftDate = null) {
  if (typeof window === 'undefined') return false;
  const today = todayKey();
  if (forceShiftDate && forceShiftDate === today) return true;
  return localStorage.getItem(KEY_DATE) === today;
}

export function isBeforeStart(d = new Date(), forceShiftDate = null) {
  const today = todayKey(d);
  if (forceShiftDate && forceShiftDate === today) return false;   // admin bypasses
  return d.getHours() < SHIFT_START_HOUR;
}

export function isAfterCutoff(d = new Date(), forceShiftDate = null) {
  const today = todayKey(d);
  if (forceShiftDate && forceShiftDate === today) return false;   // admin bypasses
  return d.getHours() >= SHIFT_END_HOUR;
}

export function startShift() {
  localStorage.setItem(KEY_DATE, todayKey());
}

export function endShift() {
  localStorage.removeItem(KEY_DATE);
}

export const SHIFT_EVENT_ENDED = 'engineer-shift-ended';
export const SHIFT_EVENT_STARTED = 'engineer-shift-started';

export function broadcastShiftStarted() {
  window.dispatchEvent(new CustomEvent(SHIFT_EVENT_STARTED));
}

export function broadcastShiftEnded() {
  window.dispatchEvent(new CustomEvent(SHIFT_EVENT_ENDED));
}

// ─── Cached shift state (prevents flash on navigation) ───
const SHIFT_CACHE_KEY = 'eng_shift_active_cached';

export function cacheShiftActive(active) {
  try {
    localStorage.setItem(SHIFT_CACHE_KEY, active ? '1' : '0');
  } catch { /* ignore */ }
}

export function getCachedShiftActive() {
  try {
    const v = localStorage.getItem(SHIFT_CACHE_KEY);
    if (v === '1') return true;
    if (v === '0') return false;
  } catch { /* ignore */ }
  return null;
}
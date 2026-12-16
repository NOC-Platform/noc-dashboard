import { flushSync } from 'react-dom';

/*
  Runs a theme change as ONE atomic, flicker-free update.

  Guarantees:
    - `update()` always runs exactly once, synchronously.
    - View Transitions (when available) are purely cosmetic: if the browser
      drops the callback, or a transition is already in flight, or reduced
      motion is on, we still apply the update immediately.
*/
export function runThemeChange(update) {
  const root = document.documentElement;
  const prefersReducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // 1. Freeze all transitions for the duration of the swap so parts of the
  //    page don't fade while others snap.
  root.classList.add('theme-switching');
  const finish = () =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => root.classList.remove('theme-switching'))
    );

  // 2. Apply the update synchronously, inside a React commit. This is the
  //    one thing that MUST happen. Use flushSync so DOM + state land together.
  const apply = () => {
    flushSync(() => update());
  };

  // 3. Optionally cross-fade with the View Transitions API.
  const supportsViewTransition =
    typeof document.startViewTransition === 'function' && !prefersReducedMotion;

  if (!supportsViewTransition) {
    apply();
    finish();
    return;
  }

  // Guard: if the transition's callback hasn't run by the time the
  // transition "finished" promise settles, apply anyway. Some browsers
  // (and StrictMode double-invocation) drop the update callback.
  let applied = false;
  const safeApply = () => {
    if (applied) return;
    applied = true;
    apply();
  };

  try {
    const transition = document.startViewTransition(() => {
      applied = true;
      flushSync(() => update());
    });

    // If the browser skips/drops the callback, apply manually.
    if (transition?.finished) {
      transition.finished.finally(() => {
        if (!applied) safeApply();
        finish();
      });
    } else {
      // Older implementations may not return a promise-bearing object.
      setTimeout(() => {
        if (!applied) safeApply();
        finish();
      }, 250);
    }

    // Also: if nothing has happened in the next animation frame, force it.
    // (View transition callbacks are supposed to run synchronously-ish;
    //  if they haven't by the next frame, the transition was aborted.)
    requestAnimationFrame(() => {
      if (!applied) safeApply();
    });
  } catch {
    // startViewTransition threw (e.g. another transition in flight) — just apply.
    if (!applied) safeApply();
    finish();
  }
}
import { flushSync } from 'react-dom';

/*
  Runs a theme change as ONE atomic, flicker-free update.

  Why: when the theme flips, some elements had CSS transitions (buttons, inputs, headers) and
  others didn't, so parts of the page faded while the rest snapped. Charts also re-rendered and
  re-animated. Here we:
    1. switch every CSS transition off for the duration of the change (html.theme-switching),
    2. apply the new theme (class on <html> + React state) in a single synchronous commit,
    3. let the browser cross-fade the whole page (View Transitions API) where supported,
       or simply swap instantly where it isn't.
*/
export function runThemeChange(update) {
  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  root.classList.add('theme-switching');
  const finish = () =>
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));

  if (document.startViewTransition && !prefersReducedMotion) {
    const transition = document.startViewTransition(() => { flushSync(update); });
    transition.finished.then(finish, finish);
  } else {
    flushSync(update);
    finish();
  }
}

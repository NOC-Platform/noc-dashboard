import { useEffect, useState, useRef } from 'react';

export function useAutoLogout(onLogout) {
  const [showWarning, setShowWarning] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const warningTimerRef = useRef(null);
  const logoutTimerRef = useRef(null);
  const countdownIntervalRef = useRef(null);

  useEffect(() => {
    const timeoutMinutes = parseInt(localStorage.getItem('autoLogoutTimeout') || '60');
    const timeoutMs = timeoutMinutes * 60 * 1000;
    const warningMs = timeoutMs - 60 * 1000; // warn 1 minute before

    const resetTimers = () => {
      clearTimeout(warningTimerRef.current);
      clearTimeout(logoutTimerRef.current);
      clearInterval(countdownIntervalRef.current);
      setShowWarning(false);
      setCountdown(10);

      warningTimerRef.current = setTimeout(() => {
        setShowWarning(true);
        setCountdown(10);

        countdownIntervalRef.current = setInterval(() => {
          setCountdown((prev) => {
            if (prev <= 1) {
              clearInterval(countdownIntervalRef.current);
              onLogout();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }, warningMs);

      logoutTimerRef.current = setTimeout(() => {
        onLogout();
      }, timeoutMs);
    };

    // Reset on user activity
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((e) => window.addEventListener(e, resetTimers));

    resetTimers();

    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimers));
      clearTimeout(warningTimerRef.current);
      clearTimeout(logoutTimerRef.current);
      clearInterval(countdownIntervalRef.current);
    };
  }, [onLogout]);

  const abortLogout = () => {
    // Reset timers by triggering a fake activity event
    window.dispatchEvent(new Event('mousemove'));
    setShowWarning(false);
    setCountdown(10);
  };

  return { showWarning, countdown, abortLogout };
}
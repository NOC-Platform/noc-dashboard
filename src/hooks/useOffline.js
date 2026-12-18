import { useState, useEffect, useCallback } from 'react';

/**
 * Tracks connectivity state:
 *  - navigator.onLine (browser-level)
 *  - global axios failures (server unreachable even if browser says online)
 *
 * Returns { isOffline, browserOffline, apiFailing, retryCheck }
 */
export function useOffline() {
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [apiFailing, setApiFailing] = useState(false);

  useEffect(() => {
    const onOnline = () => {
      setBrowserOnline(true);
      setApiFailing(false);
    };
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const onApiFailure = () => setApiFailing(true);
    const onApiSuccess = () => setApiFailing(false);
    window.addEventListener('api-failure', onApiFailure);
    window.addEventListener('api-success', onApiSuccess);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('api-failure', onApiFailure);
      window.removeEventListener('api-success', onApiSuccess);
    };
  }, []);

  const retryCheck = useCallback(async () => {
    if (!navigator.onLine) {
      setBrowserOnline(false);
      return false;
    }
    setBrowserOnline(true);
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 5000);
      await fetch('https://noc-api-es41.onrender.com/api/v1/super-admin/public/settings', {
        signal: controller.signal,
      });
      clearTimeout(t);
      setApiFailing(false);
      return true;
    } catch {
      setApiFailing(true);
      return false;
    }
  }, []);

  return {
    isOffline: !browserOnline || apiFailing,
    browserOffline: !browserOnline,
    apiFailing,
    retryCheck,
  };
}
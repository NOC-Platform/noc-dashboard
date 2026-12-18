import { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle } from 'lucide-react';

export default function OfflineBanner({ isOffline, browserOffline, onRetry }) {
  const [retrying, setRetrying] = useState(false);
  const [justRecovered, setJustRecovered] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (isOffline) {
      setWasOffline(true);
      setJustRecovered(false);
    } else if (wasOffline) {
      setJustRecovered(true);
      const t = setTimeout(() => setJustRecovered(false), 3000);
      return () => clearTimeout(t);
    }
  }, [isOffline, wasOffline]);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await onRetry?.();
    } finally {
      setTimeout(() => setRetrying(false), 600);
    }
  };

  if (!isOffline && !justRecovered) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex w-full items-center justify-center gap-2 px-4 py-2 text-sm font-medium shadow-md transition-all duration-300 ${
        isOffline ? 'bg-amber-500 text-white' : 'bg-emerald-500 text-white'
      }`}
    >
      {isOffline ? (
        <>
          <WifiOff size={14} />
          <span className="truncate">
            {browserOffline
              ? 'No internet connection. Changes may not be saved.'
              : 'Server unreachable. Retrying…'}
          </span>
          <button
            onClick={handleRetry}
            disabled={retrying}
            className="ml-2 inline-flex items-center gap-1 rounded-md bg-white/20 px-2.5 py-1 text-xs font-semibold hover:bg-white/30 disabled:opacity-60"
          >
            <RefreshCw size={12} className={retrying ? 'animate-spin' : ''} />
            {retrying ? 'Checking…' : 'Retry'}
          </button>
        </>
      ) : (
        <>
          <CheckCircle size={14} />
          <span>Back online</span>
        </>
      )}
    </div>
  );
}
import { createContext, useContext, useState, useEffect } from 'react';

const DEFAULTS = {
  jobs: 'Jobs',
  tickets: 'Tickets',
  engineers: 'Engineers',
  dispatcher: 'Dispatcher',
  customers: 'Customers',
  alerts: 'Alerts',
  sites: 'Sites',
  incidents: 'Incidents',
  assets: 'Assets',
};

const TerminologyContext = createContext();

export function TerminologyProvider({ children }) {
  const [terminology, setTerminology] = useState(DEFAULTS);

  // On mount, load terminology from /tenants/me (already cached by AdminLayout usually)
  useEffect(() => {
    const loadTerminology = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      
      try {
        const res = await fetch('https://noc-api-es41.onrender.com/api/v1/tenants/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          
          // Merge industry terminology over defaults
          const industryTerminology = data.industry_profile?.terminology || {};
          const merged = { ...DEFAULTS, ...industryTerminology };
          
          // Filter out empty string values (admin cleared the override)
          Object.keys(merged).forEach(k => {
            if (!merged[k] || merged[k].trim() === '') {
              merged[k] = DEFAULTS[k];
            }
          });
          
          setTerminology(merged);
        }
      } catch (err) {
        console.warn('Terminology load failed, using defaults.');
      }
    };
    
    loadTerminology();
    
    // Listen for tenant branding updates
    const handler = () => loadTerminology();
    window.addEventListener('tenant-branding-updated', handler);
    return () => window.removeEventListener('tenant-branding-updated', handler);
  }, []);

  // Translation function
  const t = (key, fallback) => {
    if (terminology[key]) return terminology[key];
    if (fallback) return fallback;
    return key.charAt(0).toUpperCase() + key.slice(1);
  };

  // Pluralize helper (adds 's' unless already ends in 's')
  const tp = (key) => {
    const word = t(key);
    return word.endsWith('s') ? word : word + 's';
  };

  return (
    <TerminologyContext.Provider value={{ terminology, t, tp, setTerminology }}>
      {children}
    </TerminologyContext.Provider>
  );
}

export function useTerminology() {
  const ctx = useContext(TerminologyContext);
  if (!ctx) {
    return {
      terminology: DEFAULTS,
      t: (k, f) => f || (DEFAULTS[k] || k),
      tp: (k) => (DEFAULTS[k] || k) + 's',
      setTerminology: () => {},
    };
  }
  return ctx;
}
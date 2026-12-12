import { createContext, useContext, useState, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { runThemeChange } from './themeTransition';

// Separate key from the tenant app's 'theme' so the two never overwrite each other
const STORAGE_KEY = 'super_admin_theme';

const SuperAdminThemeContext = createContext({
  theme: 'light', isDark: false, toggleTheme: () => {}, setTheme: () => {},
});

const readInitial = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch { /* storage unavailable */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export function SuperAdminThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readInitial);
  const themeRef = useRef(theme);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', themeRef.current === 'dark');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setTheme = useCallback((next) => {
    if (next === themeRef.current) return;
    themeRef.current = next;
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
    runThemeChange(() => {
      document.documentElement.classList.toggle('dark', next === 'dark');
      setThemeState(next);
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(themeRef.current === 'dark' ? 'light' : 'dark');
  }, [setTheme]);

  const value = useMemo(
    () => ({ theme, isDark: theme === 'dark', toggleTheme, setTheme }),
    [theme, toggleTheme, setTheme]
  );

  return <SuperAdminThemeContext.Provider value={value}>{children}</SuperAdminThemeContext.Provider>;
}

export const useSuperAdminTheme = () => useContext(SuperAdminThemeContext);

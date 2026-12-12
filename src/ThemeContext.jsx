import { createContext, useContext, useState, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { runThemeChange } from './themeTransition';

const STORAGE_KEY = 'theme';

export const ThemeContext = createContext({ isDark: true, toggleTheme: () => {} });

const readInitial = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved === 'dark';
  } catch { /* storage unavailable */ }
  return true;
};

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(readInitial);
  const isDarkRef = useRef(isDark);

  // Make sure <html> matches the saved theme before the first paint
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stable function: the DOM class and React state change together, in one commit.
  // (No side effects inside a state updater, no duplicate effect.)
  const toggleTheme = useCallback(() => {
    const next = !isDarkRef.current;
    isDarkRef.current = next;
    try { localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light'); } catch { /* ignore */ }
    runThemeChange(() => {
      document.documentElement.classList.toggle('dark', next);
      setIsDark(next);
    });
  }, []);

  const value = useMemo(() => ({ isDark, toggleTheme }), [isDark, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  return context || { isDark: true, toggleTheme: () => {} };
};

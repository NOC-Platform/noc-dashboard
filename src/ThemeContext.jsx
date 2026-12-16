import {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  useCallback,
  useMemo,
} from 'react';
import { runThemeChange } from './themeTransition';

const STORAGE_KEY = 'theme';

export const ThemeContext = createContext({ isDark: true, toggleTheme: () => {} });

const readInitial = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved === 'dark';
  } catch {
    /* storage unavailable */
  }
  return true;
};

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(readInitial);

  // <html class="dark"> follows React state, before every paint.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    runThemeChange(() => {
      setIsDark((prev) => {
        const next = !prev;
        try {
          localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light');
        } catch {
          /* ignore */
        }
        return next;
      });
    });
  }, []);

  const value = useMemo(() => ({ isDark, toggleTheme }), [isDark, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  return context || { isDark: true, toggleTheme: () => {} };
};
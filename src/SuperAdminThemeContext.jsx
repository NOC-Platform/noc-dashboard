import { createContext, useContext, useState, useEffect } from 'react';

const SuperAdminThemeContext = createContext();

export function SuperAdminThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('super_admin_theme') || 'dark');

  useEffect(() => {
    localStorage.setItem('super_admin_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  return (
    <SuperAdminThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </SuperAdminThemeContext.Provider>
  );
}

export function useSuperAdminTheme() {
  return useContext(SuperAdminThemeContext);
}
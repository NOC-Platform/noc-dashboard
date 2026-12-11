import { createContext, useContext, useState, useEffect } from 'react';

const SuperAdminThemeContext = createContext();

export function SuperAdminThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('super_admin_theme') || 'dark';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    localStorage.setItem('super_admin_theme', theme);
    
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      
      // Instantly update the DOM to prevent flicker
      const root = window.document.documentElement;
      if (next === 'dark') {
        root.classList.add('dark');
        root.style.colorScheme = 'dark';
      } else {
        root.classList.remove('dark');
        root.style.colorScheme = 'light';
      }
      return next;
    });
  };

  return (
    <SuperAdminThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </SuperAdminThemeContext.Provider>
  );
}

export function useSuperAdminTheme() {
  return useContext(SuperAdminThemeContext);
}
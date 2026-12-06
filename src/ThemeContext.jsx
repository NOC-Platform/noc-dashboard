import { createContext, useContext } from 'react';

export const ThemeContext = createContext({ isDark: true });
export const useTheme = () => {
  const context = useContext(ThemeContext);
  return context || { isDark: true }; // Fallback to prevent crash
};
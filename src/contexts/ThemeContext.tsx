import React, { createContext, useContext } from 'react';

export const lightTheme = {
  background: '#ffffff',
  surface: '#f5f5f5',
  primary: '#007AFF',
  primaryDark: '#005BB5',
  text: '#000000',
  textSecondary: '#666666',
  border: '#e0e0e0',
  error: '#FF3B30',
  success: '#34C759',
  shadow: 'rgba(0, 0, 0, 0.1)',
};

export const darkTheme = {
  background: '#000000',
  surface: '#1c1c1e',
  primary: '#0A84FF',
  primaryDark: '#0056CC',
  text: '#ffffff',
  textSecondary: '#8e8e93',
  border: '#38383a',
  error: '#FF453A',
  success: '#30D158',
  shadow: 'rgba(255, 255, 255, 0.1)',
};

interface ThemeContextType {
  theme: typeof lightTheme;
  isDarkMode: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: React.ReactNode;
  isDarkMode: boolean;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ 
  children, 
  isDarkMode 
}) => {
  const theme = isDarkMode ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ theme, isDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
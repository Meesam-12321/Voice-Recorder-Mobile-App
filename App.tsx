import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { AudioProvider } from './src/contexts/AudioContext';
import HomeScreen from './src/screens/HomeScreen';
import { initDatabase } from './src/services/database';

export default function App() {
  const systemTheme = useColorScheme();
  const [isDarkMode, setIsDarkMode] = useState(systemTheme === 'dark');

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    try {
      // Initialize database
      await initDatabase();
      
      // Load saved theme preference
      const savedTheme = await AsyncStorage.getItem('theme');
      if (savedTheme) {
        setIsDarkMode(savedTheme === 'dark');
      }
    } catch (error) {
      console.error('Error initializing app:', error);
    }
  };

  const toggleTheme = async () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    await AsyncStorage.setItem('theme', newTheme ? 'dark' : 'light');
  };

  return (
    <SafeAreaProvider>
      <ThemeProvider isDarkMode={isDarkMode}>
        <AudioProvider>
          <HomeScreen onToggleTheme={toggleTheme} isDarkMode={isDarkMode} />
          <StatusBar style={isDarkMode ? 'light' : 'dark'} />
        </AudioProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
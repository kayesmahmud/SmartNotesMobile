import React, {useEffect, useState} from 'react';
import {StatusBar} from 'expo-status-bar';
import {NavigationContainer} from '@react-navigation/native';
import {Provider as PaperProvider} from 'react-native-paper';
import {DatabaseService} from './src/database/DatabaseService';
import {AppNavigator} from './src/navigation/AppNavigator';
import {lightTheme, darkTheme} from './src/themes';
import {useThemeStore} from './src/store/themeStore';

const App = () => {
  const [isReady, setIsReady] = useState(false);
  const theme = useThemeStore(state => state.theme);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize database
      const dbService = DatabaseService.getInstance();
      await dbService.initialize();

      // Create default folders if first launch
      await dbService.initializeDefaultData();

      setIsReady(true);
    } catch (error) {
      console.error('Failed to initialize app:', error);
    }
  };

  if (!isReady) {
    return null; // Or a splash screen
  }

  const paperTheme = theme === 'dark' ? darkTheme : lightTheme;

  return (
    <PaperProvider theme={paperTheme}>
      <NavigationContainer theme={paperTheme}>
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
        <AppNavigator />
      </NavigationContainer>
    </PaperProvider>
  );
};

export default App;

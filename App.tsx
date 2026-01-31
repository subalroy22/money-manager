import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import AppNavigation from './src/navigation';
import ErrorBoundary from './src/components/common/ErrorBoundary';
import { AppProvider, DataProvider } from './src/context';

export default function App() {
  const handleError = (error: Error, errorInfo: React.ErrorInfo) => {
    // Log error to crash reporting service
    console.error('App Error:', error, errorInfo);

    // Here you could send to a crash reporting service like Crashlytics
    // crashlytics().recordError(error);
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary onError={handleError}>
          <AppProvider>
            <DataProvider>
              <AppNavigation />
              <StatusBar style="auto" />
            </DataProvider>
          </AppProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

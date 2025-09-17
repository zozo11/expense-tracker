import 'react-native-gesture-handler';
import React from 'react';
import AppNavigator from './navigation/AppNavigator';
import { Provider } from 'react-redux';
import { store } from './store/store';
import { SafeAreaProvider } from 'react-native-safe-area-context';
// Web imports global.css in index.web.ts; native does not need this import
import { verifyInstallation } from 'nativewind';
import "./css/global.css";
import { API_BASE_URL } from './config';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

export default function App() {
  const [queryClient] = React.useState(() => new QueryClient());
  React.useEffect(() => {
    if (__DEV__) {
      try {
        verifyInstallation();
        console.log('NativeWind: verifyInstallation passed');
      } catch (e) {
        console.warn('NativeWind doctor found an issue:', e);
      }
      // Debug: print current API base URL used by the app
      console.log('[Config] API_BASE_URL =', API_BASE_URL);
    }
  }, []);
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <AppNavigator />
        </SafeAreaProvider>
      </QueryClientProvider>
    </Provider>
  );
}

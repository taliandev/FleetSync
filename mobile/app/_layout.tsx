import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/store/auth';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const initialize = useAuth((state: any) => state.initialize);

  // Initialize auth on app start
  useEffect(() => {
    initialize();
  }, []);

  return (
		<ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
			<Stack screenOptions={{ headerShown: false }}>
				<Stack.Screen name="login" />
				<Stack.Screen name="(driver)" />
			</Stack>
			<StatusBar style="auto" />
		</ThemeProvider>
  );
}

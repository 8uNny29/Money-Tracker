import '../global.css';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { SQLiteProvider } from 'expo-sqlite';
import { initializeDatabase } from '@/src/db/client';
import { UpdateSplashWrapper } from '@/components/splash/UpdateSplashWrapper';

import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <UpdateSplashWrapper>
      <SQLiteProvider databaseName="moneytracker.db" onInit={initializeDatabase}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="accounts/create" options={{ title: 'Create Account', presentation: 'modal' }} />
            <Stack.Screen name="accounts/edit" options={{ title: 'Edit Account', presentation: 'modal' }} />
            <Stack.Screen name="bills/create" options={{ title: 'Create Bill', presentation: 'modal' }} />
            <Stack.Screen name="debts/create" options={{ title: 'Add Debt/Receivable', presentation: 'modal' }} />
            <Stack.Screen name="calculator" options={{ title: 'Budget Calculator' }} />
            <Stack.Screen name="targets" options={{ title: 'Savings Targets' }} />
            <Stack.Screen name="targets/create" options={{ title: 'Create Target', presentation: 'modal' }} />
            <Stack.Screen name="export" options={{ title: 'Export & Backup' }} />
            <Stack.Screen name="categories" options={{ title: 'Manage Categories' }} />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </SQLiteProvider>
    </UpdateSplashWrapper>
  );
}
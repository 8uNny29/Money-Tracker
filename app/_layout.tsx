import '../global.css';
import 'react-native-reanimated';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { useColorScheme } from 'react-native';
import { initializeDatabase } from '@/src/db/client';
import { AppServicesProvider } from '@/src/data/AppServicesProvider';
import { UpdateGate } from '@/src/features/updates';

export const unstable_settings = {
  anchor: '(tabs)',
};

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#F7F5F0',
    card: '#FFFFFF',
    text: '#17181A',
    border: '#E3DFD6',
    primary: '#0F766E',
  },
};

const navDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#121312',
    card: '#1A1B1A',
    text: '#F2F0EA',
    border: '#2C2E2C',
    primary: '#34A899',
  },
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <UpdateGate>
      <SQLiteProvider databaseName="moneytracker-v2.db" onInit={initializeDatabase}>
        <AppServicesProvider>
          <ThemeProvider value={colorScheme === 'dark' ? navDarkTheme : navTheme}>
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colorScheme === 'dark' ? '#1A1B1A' : '#FFFFFF' },
                headerTintColor: colorScheme === 'dark' ? '#F2F0EA' : '#17181A',
                headerShadowVisible: false,
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="accounts/create" options={{ title: 'Tambah akun', presentation: 'modal' }} />
              <Stack.Screen name="accounts/edit" options={{ title: 'Ubah akun', presentation: 'modal' }} />
              <Stack.Screen name="debts/create" options={{ title: 'Catatan utang', presentation: 'modal' }} />
              <Stack.Screen name="targets" options={{ title: 'Target tabungan' }} />
              <Stack.Screen name="targets/create" options={{ title: 'Target baru', presentation: 'modal' }} />
              <Stack.Screen name="categories" options={{ title: 'Kategori' }} />
              <Stack.Screen name="export" options={{ title: 'Ekspor & cadangan' }} />
            </Stack>
            <StatusBar style="auto" />
          </ThemeProvider>
        </AppServicesProvider>
      </SQLiteProvider>
    </UpdateGate>
  );
}

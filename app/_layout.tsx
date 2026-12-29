import '../global.css';
import 'react-native-reanimated';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { useColorScheme } from 'react-native';
import { initializeDatabase } from '@/src/db/client';
import { AppServicesProvider } from '@/src/data/AppServicesProvider';
import { UpdateGate } from '@/src/features/updates';
import { darkPalette, palette } from '@/src/ui';

export const unstable_settings = {
  anchor: '(tabs)',
};

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: palette.canvas,
    card: palette.surface,
    text: palette.ink,
    border: palette.hairline,
    primary: palette.accent,
  },
};

const navDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: darkPalette.canvas,
    card: darkPalette.surface,
    text: darkPalette.ink,
    border: darkPalette.hairline,
    primary: darkPalette.accent,
  },
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? darkPalette : palette;

  return (
    <KeyboardProvider>
      <UpdateGate>
        <SQLiteProvider databaseName="moneytracker-v2.db" onInit={initializeDatabase}>
          <AppServicesProvider>
            <ThemeProvider value={isDark ? navDarkTheme : navTheme}>
              <Stack
                screenOptions={{
                  headerStyle: { backgroundColor: colors.surface },
                  headerTintColor: colors.ink,
                  headerTitleStyle: { fontWeight: '700' },
                  headerShadowVisible: false,
                  contentStyle: { backgroundColor: colors.canvas },
                }}
              >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen
                  name="record"
                  options={{ headerShown: false, presentation: 'fullScreenModal' }}
                />
                <Stack.Screen name="accounts/index" options={{ title: 'Akun' }} />
                <Stack.Screen name="accounts/create" options={{ title: 'Tambah akun', presentation: 'modal' }} />
                <Stack.Screen name="accounts/edit" options={{ title: 'Ubah akun', presentation: 'modal' }} />
                <Stack.Screen name="budgets" options={{ title: 'Anggaran' }} />
                <Stack.Screen name="recurring" options={{ title: 'Jadwal Rutin' }} />
                <Stack.Screen name="recurring/create" options={{ title: 'Jadwal baru', presentation: 'modal' }} />
                <Stack.Screen name="debts" options={{ title: 'Utang & Piutang' }} />
                <Stack.Screen name="debts/create" options={{ title: 'Catatan utang', presentation: 'modal' }} />
                <Stack.Screen name="targets" options={{ title: 'Target tabungan' }} />
                <Stack.Screen name="targets/create" options={{ title: 'Target baru', presentation: 'modal' }} />
                <Stack.Screen name="categories" options={{ title: 'Kategori' }} />
                <Stack.Screen name="export" options={{ title: 'Ekspor & cadangan' }} />
              </Stack>
              <StatusBar style={isDark ? 'light' : 'dark'} />
            </ThemeProvider>
          </AppServicesProvider>
        </SQLiteProvider>
      </UpdateGate>
    </KeyboardProvider>
  );
}

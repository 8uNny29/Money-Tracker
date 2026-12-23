import { Tabs } from 'expo-router';
import { AppTabBar } from '@/src/ui';

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Ringkasan' }} />
      <Tabs.Screen name="transactions" options={{ title: 'Transaksi' }} />
      <Tabs.Screen name="accounts" options={{ title: 'Akun' }} />
      <Tabs.Screen name="more" options={{ title: 'Lainnya' }} />
    </Tabs>
  );
}

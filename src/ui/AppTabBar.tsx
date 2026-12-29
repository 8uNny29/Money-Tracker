import { Link } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppText } from './AppText';
import { GlassSurface } from './GlassSurface';
import { useThemeColors } from './useThemeColors';

type TabMeta = {
  label: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  href: '/' | '/transactions' | '/planning' | '/reports';
};

const TAB_META: Record<string, TabMeta> = {
  index: { label: 'Beranda', icon: 'home', href: '/' },
  transactions: { label: 'Ledger', icon: 'book-open', href: '/transactions' },
  planning: { label: 'Planning', icon: 'target', href: '/planning' },
  reports: { label: 'Laporan', icon: 'bar-chart-2', href: '/reports' },
};

function TabItem({
  meta,
  active,
}: {
  meta: TabMeta;
  active: boolean;
}) {
  const colors = useThemeColors();

  return (
    <Link href={meta.href} asChild>
      <Pressable
        accessibilityRole="tab"
        role="tab"
        aria-selected={active}
        accessibilityLabel={meta.label}
        accessibilityState={{ selected: active }}
        className="flex-1 items-center justify-center min-h-[56px] py-1.5 active:opacity-70"
      >
        <View
          className={`w-11 h-7 rounded-chip items-center justify-center ${
            active ? 'bg-accent-soft-light dark:bg-accent-soft-dark' : ''
          }`}
        >
          <Feather name={meta.icon} size={19} color={active ? colors.accent : colors.muted} />
        </View>
        <AppText
          variant="label"
          tone={active ? 'accent' : 'muted'}
          className={`mt-1 ${active ? 'font-semibold' : ''}`}
        >
          {meta.label}
        </AppText>
      </Pressable>
    </Link>
  );
}

export function AppTabBar({ state, insets }: BottomTabBarProps) {
  const colors = useThemeColors();
  const routes = state.routes.filter((route) => TAB_META[route.name]);
  const left = routes.slice(0, 2);
  const right = routes.slice(2);
  const activeName = state.routes[state.index]?.name;
  const bottomPad = Math.max(insets.bottom, 10);

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: bottomPad }}
    >
      <View className="mx-4" style={{ elevation: 8 }}>
        {/* Glass background stays clipped; content sits above it so the
            raised center button is never cut off. */}
        <GlassSurface
          radiusClass="rounded-card"
          intensity={28}
          className="absolute inset-0"
          pointerEvents="none"
        />
        <View className="flex-row items-start px-2">
          {left.map((route) => (
            <TabItem key={route.name} meta={TAB_META[route.name]} active={route.name === activeName} />
          ))}

          <Link href="/record" asChild>
            <Pressable
              accessibilityRole="button"
              role="button"
              accessibilityLabel="Catat transaksi"
              className="flex-1 items-center justify-center active:opacity-80"
            >
              <View
                className="w-14 h-14 rounded-full bg-accent-light dark:bg-accent-dark items-center justify-center"
                style={{ marginTop: -18, elevation: 6 }}
              >
                <Feather name="plus" size={26} color={colors.inverse} />
              </View>
              <AppText variant="label" tone="accent" className="font-semibold mt-0.5 mb-1">
                Catat
              </AppText>
            </Pressable>
          </Link>

          {right.map((route) => (
            <TabItem key={route.name} meta={TAB_META[route.name]} active={route.name === activeName} />
          ))}
        </View>
      </View>
    </View>
  );
}

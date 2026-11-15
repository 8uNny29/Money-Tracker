import { View, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Feather } from '@expo/vector-icons';
import { DesignSystem } from '@/constants/designSystem';

const TOOLS = [
  {
    key: 'targets',
    title: 'Savings Targets',
    subtitle: 'Emergency fund, purchases, investments',
    icon: 'target' as const,
    accentColor: DesignSystem.colors.data.success,
    route: '/targets' as const,
  },
  {
    key: 'categories',
    title: 'Manage Categories',
    subtitle: 'Needs & wants sub‑categories',
    icon: 'folder' as const,
    accentColor: DesignSystem.colors.data.warning,
    route: '/categories' as const,
  },
  {
    key: 'export',
    title: 'Export & Backup',
    subtitle: 'CSV, PDF report, JSON backup',
    icon: 'download' as const,
    accentColor: DesignSystem.colors.accent.primary,
    route: '/export' as const,
  },
] as const;

export default function ToolsScreen() {
  return (
    <Screen className="p-base">
      <ThemedText variant="title" className="mb-medium">
        Tools
      </ThemedText>

      <View className="border border-stone-200 dark:border-stone-800">
        {TOOLS.map((tool, index) => (
          <TouchableOpacity
            key={tool.key}
            onPress={() => router.push(tool.route as any)}
            className={`flex-row items-center p-base ${
              index < TOOLS.length - 1 ? 'border-b border-stone-200 dark:border-stone-800' : ''
            }`}
            style={{
              borderLeftWidth: DesignSystem.accentBorder.medium,
              borderLeftColor: tool.accentColor,
            }}
          >
            <View className="ml-3 flex-1">
              <ThemedText variant="subtitle">{tool.title}</ThemedText>
              <ThemedText variant="caption" className="mt-0.5">
                {tool.subtitle}
              </ThemedText>
            </View>
            <Feather
              name="chevron-right"
              size={18}
              color={DesignSystem.colors.ui.light.textMuted}
            />
          </TouchableOpacity>
        ))}
      </View>
    </Screen>
  );
}

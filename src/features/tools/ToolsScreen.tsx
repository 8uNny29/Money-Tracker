import { View, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Feather } from '@expo/vector-icons';

const TOOLS = [
  {
    key: 'calculator',
    title: 'Budget Calculator',
    subtitle: '50/30/20 rule & custom allocation',
    icon: 'percent',
    color: '#8B5CF6',
    bg: 'bg-purple-100 dark:bg-purple-900/30',
    route: '/calculator' as const,
  },
  {
    key: 'targets',
    title: 'Savings Targets',
    subtitle: 'Emergency fund, purchases, investments',
    icon: 'target',
    color: '#3B82F6',
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    route: '/targets' as const,
  },
  {
    key: 'categories',
    title: 'Manage Categories',
    subtitle: 'Needs & wants sub‑categories',
    icon: 'folder',
    color: '#F59E0B',
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    route: '/categories' as const,
  },
  {
    key: 'export',
    title: 'Export & Backup',
    subtitle: 'CSV, PDF report, JSON backup',
    icon: 'download',
    color: '#10B981',
    bg: 'bg-green-100 dark:bg-green-900/30',
    route: '/export' as const,
  },
] as const;

export default function ToolsScreen() {
  return (
    <Screen className="p-4">
      <ThemedText variant="title" className="mb-4">
        Tools
      </ThemedText>

      {TOOLS.map((tool) => (
        <TouchableOpacity
          key={tool.key}
          onPress={() => router.push(tool.route as any)}
          className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3 flex-row items-center"
        >
          <View className={`w-12 h-12 ${tool.bg} rounded-full items-center justify-center mr-4`}>
            <Feather name={tool.icon} size={24} color={tool.color} />
          </View>
          <View className="flex-1">
            <ThemedText variant="subtitle">{tool.title}</ThemedText>
            <ThemedText variant="caption">{tool.subtitle}</ThemedText>
          </View>
          <Feather name="chevron-right" size={20} color="#9CA3AF" />
        </TouchableOpacity>
      ))}
    </Screen>
  );
}
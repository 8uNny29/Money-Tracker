import { View, ScrollView } from 'react-native';
import { ThemedText } from '@/src/components/ThemedText';

export default function DashboardScreen() {
  return (
    <ScrollView className="flex-1 bg-gray-50 dark:bg-gray-900 p-4">
      <ThemedText variant="title" className="mb-4">
        Dashboard
      </ThemedText>
      <View className="bg-white dark:bg-gray-800 p-6 rounded-lg items-center">
        <ThemedText variant="subtitle" className="text-center">
          Phase 1: Core Features Complete
        </ThemedText>
        <ThemedText variant="caption" className="text-center mt-2">
          Financial health dashboard, charts, and analytics coming in Phase 2!
        </ThemedText>
      </View>
    </ScrollView>
  );
}

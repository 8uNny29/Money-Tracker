import { useRouter, type Href } from 'expo-router';
import { Pressable, useColorScheme, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppText, Card, Screen } from '@/src/ui';

type Tool = {
  key: string;
  title: string;
  hint: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  route: Href;
};

const TOOLS: Tool[] = [
  {
    key: 'targets',
    title: 'Target tabungan',
    hint: 'Dana darurat, pembelian, investasi',
    icon: 'target',
    route: '/targets',
  },
  {
    key: 'categories',
    title: 'Kategori',
    hint: 'Atur sub-kategori kebutuhan dan keinginan',
    icon: 'list',
    route: '/categories',
  },
  {
    key: 'export',
    title: 'Ekspor & cadangan',
    hint: 'CSV, laporan PDF, backup JSON',
    icon: 'download',
    route: '/export',
  },
];

export default function ToolsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const iconColor = colorScheme === 'dark' ? '#34A899' : '#0F766E';

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { flexGrow: 1, padding: 16 } }}>
      <AppText variant="display" className="mb-4">
        Alat
      </AppText>

      <View className="gap-3">
        {TOOLS.map((tool) => (
          <Pressable
            key={tool.key}
            accessibilityRole="button"
            accessibilityLabel={tool.title}
            onPress={() => router.push(tool.route)}
          >
            <Card>
              <View className="flex-row items-center">
                <View className="w-10 h-10 rounded-full items-center justify-center mr-3 bg-canvas-light dark:bg-canvas-dark">
                  <Feather name={tool.icon} size={20} color={iconColor} />
                </View>
                <View className="flex-1">
                  <AppText variant="subtitle">{tool.title}</AppText>
                  <AppText variant="caption" tone="muted" className="mt-0.5">
                    {tool.hint}
                  </AppText>
                </View>
                <Feather name="chevron-right" size={20} color="#9CA3AF" />
              </View>
            </Card>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

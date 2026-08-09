import { View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { ThemedText } from '../ThemedText';
import { useColorScheme } from '@/hooks/use-color-scheme';

type DonutChartProps = {
  data: Array<{
    value: number;
    color: string;
    label: string;
  }>;
  centerLabel?: string;
  centerValue?: string;
};

export function DonutChart({ data, centerLabel, centerValue }: DonutChartProps) {
  const colorScheme = useColorScheme();
  const innerCircleColor = colorScheme === 'dark' ? '#1F2937' : '#F9FAFB';

  return (
    <View className="items-center" style={{ overflow: 'hidden' }}>
      <View style={{ height: 200, justifyContent: 'center', alignItems: 'center' }}>
        <PieChart
          data={data}
          donut
          radius={90}
          innerRadius={60}
          innerCircleColor={innerCircleColor}
          centerLabelComponent={() => (
            <View className="items-center">
              {centerLabel && (
                <ThemedText variant="caption" className="text-gray-400 dark:text-gray-500">
                  {centerLabel}
                </ThemedText>
              )}
              {centerValue && (
                <ThemedText variant="body" className="font-bold">
                  {centerValue}
                </ThemedText>
              )}
            </View>
          )}
        />
      </View>
      <View className="mt-4 w-full">
        {data.map((item, index) => (
          <View key={index} className="flex-row items-center mb-2">
            <View
              className="w-4 h-4 rounded mr-2"
              style={{ backgroundColor: item.color }}
            />
            <ThemedText variant="caption" className="flex-1">
              {item.label}
            </ThemedText>
            <ThemedText variant="caption" className="font-semibold">
              {item.value.toFixed(1)}%
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}
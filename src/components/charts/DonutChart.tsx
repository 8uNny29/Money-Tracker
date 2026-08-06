import { View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { ThemedText } from '../ThemedText';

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
  return (
    <View className="items-center">
      <PieChart
        data={data}
        donut
        radius={80}
        innerRadius={50}
        innerCircleColor="#1F2937"
        centerLabelComponent={() => (
          <View className="items-center">
            {centerValue && (
              <ThemedText variant="subtitle" className="font-bold">
                {centerValue}
              </ThemedText>
            )}
            {centerLabel && (
              <ThemedText variant="caption" className="text-gray-400">
                {centerLabel}
              </ThemedText>
            )}
          </View>
        )}
      />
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
              {item.value.toFixed(0)}%
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}
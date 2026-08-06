import { View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { ThemedText } from '../ThemedText';

type BarChartProps = {
  data: Array<{
    value: number;
    label: string;
    frontColor: string;
  }>;
  title?: string;
  maxValue?: number;
};

export function BarChartComponent({ data, title, maxValue }: BarChartProps) {
  return (
    <View>
      {title && (
        <ThemedText variant="subtitle" className="mb-3">
          {title}
        </ThemedText>
      )}
      <BarChart
        data={data}
        barWidth={40}
        spacing={20}
        roundedTop
        roundedBottom
        hideRules
        xAxisThickness={0}
        yAxisThickness={0}
        yAxisTextStyle={{ color: '#9CA3AF' }}
        noOfSections={4}
        maxValue={maxValue}
        isAnimated
      />
    </View>
  );
}
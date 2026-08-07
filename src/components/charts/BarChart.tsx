import { View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';

type BarChartProps = {
  data: Array<{
    value: number;
    label: string;
    frontColor: string;
  }>;
  maxValue?: number;
  width?: number;
};

const BAR_WIDTH = 40;
const SPACING = 30;

export function BarChartComponent({ data, maxValue, width }: BarChartProps) {
  // Center 2 bars within available width without changing chart size
  const leftover = width ? Math.max(8, (width - (data.length * BAR_WIDTH + (data.length - 1) * SPACING)) / 2) : 8;

  return (
    <View style={{ overflow: 'hidden' }}>
      <BarChart
        data={data}
        barWidth={BAR_WIDTH}
        spacing={SPACING}
        initialSpacing={leftover}
        endSpacing={leftover}
        roundedTop
        roundedBottom
        rulesColor="#D1D5DB"
        rulesType="solid"
        xAxisThickness={0}
        yAxisThickness={0}
        yAxisTextStyle={{ color: '#9CA3AF', fontSize: 10 }}
        noOfSections={4}
        maxValue={maxValue}
        isAnimated
        height={180}
      />
    </View>
  );
}
import { View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';

type BarChartProps = {
  data: Array<{
    value: number;
    label: string;
    frontColor: string;
  }>;
  maxValue?: number;
};

export function BarChartComponent({ data, maxValue }: BarChartProps) {
  return (
    <View style={{ overflow: 'hidden', alignItems: 'center' }}>
      <BarChart
        data={data}
        barWidth={60}
        spacing={40}
        initialSpacing={30}
        endSpacing={30}
        roundedTop
        roundedBottom
        hideRules
        xAxisThickness={0}
        yAxisThickness={0}
        yAxisTextStyle={{ color: '#9CA3AF', fontSize: 10 }}
        noOfSections={4}
        maxValue={maxValue}
        isAnimated
        height={180}
        width={220}
      />
    </View>
  );
}
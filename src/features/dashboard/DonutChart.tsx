import { View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { AppText } from '@/src/ui';

export type DonutSlice = {
  value: number;
  color: string;
  label: string;
};

type DonutChartProps = {
  data: DonutSlice[];
  centerLabel?: string;
  centerValue?: string;
  innerCircleColor: string;
};

export function DonutChart({ data, centerLabel, centerValue, innerCircleColor }: DonutChartProps) {
  if (data.length === 0) {
    return (
      <AppText variant="caption" tone="muted" className="text-center py-6">
        Belum ada pengeluaran bulan ini.
      </AppText>
    );
  }

  return (
    <View className="items-center">
      <PieChart
        data={data}
        donut
        radius={84}
        innerRadius={56}
        innerCircleColor={innerCircleColor}
        centerLabelComponent={() => (
          <View style={{ alignItems: 'center' }}>
            {centerLabel && (
              <AppText variant="caption" tone="muted">
                {centerLabel}
              </AppText>
            )}
            {centerValue && (
              <AppText variant="caption" className="font-bold" money>
                {centerValue}
              </AppText>
            )}
          </View>
        )}
      />
      <View className="w-full mt-4">
        {data.map((slice) => (
          <View key={slice.label} className="flex-row items-center py-1.5">
            <View
              className="w-2.5 h-2.5 rounded-full mr-2.5"
              style={{ backgroundColor: slice.color }}
            />
            <AppText variant="caption" className="flex-1">
              {slice.label}
            </AppText>
            <AppText variant="caption" tone="muted" money className="font-medium">
              {slice.value.toFixed(1)}%
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

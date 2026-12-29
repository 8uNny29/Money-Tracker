import { View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { formatMoney } from '../lib/money';
import { AppText } from './AppText';
import { useThemeColors } from './useThemeColors';

export type TrendDatum = {
  label: string;
  income: number;
  expense: number;
};

type TrendChartProps = {
  data: TrendDatum[];
  className?: string;
};

/**
 * Grouped bar chart: emerald for income, rose for expense, across months.
 */
export function TrendChart({ data, className = '' }: TrendChartProps) {
  const colors = useThemeColors();

  if (data.length === 0 || data.every((item) => item.income === 0 && item.expense === 0)) {
    return (
      <AppText variant="caption" tone="muted" className="text-center py-6">
        Belum ada data tren untuk ditampilkan.
      </AppText>
    );
  }

  const bars = data.flatMap((item) => [
    {
      value: item.income,
      label: item.label,
      frontColor: colors.success,
    },
    {
      value: item.expense,
      label: '',
      frontColor: colors.danger,
    },
  ]);

  const maxValue = Math.max(
    ...data.map((item) => Math.max(item.income, item.expense)),
    1
  );

  return (
    <View className={className}>
      <View className="flex-row items-center gap-4 mb-3">
        <View className="flex-row items-center gap-1.5">
          <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colors.success }} />
          <AppText variant="caption" tone="muted">
            Masuk
          </AppText>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colors.danger }} />
          <AppText variant="caption" tone="muted">
            Keluar
          </AppText>
        </View>
      </View>
      <BarChart
        data={bars}
        barWidth={10}
        spacing={8}
        barBorderRadius={4}
        noOfSections={4}
        maxValue={maxValue}
        yAxisThickness={0}
        xAxisThickness={1}
        xAxisColor={colors.hairline}
        yAxisTextStyle={{ color: colors.muted, fontSize: 10 }}
        xAxisLabelTextStyle={{ color: colors.muted, fontSize: 10 }}
        hideRules={false}
        rulesColor={colors.hairline}
        rulesType="solid"
        isAnimated={false}
        height={150}
      />
      <View className="flex-row justify-between mt-3 pt-3 border-t border-hairline-light dark:border-hairline-dark">
        <AppText variant="caption" tone="muted">
          Puncak masuk
        </AppText>
        <AppText variant="caption" money className="font-medium">
          {formatMoney(Math.max(...data.map((item) => item.income)))}
        </AppText>
      </View>
    </View>
  );
}

import { useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { formatMoney } from '../lib/money';
import { AppText } from './AppText';
import { useMotionReduced } from './motion';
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

function compactMoney(value: number): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  if (value >= 1_000) return `${Math.round(value / 1_000)} rb`;
  return String(Math.round(value));
}

/**
 * Grouped bar chart: cobalt for income, rose for expense, across months.
 * Month labels are rendered once per group under the bars so they stay aligned
 * on both native and web.
 */
export function TrendChart({ data, className = '' }: TrendChartProps) {
  const colors = useThemeColors();
  const reduced = useMotionReduced();
  const { width } = useWindowDimensions();

  const bars = useMemo(
    () =>
      data.flatMap((item) => [
        {
          value: item.income,
          frontColor: colors.accent,
        },
        {
          value: item.expense,
          frontColor: colors.danger,
        },
      ]),
    [data, colors]
  );

  if (data.length === 0 || data.every((item) => item.income === 0 && item.expense === 0)) {
    return (
      <AppText variant="caption" tone="muted" className="text-center py-6">
        Belum ada data tren untuk ditampilkan.
      </AppText>
    );
  }

  const maxValue = Math.max(...data.map((item) => Math.max(item.income, item.expense)), 1);
  // Screen gutter 20 * 2 + card padding 16 * 2 + y-axis label width.
  const chartWidth = Math.max(240, width - 20 * 2 - 16 * 2 - 48);
  const groupWidth = chartWidth / data.length;
  const barWidth = Math.max(6, Math.min(12, groupWidth / 4));

  return (
    <View className={className}>
      <View className="flex-row items-center gap-4 mb-3">
        <View className="flex-row items-center gap-1.5">
          <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colors.accent }} />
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

      <View style={{ width: chartWidth }}>
        <BarChart
          data={bars}
          width={chartWidth}
          height={140}
          barWidth={barWidth}
          spacing={Math.max(2, groupWidth - barWidth * 2 - 8)}
          initialSpacing={8}
          barBorderRadius={4}
          noOfSections={4}
          maxValue={maxValue}
          yAxisThickness={0}
          xAxisThickness={1}
          xAxisColor={colors.hairline}
          yAxisTextStyle={{ color: colors.muted, fontSize: 10 }}
          formatYLabel={(value) => compactMoney(Number(value))}
          yAxisLabelWidth={42}
          hideRules={false}
          rulesColor={colors.hairline}
          rulesType="solid"
          isAnimated={!reduced}
          animationDuration={450}
          disableScroll
        />
      </View>

      <View className="flex-row mt-1" style={{ marginLeft: 42 }}>
        {data.map((item) => (
          <View key={item.label} style={{ width: groupWidth }} className="items-center">
            <AppText variant="label" tone="muted">
              {item.label}
            </AppText>
          </View>
        ))}
      </View>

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

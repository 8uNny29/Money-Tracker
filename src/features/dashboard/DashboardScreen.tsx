import { View, TouchableOpacity, Alert } from 'react-native';
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import { useDebtRepository } from '@/src/db/repositories/debtRepository';
import { useCategoryRepository } from '@/src/db/repositories/categoryRepository';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Card, StatCard, MetricBar } from '@/src/components/ui';
import { DonutChart } from '@/src/components/charts/DonutChart';
import { formatCurrency, getMonthStartISO, getMonthEndISO } from '@/src/utils/formatters';
import { buildBreakdown, type BucketBreakdown } from '@/src/utils/categoryBreakdown';
import {
  calculateSavingsRate,
  getSavingsRateStatus,
  calculateEmergencyRunway,
  getEmergencyRunwayStatus,
  calculateDebtServiceRatio,
  getDebtServiceRatioStatus,
  calculateOverallHealthStatus,
  type HealthStatus,
} from '@/src/utils/calculations';
import { Feather } from '@expo/vector-icons';
import { isPurifikasiTx } from '@/src/utils/purification';
import { DesignSystem } from '@/constants/designSystem';

export default function DashboardScreen() {
  const [totalExpense, setTotalExpense] = useState(0);
  const [netWorth, setNetWorth] = useState(0);
  const [liquidBalance, setLiquidBalance] = useState(0);
  const [healthStatus, setHealthStatus] = useState<HealthStatus>('warning');
  const [savingsRate, setSavingsRate] = useState(0);
  const [emergencyRunway, setEmergencyRunway] = useState(0);
  const [debtRatio, setDebtRatio] = useState(0);
  const [pendingPurification, setPendingPurification] = useState(0);
  const [loading, setLoading] = useState(true);

  const accRepo = useAccountRepository();
  const txRepo = useTransactionRepository();
  const debtRepo = useDebtRepository();
  const catRepo = useCategoryRepository();

  const [breakdown, setBreakdown] = useState<BucketBreakdown>({
    needs: [],
    wants: [],
    needsTotal: 0,
    wantsTotal: 0,
    savings: 0,
    uncategorized: 0,
    grandTotal: 0,
  });

  const loadDashboard = useCallback(async () => {
    try {
      const [accs, income, expense, pending] = await Promise.all([
        accRepo.getAllAccounts(),
        txRepo.getTotalByType('income', getMonthStartISO(), getMonthEndISO()),
        txRepo.getTotalByType('expense', getMonthStartISO(), getMonthEndISO()),
        txRepo.getPendingPurification(),
      ]);

      setTotalExpense(expense);
      setPendingPurification(pending);

      const netWorthCalc = accs
        .filter((a) => a.isIncludedInNetWorth === 1)
        .reduce((sum, a) => sum + a.balance, 0);
      setNetWorth(netWorthCalc);

      const liquidCalc = accs
        .filter((a) => ['cash', 'bank', 'e-wallet'].includes(a.type))
        .reduce((sum, a) => sum + a.balance, 0);
      setLiquidBalance(liquidCalc);

      const savingsRateCalc = calculateSavingsRate(income, expense);
      setSavingsRate(savingsRateCalc);

      const avgMonthlyExpense = expense;
      const emergencyRunwayCalc = calculateEmergencyRunway(liquidCalc, avgMonthlyExpense);
      setEmergencyRunway(emergencyRunwayCalc);

      const totalDebts = await debtRepo.getTotalByType('debt');
      const monthlyDebt = totalDebts * 0.1;
      const debtRatioCalc = calculateDebtServiceRatio(monthlyDebt, income);
      setDebtRatio(debtRatioCalc);

      const health = calculateOverallHealthStatus(
        getSavingsRateStatus(savingsRateCalc),
        getEmergencyRunwayStatus(emergencyRunwayCalc),
        getDebtServiceRatioStatus(debtRatioCalc),
        emergencyRunwayCalc,
        debtRatioCalc
      );
      setHealthStatus(health);

      const [txs, allCats] = await Promise.all([
        txRepo.getTransactionsByDateRange(getMonthStartISO(), getMonthEndISO()),
        catRepo.getAllCategories(),
      ]);
      const expenseTxs = txs.filter((t) => t.type === 'expense' && !isPurifikasiTx(t));
      const bDown = buildBreakdown(expenseTxs, allCats, income);
      setBreakdown(bDown);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [accRepo, txRepo, debtRepo, catRepo]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const healthColors: Record<HealthStatus, string> = {
    healthy: DesignSystem.colors.data.success,
    warning: DesignSystem.colors.data.warning,
    critical: DesignSystem.colors.data.critical,
  };

  const healthLabels: Record<HealthStatus, string> = {
    healthy: 'Sehat',
    warning: 'Perlu Perhatian',
    critical: 'Bahaya',
  };

  const healthIcons: Record<HealthStatus, 'check-circle' | 'alert-circle' | 'x-circle'> = {
    healthy: 'check-circle',
    warning: 'alert-circle',
    critical: 'x-circle',
  };

  const [expandedBucket, setExpandedBucket] = useState<'needs' | 'wants' | null>(null);

  // Donut data: Needs, Wants, Savings (if positive), Deficit (if negative), Uncategorized (legacy)
  const donutData = (() => {
    const savingsAbs = Math.abs(breakdown.savings);
    const totalBasis =
      breakdown.needsTotal +
      breakdown.wantsTotal +
      breakdown.uncategorized +
      savingsAbs;

    if (totalBasis === 0) return [];

    const slices = [];
    if (breakdown.needsTotal > 0) {
      slices.push({
        value: (breakdown.needsTotal / totalBasis) * 100,
        color: DesignSystem.colors.chart.needs,
        label: 'Needs',
      });
    }
    if (breakdown.wantsTotal > 0) {
      slices.push({
        value: (breakdown.wantsTotal / totalBasis) * 100,
        color: DesignSystem.colors.chart.wants,
        label: 'Wants',
      });
    }
    if (breakdown.savings > 0) {
      slices.push({
        value: (breakdown.savings / totalBasis) * 100,
        color: DesignSystem.colors.chart.savings,
        label: 'Savings',
      });
    } else if (breakdown.savings < 0) {
      slices.push({
        value: (savingsAbs / totalBasis) * 100,
        color: DesignSystem.colors.chart.deficit,
        label: 'Defisit',
      });
    }
    if (breakdown.uncategorized > 0) {
      slices.push({
        value: (breakdown.uncategorized / totalBasis) * 100,
        color: DesignSystem.colors.chart.uncategorized,
        label: 'Uncategorized',
      });
    }
    return slices;
  })();

  if (loading) {
    return (
      <Screen className="justify-center items-center">
        <ThemedText>Loading dashboard...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { padding: DesignSystem.spacing.base } }}>
      {/* Health Status - slim bar dengan border-l accent */}
      <View
        className="flex-row items-center justify-between border border-stone-200 dark:border-stone-800 p-base mb-large"
        style={{
          borderLeftWidth: DesignSystem.accentBorder.slim,
          borderLeftColor: healthColors[healthStatus],
        }}
      >
        <ThemedText variant="title">Financial Health</ThemedText>
        <View className="flex-row items-center">
          <View
            className="w-2 h-2 rounded-full mr-2"
            style={{ backgroundColor: healthColors[healthStatus] }}
          />
          <ThemedText variant="subtitle" style={{ color: healthColors[healthStatus] }}>
            {healthLabels[healthStatus]}
          </ThemedText>
        </View>
      </View>

      {/* Net Worth & Liquid Assets - 2 col dalam 1 section */}
      <View className="flex-row border border-stone-200 dark:border-stone-800 mb-large">
        <View className="flex-1 border-r border-stone-200 dark:border-stone-800">
          <StatCard
            label="Net Worth"
            value={formatCurrency(netWorth)}
            accentColor={DesignSystem.colors.accent.primary}
            className="border-0"
          />
        </View>
        <View className="flex-1">
          <StatCard
            label="Liquid Assets"
            value={formatCurrency(liquidBalance)}
            accentColor={DesignSystem.colors.data.success}
            className="border-0"
          />
        </View>
      </View>

      {/* Pending purification reminder */}
      {pendingPurification > 0 && (
        <View
          className="border border-stone-200 dark:border-stone-800 p-base mb-large"
          style={{
            borderLeftWidth: DesignSystem.accentBorder.slim,
            borderLeftColor: DesignSystem.colors.data.neutral,
          }}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-3">
              <ThemedText variant="micro">Bunga belum dibuang</ThemedText>
              <ThemedText variant="title" className="mt-1">
                {formatCurrency(pendingPurification)}
              </ThemedText>
              <ThemedText variant="caption" className="mt-1">
                Bukan sedekah, tanpa niat pahala. Salurkan ke kemaslahatan umum.
              </ThemedText>
            </View>
            <Feather name="alert-circle" size={24} color={DesignSystem.colors.data.neutral} />
          </View>
        </View>
      )}

      {/* Key Metrics - inline bars */}
      <View className="border border-stone-200 dark:border-stone-800 p-base mb-large">
        <ThemedText variant="title" className="mb-medium">
          Key Metrics
        </ThemedText>

        <MetricBar
          label="Savings Rate"
          value={savingsRate}
          unit="%"
          maxValue={100}
          status={getSavingsRateStatus(savingsRate) === 'critical' ? 'poor' : (getSavingsRateStatus(savingsRate) as 'good' | 'warning' | 'poor')}
          className="mb-small"
        />

        <MetricBar
          label="Emergency Fund"
          value={emergencyRunway}
          unit="mo"
          maxValue={6}
          status={getEmergencyRunwayStatus(emergencyRunway) === 'critical' ? 'poor' : (getEmergencyRunwayStatus(emergencyRunway) as 'good' | 'warning' | 'poor')}
          className="mb-small"
        />

        <MetricBar
          label="Debt Ratio"
          value={debtRatio}
          unit="%"
          maxValue={100}
          status={getDebtServiceRatioStatus(debtRatio) === 'critical' ? 'poor' : (getDebtServiceRatioStatus(debtRatio) as 'good' | 'warning' | 'poor')}
        />
      </View>

      {/* Expense Breakdown */}
      {totalExpense > 0 && (
        <View className="border border-stone-200 dark:border-stone-800 p-base">
          <ThemedText variant="title" className="mb-medium">
            Expense Breakdown
          </ThemedText>
          {donutData.length > 0 && (
            <DonutChart
              data={donutData}
              centerLabel="Total"
              centerValue={formatCurrency(totalExpense)}
            />
          )}

          {/* Bucket sub-category list - collapsible */}
          {(['needs', 'wants'] as const).map((bucket) => {
            const items = bucket === 'needs' ? breakdown.needs : breakdown.wants;
            const bucketTotal = bucket === 'needs' ? breakdown.needsTotal : breakdown.wantsTotal;
            if (items.length === 0 && bucketTotal === 0) return null;

            const bucketColor = bucket === 'needs' ? DesignSystem.colors.chart.needs : DesignSystem.colors.chart.wants;

            return (
              <View key={bucket} className="mt-medium pt-medium border-t border-stone-200 dark:border-stone-800">
                <TouchableOpacity
                  onPress={() => setExpandedBucket(expandedBucket === bucket ? null : bucket)}
                  className="flex-row items-center justify-between"
                >
                  <View className="flex-row items-center">
                    <View
                      className="w-3 h-3 mr-2"
                      style={{ backgroundColor: bucketColor }}
                    />
                    <ThemedText variant="subtitle" className="capitalize">
                      {bucket === 'needs' ? 'Needs' : 'Wants'}
                    </ThemedText>
                    <ThemedText variant="caption" className="ml-2">
                      {formatCurrency(bucketTotal)}
                    </ThemedText>
                  </View>
                  <Feather
                    name={expandedBucket === bucket ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={DesignSystem.colors.data.neutral}
                  />
                </TouchableOpacity>

                {expandedBucket === bucket && (
                  <View className="mt-small pl-5">
                    {items.map((cat) => (
                      <View key={cat.id} className="flex-row items-center justify-between py-1.5 border-b border-stone-100 dark:border-stone-900">
                        <ThemedText variant="caption">
                          {cat.name}
                        </ThemedText>
                        <ThemedText variant="caption" className="font-semibold">
                          {formatCurrency(cat.total)}
                        </ThemedText>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}

          {/* Uncategorized legacy expense if any */}
          {breakdown.uncategorized > 0 && (
            <View className="mt-medium pt-medium border-t border-stone-200 dark:border-stone-800 flex-row justify-between items-center">
              <View className="flex-row items-center">
                <View className="w-3 h-3 mr-2" style={{ backgroundColor: DesignSystem.colors.chart.uncategorized }} />
                <ThemedText variant="caption">
                  Belum Terkategori
                </ThemedText>
              </View>
              <ThemedText variant="caption" className="font-semibold">
                {formatCurrency(breakdown.uncategorized)}
              </ThemedText>
            </View>
          )}

          {/* Savings (positive balance after expenses) */}
          {breakdown.savings > 0 && (
            <View className="mt-medium pt-medium border-t border-stone-200 dark:border-stone-800 flex-row justify-between items-center">
              <View className="flex-row items-center">
                <View className="w-3 h-3 mr-2" style={{ backgroundColor: DesignSystem.colors.chart.savings }} />
                <ThemedText variant="subtitle" style={{ color: DesignSystem.colors.data.success }}>
                  Savings
                </ThemedText>
              </View>
              <ThemedText variant="subtitle" style={{ color: DesignSystem.colors.data.success }}>
                {formatCurrency(breakdown.savings)}
              </ThemedText>
            </View>
          )}

          {/* Negative savings warning */}
          {breakdown.savings < 0 && (
            <View className="mt-medium pt-medium border-t border-stone-200 dark:border-stone-800 flex-row justify-between items-center">
              <View className="flex-row items-center">
                <View className="w-3 h-3 mr-2" style={{ backgroundColor: DesignSystem.colors.chart.deficit }} />
                <ThemedText variant="caption" style={{ color: DesignSystem.colors.data.critical }}>
                  Defisit (Expense &gt; Income)
                </ThemedText>
              </View>
              <ThemedText variant="caption" className="font-semibold" style={{ color: DesignSystem.colors.data.critical }}>
                {formatCurrency(Math.abs(breakdown.savings))}
              </ThemedText>
            </View>
          )}
        </View>
      )}
    </Screen>
  );
}
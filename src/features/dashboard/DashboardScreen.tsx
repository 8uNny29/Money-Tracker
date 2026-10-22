import { View, TouchableOpacity, Alert } from 'react-native';
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import { useDebtRepository } from '@/src/db/repositories/debtRepository';
import { useCategoryRepository } from '@/src/db/repositories/categoryRepository';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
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
    healthy: '#10B981',
    warning: '#F59E0B',
    critical: '#EF4444',
  };

  const healthLabels: Record<HealthStatus, string> = {
    healthy: 'Sehat',
    warning: 'Perlu Perhatian',
    critical: 'Bahaya',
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
        color: '#3B82F6', // Blue
        label: 'Needs',
      });
    }
    if (breakdown.wantsTotal > 0) {
      slices.push({
        value: (breakdown.wantsTotal / totalBasis) * 100,
        color: '#F59E0B', // Amber
        label: 'Wants',
      });
    }
    if (breakdown.savings > 0) {
      slices.push({
        value: (breakdown.savings / totalBasis) * 100,
        color: '#10B981', // Green
        label: 'Savings',
      });
    } else if (breakdown.savings < 0) {
      slices.push({
        value: (savingsAbs / totalBasis) * 100,
        color: '#EF4444', // Red
        label: 'Defisit',
      });
    }
    if (breakdown.uncategorized > 0) {
      slices.push({
        value: (breakdown.uncategorized / totalBasis) * 100,
        color: '#6B7280', // Gray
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
    <Screen scroll scrollProps={{ contentContainerStyle: { padding: 16 } }}>
      <ThemedText variant="title" className="mb-4">
        Financial Health
      </ThemedText>

      {/* Health Status Card */}
      <View
        className="p-6 rounded-lg mb-4"
        style={{ backgroundColor: healthColors[healthStatus] }}
      >
        <View className="flex-row items-center justify-between">
          <View>
            <ThemedText variant="caption" className="text-white opacity-80">
              Status Keuangan
            </ThemedText>
            <ThemedText variant="title" className="text-white">
              {healthLabels[healthStatus]}
            </ThemedText>
          </View>
          <Feather
            name={healthStatus === 'healthy' ? 'check-circle' : healthStatus === 'warning' ? 'alert-circle' : 'x-circle'}
            size={48}
            color="white"
          />
        </View>
      </View>

      {/* Net Worth & Liquid Assets */}
      <View className="flex-row mb-4">
        <View className="flex-1 bg-white dark:bg-gray-800 p-4 rounded-lg mr-2">
          <ThemedText variant="caption" className="mb-1">
            Net Worth
          </ThemedText>
          <ThemedText variant="subtitle" className="font-bold">
            {formatCurrency(netWorth)}
          </ThemedText>
        </View>
        <View className="flex-1 bg-white dark:bg-gray-800 p-4 rounded-lg ml-2">
          <ThemedText variant="caption" className="mb-1">
            Liquid Assets
          </ThemedText>
          <ThemedText variant="subtitle" className="font-bold">
            {formatCurrency(liquidBalance)}
          </ThemedText>
        </View>
      </View>

      {/* Pending purification reminder: only when bunga mengendap > 0 */}
      {pendingPurification > 0 && (
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-4 border-l-4 border-gray-500">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-3">
              <ThemedText variant="caption">Bunga belum dibuang</ThemedText>
              <ThemedText variant="subtitle" className="font-bold">
                {formatCurrency(pendingPurification)}
              </ThemedText>
              <ThemedText variant="caption" className="text-gray-500">
                Bukan sedekah, tanpa niat pahala. Salurkan ke kemaslahatan umum.
              </ThemedText>
            </View>
            <Feather name="alert-circle" size={28} color="#6B7280" />
          </View>
        </View>
      )}

      {/* Key Metrics */}
      <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-4">
        <ThemedText variant="subtitle" className="mb-3">
          Key Metrics
        </ThemedText>
        
        <View className="mb-3">
          <View className="flex-row justify-between mb-1">
            <ThemedText variant="caption">Savings Rate</ThemedText>
            <ThemedText
              variant="caption"
              className={`font-bold ${
                getSavingsRateStatus(savingsRate) === 'good'
                  ? 'text-green-600'
                  : getSavingsRateStatus(savingsRate) === 'warning'
                  ? 'text-yellow-600'
                  : 'text-red-600'
              }`}
            >
              {savingsRate.toFixed(1)}%
            </ThemedText>
          </View>
          <View className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <View
              className={`h-full ${
                getSavingsRateStatus(savingsRate) === 'good'
                  ? 'bg-green-600'
                  : getSavingsRateStatus(savingsRate) === 'warning'
                  ? 'bg-yellow-600'
                  : 'bg-red-600'
              }`}
              style={{ width: `${Math.min(savingsRate, 100)}%` }}
            />
          </View>
        </View>

        <View className="mb-3">
          <View className="flex-row justify-between mb-1">
            <ThemedText variant="caption">Emergency Fund</ThemedText>
            <ThemedText
              variant="caption"
              className={`font-bold ${
                getEmergencyRunwayStatus(emergencyRunway) === 'good'
                  ? 'text-green-600'
                  : getEmergencyRunwayStatus(emergencyRunway) === 'warning'
                  ? 'text-yellow-600'
                  : 'text-red-600'
              }`}
            >
              {emergencyRunway.toFixed(1)} months
            </ThemedText>
          </View>
          <View className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <View
              className={`h-full ${
                getEmergencyRunwayStatus(emergencyRunway) === 'good'
                  ? 'bg-green-600'
                  : getEmergencyRunwayStatus(emergencyRunway) === 'warning'
                  ? 'bg-yellow-600'
                  : 'bg-red-600'
              }`}
              style={{ width: `${Math.min((emergencyRunway / 6) * 100, 100)}%` }}
            />
          </View>
        </View>

        <View>
          <View className="flex-row justify-between mb-1">
            <ThemedText variant="caption">Debt Service Ratio</ThemedText>
            <ThemedText
              variant="caption"
              className={`font-bold ${
                getDebtServiceRatioStatus(debtRatio) === 'good'
                  ? 'text-green-600'
                  : getDebtServiceRatioStatus(debtRatio) === 'warning'
                  ? 'text-yellow-600'
                  : 'text-red-600'
              }`}
            >
              {debtRatio.toFixed(1)}%
            </ThemedText>
          </View>
          <View className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <View
              className={`h-full ${
                getDebtServiceRatioStatus(debtRatio) === 'good'
                  ? 'bg-green-600'
                  : getDebtServiceRatioStatus(debtRatio) === 'warning'
                  ? 'bg-yellow-600'
                  : 'bg-red-600'
              }`}
              style={{ width: `${Math.min(debtRatio, 100)}%` }}
            />
          </View>
        </View>
      </View>

      {/* Expense Breakdown */}
      {totalExpense > 0 && (
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-4">
          <ThemedText variant="subtitle" className="mb-3">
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

            return (
              <View key={bucket} className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700">
                <TouchableOpacity
                  onPress={() => setExpandedBucket(expandedBucket === bucket ? null : bucket)}
                  className="flex-row items-center justify-between"
                >
                  <View className="flex-row items-center">
                    <View
                      className="w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: bucket === 'needs' ? '#3B82F6' : '#F59E0B' }}
                    />
                    <ThemedText variant="body" className="font-semibold capitalize">
                      {bucket === 'needs' ? 'Needs' : 'Wants'}
                    </ThemedText>
                    <ThemedText variant="caption" className="ml-2 text-gray-500">
                      ({formatCurrency(bucketTotal)})
                    </ThemedText>
                  </View>
                  <Feather
                    name={expandedBucket === bucket ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color="#6B7280"
                  />
                </TouchableOpacity>

                {expandedBucket === bucket && (
                  <View className="mt-3 pl-5">
                    {items.map((cat) => (
                      <View key={cat.id} className="flex-row items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800">
                        <ThemedText variant="caption" className="text-gray-700 dark:text-gray-300">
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
            <View className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex-row justify-between items-center">
              <View className="flex-row items-center">
                <View className="w-3 h-3 rounded-full mr-2 bg-gray-400" />
                <ThemedText variant="caption" className="text-gray-500">
                  Belum Terkategori
                </ThemedText>
              </View>
              <ThemedText variant="caption" className="font-semibold text-gray-500">
                {formatCurrency(breakdown.uncategorized)}
              </ThemedText>
            </View>
          )}

          {/* Savings (positive balance after expenses) */}
          {breakdown.savings > 0 && (
            <View className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex-row justify-between items-center">
              <View className="flex-row items-center">
                <View className="w-3 h-3 rounded-full mr-2 bg-green-500" />
                <ThemedText variant="body" className="font-semibold text-green-600 dark:text-green-400">
                  Savings
                </ThemedText>
              </View>
              <ThemedText variant="body" className="font-semibold text-green-600 dark:text-green-400">
                {formatCurrency(breakdown.savings)}
              </ThemedText>
            </View>
          )}

          {/* Negative savings warning */}
          {breakdown.savings < 0 && (
            <View className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex-row justify-between items-center">
              <View className="flex-row items-center">
                <View className="w-3 h-3 rounded-full mr-2 bg-red-500" />
                <ThemedText variant="caption" className="text-red-600 dark:text-red-400">
                  Defisit (Expense &gt; Income)
                </ThemedText>
              </View>
              <ThemedText variant="caption" className="font-semibold text-red-600 dark:text-red-400">
                {formatCurrency(Math.abs(breakdown.savings))}
              </ThemedText>
            </View>
          )}
        </View>
      )}
    </Screen>
  );
}
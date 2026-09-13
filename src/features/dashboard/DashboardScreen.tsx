import { View, ScrollView, TouchableOpacity, Alert, useWindowDimensions } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import { useDebtRepository } from '@/src/db/repositories/debtRepository';
import type { Account } from '@/src/db/schema';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { DonutChart } from '@/src/components/charts/DonutChart';
import { BarChartComponent } from '@/src/components/charts/BarChart';
import { formatCurrency, getMonthStartISO, getMonthEndISO } from '@/src/utils/formatters';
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
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  const [netWorth, setNetWorth] = useState(0);
  const [liquidBalance, setLiquidBalance] = useState(0);
  const [healthStatus, setHealthStatus] = useState<HealthStatus>('warning');
  const [savingsRate, setSavingsRate] = useState(0);
  const [emergencyRunway, setEmergencyRunway] = useState(0);
  const [debtRatio, setDebtRatio] = useState(0);
  const [expenseByCategory, setExpenseByCategory] = useState<Record<string, number>>({});
  const [pendingPurification, setPendingPurification] = useState(0);
  const [loading, setLoading] = useState(true);

  const { width } = useWindowDimensions();
  const chartWidth = width - 64; // Account for padding

  const accRepo = useAccountRepository();
  const txRepo = useTransactionRepository();
  const debtRepo = useDebtRepository();

  const loadDashboard = async () => {
    try {
      const [accs, income, expense, pending] = await Promise.all([
        accRepo.getAllAccounts(),
        txRepo.getTotalByType('income', getMonthStartISO(), getMonthEndISO()),
        txRepo.getTotalByType('expense', getMonthStartISO(), getMonthEndISO()),
        txRepo.getPendingPurification(),
      ]);

      setAccounts(accs);
      setTotalIncome(income);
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

      const txs = await txRepo.getTransactionsByDateRange(getMonthStartISO(), getMonthEndISO());
      const expenseTxs = txs.filter((t) => t.type === 'expense' && !isPurifikasiTx(t));
      const categoryMap: Record<string, number> = {};
      expenseTxs.forEach((tx) => {
        categoryMap[tx.category] = (categoryMap[tx.category] || 0) + tx.amount;
      });
      setExpenseByCategory(categoryMap);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [])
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

  const donutData = Object.entries(expenseByCategory).map(([cat, amt], idx) => ({
    value: (amt / totalExpense) * 100,
    color: ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899'][idx % 6],
    label: cat,
  }));

  const barData = [
    { value: totalIncome, label: 'Income', frontColor: '#10B981' },
    { value: totalExpense, label: 'Expense', frontColor: '#EF4444' },
  ];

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

      {/* Income vs Expense Chart */}
      <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-4">
        <ThemedText variant="subtitle" className="mb-3">
          This Month
        </ThemedText>
        <View style={{ width: chartWidth }}>
          <BarChartComponent data={barData} maxValue={Math.max(totalIncome, totalExpense) * 1.2} width={chartWidth} />
        </View>
      </View>

      {/* Expense Breakdown */}
      {totalExpense > 0 && donutData.length > 0 && (
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-4">
          <ThemedText variant="subtitle" className="mb-3">
            Expense Breakdown
          </ThemedText>
          <DonutChart
            data={donutData}
            centerLabel="Total"
            centerValue={formatCurrency(totalExpense)}
          />
        </View>
      )}

      <TouchableOpacity
        onPress={loadDashboard}
        className="bg-blue-600 py-3 rounded-lg items-center mb-4"
      >
        <ThemedText className="text-white font-semibold">Refresh Data</ThemedText>
      </TouchableOpacity>
    </Screen>
  );
}
import { useMemo } from 'react';
import { useColorScheme, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { monthRange, formatMonthYear } from '@/src/lib/date';
import { formatMoney } from '@/src/lib/money';
import { buildBreakdown, type BucketBreakdown } from '@/src/lib/breakdown';
import {
  calculateDebtServiceRatio,
  calculateEmergencyRunway,
  calculateOverallHealthStatus,
  calculateSavingsRate,
  debtServiceRatioStatus,
  emergencyRunwayStatus,
  savingsRateStatus,
  type MetricStatus,
} from '@/src/lib/calculations';
import {
  AppText,
  Card,
  DataState,
  EmptyState,
  ProgressBar,
  Screen,
  SectionHeader,
} from '@/src/ui';
import { DonutChart } from './DonutChart';

type DashboardData = {
  accountCount: number;
  hasActivity: boolean;
  netWorth: number;
  liquid: number;
  income: number;
  expense: number;
  pendingPurification: number;
  savingsRate: number;
  runway: number;
  debtRatio: number;
  health: ReturnType<typeof calculateOverallHealthStatus>;
  breakdown: BucketBreakdown;
};

const EMPTY_BREAKDOWN: BucketBreakdown = {
  needs: [],
  wants: [],
  needsTotal: 0,
  wantsTotal: 0,
  savings: 0,
  uncategorized: 0,
  grandTotal: 0,
};

const HEALTH_LABEL = {
  healthy: 'Sehat',
  warning: 'Perlu perhatian',
  critical: 'Bahaya',
} as const;

const HEALTH_NOTE = {
  healthy: 'Kondisi baik',
  warning: 'Perlu perhatian',
  critical: 'Butuh tindakan',
} as const;

const METRIC_TONE: Record<MetricStatus, 'accent' | 'warning' | 'danger'> = {
  good: 'accent',
  warning: 'warning',
  critical: 'danger',
};

function statusText(status: MetricStatus): string {
  if (status === 'good') return 'Aman';
  if (status === 'warning') return 'Waspada';
  return 'Kritis';
}

export default function DashboardScreen() {
  const services = useServices();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const range = useMemo(() => monthRange(0), []);

  const { data, loading, error, reload } = useAsyncData<DashboardData>(
    async () => {
      const [snapshot, expenses, categories] = await Promise.all([
        services.dashboard.getSnapshot(range.start, range.end),
        services.dashboard.expenseByCategory(range.start, range.end),
        services.categories.list('expense'),
      ]);

      const savingsRate = calculateSavingsRate(snapshot.totalIncome, snapshot.totalExpense);
      const runway = calculateEmergencyRunway(snapshot.liquidBalance, snapshot.totalExpense);
      const debtRatio = calculateDebtServiceRatio(
        snapshot.monthlyDebtPayment,
        snapshot.totalIncome
      );

      return {
        accountCount: snapshot.accountCount,
        hasActivity: snapshot.totalIncome > 0 || snapshot.totalExpense > 0,
        netWorth: snapshot.netWorth,
        liquid: snapshot.liquidBalance,
        income: snapshot.totalIncome,
        expense: snapshot.totalExpense,
        pendingPurification: snapshot.pendingPurification,
        savingsRate,
        runway,
        debtRatio,
        health: calculateOverallHealthStatus(
          savingsRateStatus(savingsRate),
          emergencyRunwayStatus(runway),
          debtServiceRatioStatus(debtRatio),
          runway,
          debtRatio
        ),
        breakdown: buildBreakdown(
          expenses.map((expense) => ({
            amount: expense.amount,
            categoryId: expense.categoryId,
            categoryName: null,
            bucket: expense.bucket,
          })),
          categories.map((category) => ({
            id: category.id,
            name: category.name,
            bucket: category.bucket,
          })),
          snapshot.totalIncome
        ),
      };
    },
    {
      accountCount: 0,
      hasActivity: false,
      netWorth: 0,
      liquid: 0,
      income: 0,
      expense: 0,
      pendingPurification: 0,
      savingsRate: 0,
      runway: 0,
      debtRatio: 0,
      health: 'warning',
      breakdown: EMPTY_BREAKDOWN,
    },
    [services, range.start, range.end]
  );

  useReloadOnFocus(reload);

  const donut = useMemo(() => {
    // The donut shows where the expense money went, so it is based on expenses
    // only. Savings is the leftover and belongs in the list below, not a slice
    // that would shrink every category's share.
    const { needsTotal, wantsTotal, uncategorized } = data.breakdown;
    const basis = needsTotal + wantsTotal + uncategorized;
    if (basis === 0) return [];

    const slices = [];
    if (needsTotal > 0) {
      slices.push({ value: (needsTotal / basis) * 100, color: '#0F766E', label: 'Kebutuhan' });
    }
    if (wantsTotal > 0) {
      slices.push({ value: (wantsTotal / basis) * 100, color: '#B54708', label: 'Keinginan' });
    }
    if (uncategorized > 0) {
      slices.push({ value: (uncategorized / basis) * 100, color: '#6B6F76', label: 'Belum terkategori' });
    }
    return slices;
  }, [data.breakdown]);

  const metrics = data.hasActivity
    ? [
        {
          label: 'Rasio tabungan',
          value: `${data.savingsRate.toFixed(1)}%`,
          status: savingsRateStatus(data.savingsRate),
          progress: Math.min(Math.max(data.savingsRate, 0), 100),
          hint: 'Ideal di atas 20%',
        },
        {
          label: 'Dana darurat',
          value: `${data.runway.toFixed(1)} bulan`,
          status: emergencyRunwayStatus(data.runway),
          progress: Math.min((data.runway / 6) * 100, 100),
          hint: 'Ideal minimal 6 bulan',
        },
        {
          label: 'Rasio cicilan',
          value: `${data.debtRatio.toFixed(1)}%`,
          status: debtServiceRatioStatus(data.debtRatio),
          progress: Math.min(Math.max(data.debtRatio, 0), 100),
          hint: 'Aman di bawah 30%',
        },
      ]
    : [
        {
          label: 'Rasio tabungan',
          value: '—',
          status: 'good' as MetricStatus,
          progress: 0,
          hint: 'Muncul setelah ada pemasukan bulan ini.',
        },
        {
          label: 'Dana darurat',
          value: '—',
          status: 'good' as MetricStatus,
          progress: 0,
          hint: 'Muncul setelah ada pengeluaran bulan ini.',
        },
        {
          label: 'Rasio cicilan',
          value: '—',
          status: 'good' as MetricStatus,
          progress: 0,
          hint: 'Muncul setelah ada pembayaran utang.',
        },
      ];

  if (!loading && !error && data.accountCount === 0) {
    return (
      <Screen scroll scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 32 } }}>
        <AppText variant="caption" tone="muted">
          {formatMonthYear(range.year, range.month)}
        </AppText>
        <AppText variant="display" className="mb-4">
          Ringkasan
        </AppText>
        <EmptyState
          title="Mulai dari satu akun"
          hint="Tambahkan dompet atau rekening, lalu catat transaksi pertama. Ringkasan keuangan muncul setelah ada data."
          actionLabel="Tambah akun"
          onAction={() => router.push('/accounts/create')}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 32 } }}>
      <View className="flex-row items-baseline justify-between mb-4">
        <View>
          <AppText variant="caption" tone="muted">
            {formatMonthYear(range.year, range.month)}
          </AppText>
          <AppText variant="display">Ringkasan</AppText>
        </View>
      </View>

      <DataState
        loading={loading}
        error={error}
        empty={false}
        onRetry={reload}
        emptyTitle=""
      >
        <Card className="mb-4">
          <View className="flex-row items-center justify-between">
            <View>
              <AppText variant="caption" tone="muted">
                Status keuangan
              </AppText>
              <AppText variant="title">
                {data.hasActivity ? HEALTH_LABEL[data.health] : 'Belum ada data'}
              </AppText>
            </View>
            <View
              className={`px-3 py-1.5 rounded-control ${
                !data.hasActivity
                  ? 'bg-canvas-light dark:bg-canvas-dark'
                  : data.health === 'healthy'
                    ? 'bg-accent-soft-light dark:bg-accent-soft-dark'
                    : data.health === 'warning'
                      ? 'bg-warning-soft-light dark:bg-warning-soft-dark'
                      : 'bg-danger-soft-light dark:bg-danger-soft-dark'
              }`}
            >
              <AppText
                variant="caption"
                tone={
                  !data.hasActivity
                    ? 'muted'
                    : data.health === 'healthy'
                      ? 'accent'
                      : data.health === 'warning'
                        ? 'warning'
                        : 'danger'
                }
              >
                {data.hasActivity ? HEALTH_NOTE[data.health] : 'Catat transaksi'}
              </AppText>
            </View>
          </View>

          <View className="flex-row gap-3 mt-4">
            <View className="flex-1">
              <AppText variant="caption" tone="muted">
                Kekayaan bersih
              </AppText>
              <AppText variant="subtitle" money>
                {formatMoney(data.netWorth)}
              </AppText>
            </View>
            <View className="flex-1">
              <AppText variant="caption" tone="muted">
                Aset likuid
              </AppText>
              <AppText variant="subtitle" money>
                {formatMoney(data.liquid)}
              </AppText>
            </View>
          </View>
        </Card>

        {data.pendingPurification > 0 && (
          <Card className="mb-4 border-warning-light dark:border-warning-dark">
            <AppText variant="caption" tone="warning" className="font-semibold">
              Bunga belum dibersihkan
            </AppText>
            <AppText variant="subtitle" money className="mt-1">
              {formatMoney(data.pendingPurification)}
            </AppText>
            <AppText variant="caption" tone="muted" className="mt-1">
              Salurkan ke kemaslahatan umum, tanpa niat pahala.
            </AppText>
          </Card>
        )}

        <SectionHeader title="Metrik kunci" hint="Dihitung dari transaksi bulan berjalan." />
        <Card className="mb-4">
          {metrics.map((metric, index) => (
            <View key={metric.label} className={index > 0 ? 'mt-4' : ''}>
              <View className="flex-row justify-between items-baseline mb-1">
                <AppText variant="caption">{metric.label}</AppText>
                <View className="flex-row items-center gap-2">
                  <AppText variant="caption" tone="muted">
                    {data.hasActivity ? statusText(metric.status) : 'Belum ada data'}
                  </AppText>
                  <AppText variant="caption" className="font-semibold" money>
                    {metric.value}
                  </AppText>
                </View>
              </View>
              <ProgressBar progress={metric.progress} tone={METRIC_TONE[metric.status]} />
              <AppText variant="caption" tone="muted" className="mt-1">
                {metric.hint}
              </AppText>
            </View>
          ))}
        </Card>

        <SectionHeader title="Pengeluaran" hint="Kebutuhan, keinginan, dan sisa bulan ini." />
        <Card>
          <DonutChart
            data={donut}
            centerLabel="Total"
            centerValue={formatMoney(data.expense)}
            innerCircleColor={colorScheme === 'dark' ? '#1A1B1A' : '#FFFFFF'}
          />
          {data.breakdown.needsTotal > 0 && (
            <View className="mt-4 pt-3 border-t border-hairline-light dark:border-hairline-dark">
              <View className="flex-row justify-between">
                <AppText variant="body">Kebutuhan</AppText>
                <AppText variant="body" money>
                  {formatMoney(data.breakdown.needsTotal)}
                </AppText>
              </View>
            </View>
          )}
          {data.breakdown.wantsTotal > 0 && (
            <View className="mt-2">
              <View className="flex-row justify-between">
                <AppText variant="body">Keinginan</AppText>
                <AppText variant="body" money>
                  {formatMoney(data.breakdown.wantsTotal)}
                </AppText>
              </View>
            </View>
          )}
          <View className="mt-3 pt-3 border-t border-hairline-light dark:border-hairline-dark">
            <View className="flex-row justify-between">
              <AppText variant="body" className="font-semibold">
                {data.breakdown.savings >= 0 ? 'Sisa' : 'Defisit'}
              </AppText>
              <AppText
                variant="body"
                tone={data.breakdown.savings >= 0 ? 'accent' : 'danger'}
                className="font-semibold"
                money
              >
                {formatMoney(Math.abs(data.breakdown.savings))}
              </AppText>
            </View>
          </View>
        </Card>
      </DataState>
    </Screen>
  );
}

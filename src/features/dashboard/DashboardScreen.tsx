import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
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
  Badge,
  Card,
  DataState,
  EmptyState,
  HeroCard,
  ListGroup,
  ListRow,
  PageHeader,
  ProgressBar,
  Screen,
  SectionHeader,
  useThemeColors,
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

type QuickActionProps = {
  label: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  tileClass: string;
  iconColor: string;
  accessibilityLabel: string;
  onPress: () => void;
};

function QuickAction({
  label,
  icon,
  tileClass,
  iconColor,
  accessibilityLabel,
  onPress,
}: QuickActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className="flex-1 items-center justify-center rounded-card bg-surface-light dark:bg-surface-dark py-3 active:opacity-70"
    >
      <View className={`w-10 h-10 rounded-full items-center justify-center ${tileClass}`}>
        <Feather name={icon} size={18} color={iconColor} />
      </View>
      <AppText variant="caption" className="font-medium mt-2">
        {label}
      </AppText>
    </Pressable>
  );
}

export default function DashboardScreen() {
  const services = useServices();
  const router = useRouter();
  const colors = useThemeColors();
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
    const { needsTotal, wantsTotal, uncategorized } = data.breakdown;
    const basis = needsTotal + wantsTotal + uncategorized;
    if (basis === 0) return [];

    const slices = [];
    if (needsTotal > 0) {
      slices.push({ value: (needsTotal / basis) * 100, color: colors.accent, label: 'Kebutuhan' });
    }
    if (wantsTotal > 0) {
      slices.push({ value: (wantsTotal / basis) * 100, color: colors.warning, label: 'Keinginan' });
    }
    if (uncategorized > 0) {
      slices.push({ value: (uncategorized / basis) * 100, color: colors.muted, label: 'Belum terkategori' });
    }
    return slices;
  }, [data.breakdown, colors]);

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
        <PageHeader title="Ringkasan" overline={formatMonthYear(range.year, range.month)} />
        <EmptyState
          icon="credit-card"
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
      <PageHeader title="Ringkasan" overline={formatMonthYear(range.year, range.month)} />

      <DataState
        loading={loading}
        error={error}
        empty={false}
        onRetry={reload}
        emptyTitle=""
      >
        <HeroCard className="mb-4">
          <View className="flex-row items-center justify-between">
            <AppText variant="caption" tone="heroMuted">
              Kekayaan bersih
            </AppText>
            <View className="px-3 py-1 rounded-chip bg-hero-line-light dark:bg-hero-line-dark">
              <AppText
                variant="label"
                tone={
                  !data.hasActivity
                    ? 'heroMuted'
                    : data.health === 'healthy'
                      ? 'heroSuccess'
                      : data.health === 'warning'
                        ? 'heroAccent'
                        : 'heroDanger'
                }
              >
                {data.hasActivity ? HEALTH_NOTE[data.health] : 'Catat transaksi'}
              </AppText>
            </View>
          </View>

          <AppText variant="display" tone="hero" money className="mt-2">
            {formatMoney(data.netWorth)}
          </AppText>

          <View className="h-px bg-hero-line-light dark:bg-hero-line-dark my-4" />

          <View className="flex-row gap-3">
            <View className="flex-1">
              <AppText variant="caption" tone="heroMuted">
                Aset likuid
              </AppText>
              <AppText variant="subtitle" tone="hero" money className="mt-0.5">
                {formatMoney(data.liquid)}
              </AppText>
            </View>
            <View className="flex-1">
              <AppText variant="caption" tone="heroMuted">
                Status keuangan
              </AppText>
              <AppText
                variant="subtitle"
                tone={
                  !data.hasActivity
                    ? 'hero'
                    : data.health === 'healthy'
                      ? 'heroSuccess'
                      : data.health === 'warning'
                        ? 'heroAccent'
                        : 'heroDanger'
                }
                className="mt-0.5"
              >
                {data.hasActivity ? HEALTH_LABEL[data.health] : 'Belum ada data'}
              </AppText>
            </View>
          </View>
        </HeroCard>

        <View className="flex-row gap-2 mb-4">
          <QuickAction
            label="Pengeluaran"
            icon="arrow-up-right"
            tileClass="bg-danger-soft-light dark:bg-danger-soft-dark"
            iconColor={colors.danger}
            accessibilityLabel="Catat pengeluaran"
            onPress={() => router.push({ pathname: '/record', params: { mode: 'expense' } })}
          />
          <QuickAction
            label="Pemasukan"
            icon="arrow-down-left"
            tileClass="bg-success-soft-light dark:bg-success-soft-dark"
            iconColor={colors.success}
            accessibilityLabel="Catat pemasukan"
            onPress={() => router.push({ pathname: '/record', params: { mode: 'income' } })}
          />
          <QuickAction
            label="Transfer"
            icon="repeat"
            tileClass="bg-accent-soft-light dark:bg-accent-soft-dark"
            iconColor={colors.accent}
            accessibilityLabel="Catat transfer"
            onPress={() => router.push({ pathname: '/record', params: { mode: 'transfer' } })}
          />
        </View>

        <SectionHeader title="Arus kas" hint="Bulan berjalan." />
        <View className="flex-row gap-2 mb-5">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lihat transaksi pemasukan"
            onPress={() => router.push('/transactions')}
            className="flex-1 rounded-card bg-surface-light dark:bg-surface-dark px-4 py-3 active:opacity-70"
          >
            <AppText variant="caption" tone="muted">
              Masuk
            </AppText>
            <AppText variant="subtitle" tone="success" money className="mt-0.5">
              {formatMoney(data.income)}
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lihat transaksi pengeluaran"
            onPress={() => router.push('/transactions')}
            className="flex-1 rounded-card bg-surface-light dark:bg-surface-dark px-4 py-3 active:opacity-70"
          >
            <AppText variant="caption" tone="muted">
              Keluar
            </AppText>
            <AppText variant="subtitle" tone="danger" money className="mt-0.5">
              {formatMoney(data.expense)}
            </AppText>
          </Pressable>
        </View>

        {data.pendingPurification > 0 && (
          <Card className="mb-5 border-2 border-warning-light dark:border-warning-dark">
            <View className="flex-row items-center justify-between">
              <AppText variant="caption" tone="warning" className="font-semibold">
                Bunga belum dibersihkan
              </AppText>
              <Badge label="Non-halal" tone="warning" />
            </View>
            <AppText variant="title" money className="mt-1">
              {formatMoney(data.pendingPurification)}
            </AppText>
            <AppText variant="caption" tone="muted" className="mt-1">
              Salurkan ke kemaslahatan umum, tanpa niat pahala.
            </AppText>
          </Card>
        )}

        <SectionHeader title="Metrik kunci" hint="Dihitung dari transaksi bulan berjalan." />
        <ListGroup className="mb-5">
          {metrics.map((metric, index) => (
            <View
              key={metric.label}
              className={`px-4 py-3 ${
                index > 0 ? 'border-t border-hairline-light dark:border-hairline-dark' : ''
              }`}
            >
              <View className="flex-row justify-between items-baseline mb-2">
                <AppText variant="body" className="font-medium">
                  {metric.label}
                </AppText>
                <View className="flex-row items-center gap-2">
                  <AppText variant="caption" tone="muted">
                    {data.hasActivity ? statusText(metric.status) : 'Belum ada data'}
                  </AppText>
                  <AppText variant="body" className="font-semibold" money>
                    {metric.value}
                  </AppText>
                </View>
              </View>
              <ProgressBar progress={metric.progress} tone={METRIC_TONE[metric.status]} />
              <AppText variant="caption" tone="muted" className="mt-1.5">
                {metric.hint}
              </AppText>
            </View>
          ))}
        </ListGroup>

        <SectionHeader title="Pengeluaran" hint="Kebutuhan, keinginan, dan sisa bulan ini." />
        <Card className="mb-3">
          <DonutChart
            data={donut}
            centerLabel="Total"
            centerValue={formatMoney(data.expense)}
            innerCircleColor={colors.surface}
          />
        </Card>

        <ListGroup>
          {data.breakdown.needsTotal > 0 && (
            <ListRow
              title="Kebutuhan"
              divider
              trailing={
                <AppText variant="body" money className="font-medium">
                  {formatMoney(data.breakdown.needsTotal)}
                </AppText>
              }
            />
          )}
          {data.breakdown.wantsTotal > 0 && (
            <ListRow
              title="Keinginan"
              divider
              trailing={
                <AppText variant="body" money className="font-medium">
                  {formatMoney(data.breakdown.wantsTotal)}
                </AppText>
              }
            />
          )}
          <ListRow
            title={data.breakdown.savings >= 0 ? 'Sisa' : 'Defisit'}
            trailing={
              <AppText
                variant="body"
                tone={data.breakdown.savings >= 0 ? 'success' : 'danger'}
                className="font-semibold"
                money
              >
                {formatMoney(Math.abs(data.breakdown.savings))}
              </AppText>
            }
          />
        </ListGroup>
      </DataState>
    </Screen>
  );
}

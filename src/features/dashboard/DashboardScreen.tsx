import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { formatMonthYear, dayOfMonth, daysInMonth, todayISO } from '@/src/lib/date';
import { formatMoney } from '@/src/lib/money';
import { buildBreakdown, type BucketBreakdown } from '@/src/lib/breakdown';
import { calculateForecast, calculateMomDelta, type MonthlyTrendPoint } from '@/src/lib/analytics';
import { sumRecurringBetween, type DueItem } from '@/src/lib/recurring';
import { errorMessage } from '@/src/data/services/errors';
import type { BudgetWithActual } from '@/src/lib/budgeting';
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
  BudgetBar,
  Button,
  Card,
  DataState,
  EmptyState,
  GlassSurface,
  HeroCard,
  ListGroup,
  ListRow,
  PageHeader,
  ProgressBar,
  Screen,
  SectionHeader,
  StatTile,
  notify,
  useThemeColors,
} from '@/src/ui';
import { DonutChart } from './DonutChart';

type DashboardData = {
  year: number;
  monthIndex: number;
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
  budgets: BudgetWithActual[];
  dueItems: DueItem[];
  series: MonthlyTrendPoint[];
  forecast: ReturnType<typeof calculateForecast>;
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

const EMPTY_FORECAST = calculateForecast({
  liquidBalance: 0,
  avgDailyExpense: 0,
  daysRemaining: 0,
  remainingIncome: 0,
  remainingExpense: 0,
});

const EMPTY_DATA: DashboardData = {
  year: new Date().getFullYear(),
  monthIndex: new Date().getMonth(),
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
  budgets: [],
  dueItems: [],
  series: [],
  forecast: EMPTY_FORECAST,
};

const HEALTH_LABEL = {
  healthy: 'Sehat',
  warning: 'Perlu perhatian',
  critical: 'Kritis',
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

function momText(delta: number, suffix = '%'): { text: string; tone: 'success' | 'danger' | 'muted' } {
  if (Math.abs(delta) < 0.05) return { text: `Stabil vs bulan lalu`, tone: 'muted' };
  const arrow = delta > 0 ? '▲' : '▼';
  const tone = delta > 0 ? 'success' : 'danger';
  return { text: `${arrow} ${Math.abs(delta).toFixed(1)}${suffix} vs bulan lalu`, tone };
}

type QuickActionProps = {
  label: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  tileClass: string;
  iconColor: string;
  accessibilityLabel: string;
  onPress: () => void;
};

function QuickAction({ label, icon, tileClass, iconColor, accessibilityLabel, onPress }: QuickActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className="flex-1 active:opacity-70"
    >
      <GlassSurface className="items-center justify-center py-3">
        <View className={`w-9 h-9 rounded-full items-center justify-center ${tileClass}`}>
          <Feather name={icon} size={17} color={iconColor} />
        </View>
        <AppText variant="caption" className="font-medium mt-2">
          {label}
        </AppText>
      </GlassSurface>
    </Pressable>
  );
}

export default function DashboardScreen() {
  const services = useServices();
  const router = useRouter();
  const colors = useThemeColors();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const { data, loading, error, reload } = useAsyncData<DashboardData>(
    async () => {
      // Resolve "now" inside the loader so a day/month rollover refreshes on focus.
      const now = new Date();
      const year = now.getFullYear();
      const monthIndex = now.getMonth();
      const month = monthIndex + 1;
      const range = {
        start: `${year}-${String(month).padStart(2, '0')}-01`,
        end: `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth(year, monthIndex)).padStart(2, '0')}`,
      };
      const today = todayISO();
      const [snapshot, expenses, categories, budgetStatus, dueItems, series, activeRules, expenseToDate] =
        await Promise.all([
          services.dashboard.getSnapshot(range.start, range.end),
          services.dashboard.expenseByCategory(range.start, range.end),
          services.categories.list('expense'),
          services.budgetService.getStatus(year, month),
          services.recurringService.dueSoon(today),
          services.reportService.monthlySeries(6),
          services.recurringService.listActive(),
          services.dashboard.expenseBetween(range.start, today),
        ]);

      const savingsRate = calculateSavingsRate(snapshot.totalIncome, snapshot.totalExpense);
      const runway = calculateEmergencyRunway(snapshot.liquidBalance, snapshot.totalExpense);
      const debtRatio = calculateDebtServiceRatio(snapshot.monthlyDebtPayment, snapshot.totalIncome);

      const elapsed = Math.max(1, dayOfMonth(today));
      const totalDays = daysInMonth(year, monthIndex);
      const remainingDays = Math.max(0, totalDays - elapsed);
      const avgDailyExpense = expenseToDate / elapsed;
      const recurringRest = sumRecurringBetween(activeRules, today, range.end);

      return {
        year,
        monthIndex,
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
        budgets: budgetStatus.budgets.slice(0, 3),
        dueItems,
        series,
        forecast: calculateForecast({
          liquidBalance: snapshot.liquidBalance,
          avgDailyExpense,
          daysRemaining: remainingDays,
          remainingIncome: recurringRest.income,
          remainingExpense: recurringRest.expense,
        }),
      };
    },
    EMPTY_DATA,
    [services]
  );

  useReloadOnFocus(reload);

  const year = data.year;
  const monthIndex = data.monthIndex;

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

  const previous = data.series.length >= 2 ? data.series[data.series.length - 2] : null;
  const previousSavingsRate = previous
    ? previous.income > 0
      ? ((previous.income - previous.expense) / previous.income) * 100
      : 0
    : 0;
  const savingsMom = calculateMomDelta(data.savingsRate, previousSavingsRate);
  const savingsDelta = momText(savingsMom.diff);

  const handleDueAction = async (item: DueItem) => {
    if (item.source === 'debt') {
      router.push({ pathname: '/debts', params: { pay: item.id } });
      return;
    }
    setBusyKey(item.key);
    try {
      await services.recurringService.recordNow(item.id, todayISO());
      notify('Tercatat', `${item.title} sudah dicatat.`);
      reload();
    } catch (cause) {
      notify('Gagal mencatat', errorMessage(cause, 'Transaksi tidak tersimpan.'));
    } finally {
      setBusyKey(null);
    }
  };

  const metrics = data.hasActivity
    ? [
        {
          label: 'Rasio tabungan',
          value: `${data.savingsRate.toFixed(1)}%`,
          status: savingsRateStatus(data.savingsRate),
          progress: Math.min(Math.max(data.savingsRate, 0), 100),
          hint: 'Ideal di atas 20%',
          delta: previous ? savingsDelta : null,
        },
        {
          label: 'Dana darurat',
          value: `${data.runway.toFixed(1)} bulan`,
          status: emergencyRunwayStatus(data.runway),
          progress: Math.min((data.runway / 6) * 100, 100),
          hint: 'Ideal minimal 6 bulan',
          delta: null,
        },
        {
          label: 'Rasio cicilan',
          value: `${data.debtRatio.toFixed(1)}%`,
          status: debtServiceRatioStatus(data.debtRatio),
          progress: Math.min(Math.max(data.debtRatio, 0), 100),
          hint: 'Aman di bawah 30%',
          delta: null,
        },
      ]
    : [
        {
          label: 'Rasio tabungan',
          value: '—',
          status: 'good' as MetricStatus,
          progress: 0,
          hint: 'Muncul setelah ada pemasukan bulan ini.',
          delta: null,
        },
        {
          label: 'Dana darurat',
          value: '—',
          status: 'good' as MetricStatus,
          progress: 0,
          hint: 'Muncul setelah ada pengeluaran bulan ini.',
          delta: null,
        },
        {
          label: 'Rasio cicilan',
          value: '—',
          status: 'good' as MetricStatus,
          progress: 0,
          hint: 'Muncul setelah ada pembayaran utang.',
          delta: null,
        },
      ];

  if (!loading && !error && data.accountCount === 0) {
    return (
      <Screen scroll scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 112 } }}>
        <PageHeader title="Beranda" overline={formatMonthYear(year, monthIndex)} />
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

  const forecastPositive = data.forecast.projectedBalance >= data.forecast.currentLiquid;

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 112 } }}>
      <PageHeader title="Beranda" overline={formatMonthYear(year, monthIndex)} />

      <DataState loading={loading} error={error} empty={false} onRetry={reload} emptyTitle="">
        <HeroCard className="mb-4">
          <View className="flex-row items-center justify-between">
            <AppText variant="caption" tone="heroMuted">
              Kekayaan bersih
            </AppText>
            <View className="px-2.5 py-0.5 rounded-chip bg-hero-line-light dark:bg-hero-line-dark">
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
                {data.hasActivity ? HEALTH_LABEL[data.health] : 'Catat transaksi'}
              </AppText>
            </View>
          </View>

          <AppText variant="display" tone="hero" money className="mt-1.5">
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
                Proyeksi akhir bulan
              </AppText>
              <AppText
                variant="subtitle"
                tone={forecastPositive ? 'heroSuccess' : 'heroDanger'}
                money
                className="mt-0.5"
              >
                {formatMoney(data.forecast.projectedBalance)}
              </AppText>
            </View>
          </View>
        </HeroCard>

        <View className="flex-row gap-2 mb-5">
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

        {data.dueItems.length > 0 && (
          <>
            <SectionHeader title="Jatuh tempo" hint="Dalam 7 hari ke depan." />
            <ListGroup className="mb-5">
              {data.dueItems.slice(0, 4).map((item, index) => (
                <ListRow
                  key={item.key}
                  title={item.title}
                  subtitle={`${item.subtitle} · ${
                    item.overdue
                      ? 'Terlambat'
                      : item.daysLeft === 0
                        ? 'Hari ini'
                        : `${item.daysLeft} hari lagi`
                  }`}
                  icon={item.kind === 'income' ? 'arrow-down-left' : 'clock'}
                  iconColor={item.overdue ? colors.danger : colors.warning}
                  divider={index < Math.min(data.dueItems.length, 4) - 1}
                  trailing={
                    <View className="flex-row items-center gap-2">
                      <AppText
                        variant="caption"
                        tone={item.kind === 'income' ? 'success' : 'default'}
                        money
                        className="font-semibold"
                      >
                        {formatMoney(item.amount)}
                      </AppText>
                      <Button
                        title={busyKey === item.key ? '...' : 'Catat'}
                        size="sm"
                        variant="secondary"
                        onPress={() => void handleDueAction(item)}
                        loading={busyKey === item.key}
                      />
                    </View>
                  }
                />
              ))}
            </ListGroup>
          </>
        )}

        <SectionHeader title="Arus kas" hint="Bulan berjalan dan proyeksi akhir bulan." />
        <View className="flex-row gap-2 mb-2">
          <StatTile label="Masuk" value={formatMoney(data.income)} money />
          <StatTile label="Keluar" value={formatMoney(data.expense)} money />
        </View>
        <Card className="mb-5">
          <View className="flex-row items-center justify-between">
            <AppText variant="caption" tone="muted">
              Proyeksi saldo likuid akhir bulan
            </AppText>
            <Badge
              label={forecastPositive ? 'Surplus' : 'Defisit'}
              tone={forecastPositive ? 'success' : 'danger'}
            />
          </View>
          <AppText variant="title" money className="mt-1">
            {formatMoney(data.forecast.projectedBalance)}
          </AppText>
          <View className="mt-3 gap-1.5">
            <View className="flex-row justify-between">
              <AppText variant="caption" tone="muted">
                Saldo likuid saat ini
              </AppText>
              <AppText variant="caption" money>
                {formatMoney(data.forecast.currentLiquid)}
              </AppText>
            </View>
            <View className="flex-row justify-between">
              <AppText variant="caption" tone="muted">
                Sisa pemasukan rutin
              </AppText>
              <AppText variant="caption" tone="success" money>
                +{formatMoney(data.forecast.projectedIncome)}
              </AppText>
            </View>
            <View className="flex-row justify-between">
              <AppText variant="caption" tone="muted">
                Proyeksi pengeluaran tersisa
              </AppText>
              <AppText variant="caption" tone="danger" money>
                -{formatMoney(data.forecast.projectedExpense)}
              </AppText>
            </View>
          </View>
        </Card>

        {data.pendingPurification > 0 && (
          <Card className="mb-5 border-warning-light dark:border-warning-dark">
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

        {data.budgets.length > 0 && (
          <>
            <SectionHeader
              title="Anggaran bulan ini"
              hint="Pemakaian terhadap pagu."
              action={
                <Pressable onPress={() => router.push('/budgets')} accessibilityRole="button">
                  <AppText variant="caption" tone="accent" className="font-semibold">
                    Lihat semua
                  </AppText>
                </Pressable>
              }
            />
            <Card className="mb-5 gap-4">
              {data.budgets.map((budget) => (
                <BudgetBar
                  key={budget.id}
                  label={budget.label}
                  actual={budget.actualAmount}
                  limit={budget.limitAmount}
                  percent={budget.variance.percent}
                  status={budget.variance.status}
                />
              ))}
            </Card>
          </>
        )}

        <SectionHeader title="Skor kesehatan" hint="Dihitung dari transaksi bulan berjalan." />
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
              <View className="flex-row justify-between mt-1.5">
                <AppText variant="caption" tone="muted">
                  {metric.hint}
                </AppText>
                {metric.delta ? (
                  <AppText variant="caption" tone={metric.delta.tone} money>
                    {metric.delta.text}
                  </AppText>
                ) : null}
              </View>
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

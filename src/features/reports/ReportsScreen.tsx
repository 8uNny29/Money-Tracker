import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { formatDate, formatMonthName, monthRange, todayISO } from '@/src/lib/date';
import { formatMoney } from '@/src/lib/money';
import type { MonthlyTrendPoint } from '@/src/lib/analytics';
import type { BalanceSheet } from '@/src/data/services/reports';
import { MonthSwitcher } from '@/src/features/transactions/MonthSwitcher';
import {
  AppText,
  Badge,
  Card,
  DataState,
  HeroCard,
  ListGroup,
  ListRow,
  PageHeader,
  ProgressBar,
  Screen,
  SectionHeader,
  TrendChart,
  useThemeColors,
} from '@/src/ui';

type ReportsData = {
  sheet: BalanceSheet;
  series: MonthlyTrendPoint[];
  needs: number;
  wants: number;
  uncategorized: number;
  expenseTotal: number;
};

const EMPTY_SHEET: BalanceSheet = {
  asOf: '',
  assets: { liquid: 0, investment: 0, receivables: 0, total: 0 },
  liabilities: { debts: 0, total: 0 },
  equity: 0,
  accounts: [],
};

const EMPTY: ReportsData = {
  sheet: EMPTY_SHEET,
  series: [],
  needs: 0,
  wants: 0,
  uncategorized: 0,
  expenseTotal: 0,
};

function MoneyRow({
  label,
  value,
  bold = false,
  tone = 'default',
  divider = true,
}: {
  label: string;
  value: number;
  bold?: boolean;
  tone?: 'default' | 'success' | 'danger';
  divider?: boolean;
}) {
  return (
    <View
      className={`flex-row justify-between items-center py-2.5 ${
        divider ? 'border-b border-hairline-light dark:border-hairline-dark' : ''
      }`}
    >
      <AppText variant="body" tone={tone === 'default' ? 'default' : tone} className={bold ? 'font-semibold' : ''}>
        {label}
      </AppText>
      <AppText variant="body" tone={tone} money className={bold ? 'font-semibold' : ''}>
        {formatMoney(value)}
      </AppText>
    </View>
  );
}

export default function ReportsScreen() {
  const services = useServices();
  const router = useRouter();
  const colors = useThemeColors();
  const [monthOffset, setMonthOffset] = useState(0);
  const range = useMemo(() => monthRange(monthOffset), [monthOffset]);
  const asOf = monthOffset === 0 ? todayISO() : range.end;

  const { data, loading, error, reload } = useAsyncData<ReportsData>(
    async () => {
      const [sheet, series, bucket] = await Promise.all([
        services.reportService.balanceSheet(asOf),
        services.reportService.monthlySeries(6, {
          year: range.year,
          month: range.month + 1,
        }),
        services.reportService.needsVsWants(range.start, range.end),
      ]);
      return {
        sheet,
        series,
        needs: bucket.needs,
        wants: bucket.wants,
        uncategorized: bucket.uncategorized,
        expenseTotal: bucket.total,
      };
    },
    EMPTY,
    [services, asOf, range.start, range.end, range.year, range.month]
  );

  useReloadOnFocus(reload);

  const trendData = useMemo(
    () =>
      data.series.map((point) => ({
        label: formatMonthName(point.month),
        income: point.income,
        expense: point.expense,
      })),
    [data.series]
  );

  const latest = data.series[data.series.length - 1];
  const previous = data.series[data.series.length - 2];
  const netDelta =
    latest && previous ? latest.net - previous.net : null;
  const needsPercent = data.expenseTotal > 0 ? (data.needs / data.expenseTotal) * 100 : 0;
  const wantsPercent = data.expenseTotal > 0 ? (data.wants / data.expenseTotal) * 100 : 0;

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 112 } }}>
      <PageHeader title="Laporan" overline="Neraca & analisis" />

      <MonthSwitcher offset={monthOffset} onChange={setMonthOffset} />

      <DataState loading={loading} error={error} empty={false} onRetry={reload} emptyTitle="">
        <HeroCard className="mb-5">
          <View className="flex-row items-center justify-between">
            <AppText variant="caption" tone="heroMuted">
              Ekuitas / kekayaan bersih
            </AppText>
            <Badge label={data.sheet.equity >= 0 ? 'Positif' : 'Negatif'} tone={data.sheet.equity >= 0 ? 'success' : 'danger'} />
          </View>
          <AppText variant="display" tone="hero" money className="mt-1.5">
            {formatMoney(data.sheet.equity)}
          </AppText>
          <AppText variant="caption" tone="heroMuted" className="mt-2">
            Per {formatDate(asOf)} · Total aset dikurangi liabilitas
          </AppText>
          <View className="h-px bg-hero-line-light dark:bg-hero-line-dark my-4" />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <AppText variant="caption" tone="heroMuted">
                Total aset
              </AppText>
              <AppText variant="subtitle" tone="heroSuccess" money className="mt-0.5">
                {formatMoney(data.sheet.assets.total)}
              </AppText>
            </View>
            <View className="flex-1">
              <AppText variant="caption" tone="heroMuted">
                Total liabilitas
              </AppText>
              <AppText variant="subtitle" tone="heroDanger" money className="mt-0.5">
                {formatMoney(data.sheet.liabilities.total)}
              </AppText>
            </View>
          </View>
        </HeroCard>

        <SectionHeader title="Neraca" hint={`Posisi per ${formatDate(asOf)}`} />
        <Card className="mb-5">
          <AppText variant="label" tone="muted" className="mb-1">
            Aset
          </AppText>
          <MoneyRow label="Likuid (tunai, bank, e-wallet)" value={data.sheet.assets.liquid} />
          <MoneyRow label="Investasi" value={data.sheet.assets.investment} />
          <MoneyRow label="Piutang" value={data.sheet.assets.receivables} />
          <MoneyRow label="Total aset" value={data.sheet.assets.total} bold />

          <AppText variant="label" tone="muted" className="mt-4 mb-1">
            Liabilitas
          </AppText>
          <MoneyRow label="Sisa utang" value={data.sheet.liabilities.total} bold />

          <View className="flex-row justify-between items-center pt-3 mt-1 border-t-2 border-hairline-light dark:border-hairline-dark">
            <AppText variant="body" className="font-bold">
              Ekuitas
            </AppText>
            <AppText
              variant="subtitle"
              tone={data.sheet.equity >= 0 ? 'success' : 'danger'}
              money
              className="font-bold"
            >
              {formatMoney(data.sheet.equity)}
            </AppText>
          </View>
        </Card>

        {data.sheet.accounts.length > 0 && (
          <>
            <SectionHeader title="Rincian akun" hint="Saldo per akhir periode." />
            <ListGroup className="mb-5">
              {data.sheet.accounts.map((account, index) => (
                <ListRow
                  key={account.id}
                  title={account.name}
                  subtitle={
                    account.type === 'investment'
                      ? 'Investasi'
                      : account.type === 'cash'
                        ? 'Tunai'
                        : account.type === 'bank'
                          ? 'Bank'
                          : 'E-Wallet'
                  }
                  icon="credit-card"
                  divider={index < data.sheet.accounts.length - 1}
                  trailing={
                    <AppText variant="body" money className="font-medium">
                      {formatMoney(account.balance)}
                    </AppText>
                  }
                />
              ))}
            </ListGroup>
          </>
        )}

        <SectionHeader title="Tren 6 bulan" hint="Pemasukan dan pengeluaran per bulan." />
        <Card className="mb-5">
          <TrendChart data={trendData} />
          {latest && (
            <View className="mt-4 pt-3 border-t border-hairline-light dark:border-hairline-dark">
              <View className="flex-row justify-between">
                <AppText variant="caption" tone="muted">
                  Arus kas bersih bulan ini
                </AppText>
                <AppText
                  variant="body"
                  tone={latest.net >= 0 ? 'success' : 'danger'}
                  money
                  className="font-semibold"
                >
                  {latest.net >= 0 ? '+' : '-'}
                  {formatMoney(Math.abs(latest.net))}
                </AppText>
              </View>
              {netDelta !== null && (
                <AppText variant="caption" tone="muted" money className="mt-1">
                  {netDelta >= 0 ? 'Naik' : 'Turun'} {formatMoney(Math.abs(netDelta))} dibanding bulan
                  lalu
                </AppText>
              )}
            </View>
          )}
        </Card>

        <SectionHeader title="Kebutuhan vs keinginan" hint="Komposisi pengeluaran bulan terpilih." />
        <Card className="mb-5">
          <View className="flex-row justify-between mb-2">
            <AppText variant="body" className="font-medium">
              Kebutuhan
            </AppText>
            <View className="flex-row items-center gap-2">
              <AppText variant="caption" tone="muted" money>
                {formatMoney(data.needs)}
              </AppText>
              <AppText variant="caption" className="font-semibold" money>
                {needsPercent.toFixed(0)}%
              </AppText>
            </View>
          </View>
          <ProgressBar progress={needsPercent} tone="success" />

          <View className="flex-row justify-between mt-4 mb-2">
            <AppText variant="body" className="font-medium">
              Keinginan
            </AppText>
            <View className="flex-row items-center gap-2">
              <AppText variant="caption" tone="muted" money>
                {formatMoney(data.wants)}
              </AppText>
              <AppText variant="caption" className="font-semibold" money>
                {wantsPercent.toFixed(0)}%
              </AppText>
            </View>
          </View>
          <ProgressBar progress={wantsPercent} tone="warning" />

          {data.uncategorized > 0 && (
            <AppText variant="caption" tone="muted" money className="mt-3">
              Belum terkategori: {formatMoney(data.uncategorized)}
            </AppText>
          )}
        </Card>

        <SectionHeader title="Ekspor & cadangan" />
        <ListGroup>
          <ListRow
            title="Ekspor & backup"
            subtitle="CSV, laporan PDF, backup JSON, Google Drive"
            icon="download"
            onPress={() => router.push('/export')}
            trailing={<Feather name="chevron-right" size={18} color={colors.muted} />}
          />
        </ListGroup>
      </DataState>
    </Screen>
  );
}

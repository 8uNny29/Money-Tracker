import { View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { formatMoney } from '@/src/lib/money';
import type { BudgetWithActual } from '@/src/lib/budgeting';
import type { DueItem } from '@/src/lib/recurring';
import {
  AppText,
  BudgetBar,
  Card,
  DataState,
  ListGroup,
  ListRow,
  PageHeader,
  ProgressBar,
  Screen,
  SectionHeader,
  StatTile,
  layout,
  useThemeColors,
} from '@/src/ui';

type PlanningData = {
  budgets: BudgetWithActual[];
  totalLimit: number;
  totalActual: number;
  totalPercent: number;
  dueItems: DueItem[];
  recurringCount: number;
  targetCount: number;
  targetSaved: number;
  targetGoal: number;
  owedByMe: number;
  owedToMe: number;
};

const EMPTY: PlanningData = {
  budgets: [],
  totalLimit: 0,
  totalActual: 0,
  totalPercent: 0,
  dueItems: [],
  recurringCount: 0,
  targetCount: 0,
  targetSaved: 0,
  targetGoal: 0,
  owedByMe: 0,
  owedToMe: 0,
};

type HubItem = {
  key: string;
  title: string;
  hint: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  route: Href;
};

const ITEMS: HubItem[] = [
  {
    key: 'budgets',
    title: 'Anggaran',
    hint: 'Pagu bulanan per kategori atau kelompok',
    icon: 'pie-chart',
    route: '/budgets',
  },
  {
    key: 'recurring',
    title: 'Jadwal rutin',
    hint: 'Tagihan dan pemasukan berulang',
    icon: 'refresh-cw',
    route: '/recurring',
  },
  {
    key: 'targets',
    title: 'Target tabungan',
    hint: 'Dana darurat, pembelian, investasi',
    icon: 'target',
    route: '/targets',
  },
  {
    key: 'debts',
    title: 'Utang & piutang',
    hint: 'Catat pinjaman, cicilan, dan piutang',
    icon: 'repeat',
    route: '/debts',
  },
  {
    key: 'accounts',
    title: 'Akun',
    hint: 'Dompet, bank, e-wallet, investasi',
    icon: 'credit-card',
    route: '/accounts',
  },
  {
    key: 'categories',
    title: 'Kategori',
    hint: 'Atur sub-kategori kebutuhan dan keinginan',
    icon: 'list',
    route: '/categories',
  },
];

export default function PlanningScreen() {
  const services = useServices();
  const router = useRouter();
  const colors = useThemeColors();

  const { data, loading, error, reload } = useAsyncData<PlanningData>(
    async () => {
      // Resolve "now" inside the loader so a month rollover refreshes on focus.
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      const [status, dueItems, recurring, targets, totals] = await Promise.all([
        services.budgetService.getStatus(year, month),
        services.recurringService.dueSoon(),
        services.recurringService.list(),
        services.targets.list(),
        services.debtService.totals(),
      ]);
      return {
        budgets: status.budgets,
        totalLimit: status.totalLimit,
        totalActual: status.totalActual,
        totalPercent: status.totalPercent,
        dueItems,
        recurringCount: recurring.filter((rule) => rule.isActive).length,
        targetCount: targets.length,
        targetSaved: targets.reduce((sum, target) => sum + target.currentAmount, 0),
        targetGoal: targets.reduce((sum, target) => sum + target.targetAmount, 0),
        owedByMe: totals.owedByMe,
        owedToMe: totals.owedToMe,
      };
    },
    EMPTY,
    [services]
  );

  useReloadOnFocus(reload);

  const targetPercent = data.targetGoal > 0 ? (data.targetSaved / data.targetGoal) * 100 : 0;

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: layout.bottomInset.tabBar } }}>
      <PageHeader title="Planning" overline="Perencanaan & pengendalian" />

      <DataState loading={loading} error={error} empty={false} onRetry={reload} emptyTitle="">
        <View className="flex-row gap-2 mb-4">
          <StatTile label="Utang" value={formatMoney(data.owedByMe)} money />
          <StatTile label="Piutang" value={formatMoney(data.owedToMe)} money />
        </View>

        <Card className="mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <AppText variant="caption" tone="muted">
              Pemakaian anggaran bulan ini
            </AppText>
            <AppText variant="caption" money className="font-semibold">
              {Math.round(data.totalPercent)}%
            </AppText>
          </View>
          <ProgressBar
            progress={Math.min(data.totalPercent, 100)}
            tone={data.totalPercent > 100 ? 'danger' : data.totalPercent >= 80 ? 'warning' : 'accent'}
          />
          <AppText variant="caption" tone="muted" money className="mt-2">
            {formatMoney(data.totalActual)} dari {formatMoney(data.totalLimit)}
          </AppText>
          {data.budgets.length > 0 && (
            <View className="mt-4 pt-4 border-t border-hairline-light dark:border-hairline-dark gap-4">
              {data.budgets.slice(0, 3).map((budget) => (
                <BudgetBar
                  key={budget.id}
                  label={budget.label}
                  actual={budget.actualAmount}
                  limit={budget.limitAmount}
                  percent={budget.variance.percent}
                  status={budget.variance.status}
                  compact
                />
              ))}
            </View>
          )}
        </Card>

        <SectionHeader title="Ringkasan" />
        <ListGroup className="mb-5">
          <ListRow
            title="Jatuh tempo 7 hari"
            subtitle={data.dueItems.length > 0 ? 'Ada tagihan yang perlu dicatat' : 'Tidak ada yang mendesak'}
            icon="clock"
            iconColor={data.dueItems.length > 0 ? colors.warning : colors.muted}
            divider
            trailing={
              <AppText variant="body" money className="font-semibold">
                {data.dueItems.length}
              </AppText>
            }
          />
          <ListRow
            title="Jadwal rutin aktif"
            subtitle="Pemasukan dan pengeluaran berulang"
            icon="refresh-cw"
            divider
            trailing={
              <AppText variant="body" money className="font-semibold">
                {data.recurringCount}
              </AppText>
            }
          />
          <ListRow
            title="Progres target tabungan"
            subtitle={`${data.targetCount} target · ${formatMoney(data.targetSaved)} dari ${formatMoney(data.targetGoal)}`}
            icon="target"
            trailing={
              <AppText variant="body" money className="font-semibold">
                {Math.round(targetPercent)}%
              </AppText>
            }
          />
        </ListGroup>

        <SectionHeader title="Kelola" />
        <ListGroup>
          {ITEMS.map((item, index) => (
            <ListRow
              key={item.key}
              title={item.title}
              subtitle={item.hint}
              icon={item.icon}
              divider={index < ITEMS.length - 1}
              onPress={() => router.push(item.route)}
              trailing={<Feather name="chevron-right" size={18} color={colors.muted} />}
            />
          ))}
        </ListGroup>

        <AppText variant="caption" tone="muted" className="mt-4 px-1">
          Semua data tersimpan lokal di perangkat ini.
        </AppText>
      </DataState>
    </Screen>
  );
}

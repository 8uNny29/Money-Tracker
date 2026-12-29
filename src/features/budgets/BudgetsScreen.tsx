import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { formatMonthYear, monthRange } from '@/src/lib/date';
import { formatMoney, isPositiveMoney, parseAmount } from '@/src/lib/money';
import { errorMessage } from '@/src/data/services/errors';
import type { BudgetWithActual } from '@/src/lib/budgeting';
import type { Bucket, Category } from '@/src/db/types';
import { MonthSwitcher } from '@/src/features/transactions/MonthSwitcher';
import {
  AmountInput,
  AppText,
  Badge,
  BudgetBar,
  Button,
  Card,
  DataState,
  Fab,
  Screen,
  SegmentedControl,
  Sheet,
  confirmAction,
  notify,
} from '@/src/ui';

type BudgetsData = {
  budgets: BudgetWithActual[];
  totalLimit: number;
  totalActual: number;
  totalPercent: number;
  categories: Category[];
};

const EMPTY: BudgetsData = {
  budgets: [],
  totalLimit: 0,
  totalActual: 0,
  totalPercent: 0,
  categories: [],
};

type Scope = 'bucket' | 'category';

export default function BudgetsScreen() {
  const services = useServices();
  const [monthOffset, setMonthOffset] = useState(0);
  const range = useMemo(() => monthRange(monthOffset), [monthOffset]);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editing, setEditing] = useState<BudgetWithActual | null>(null);
  const [scope, setScope] = useState<Scope>('bucket');
  const [bucket, setBucket] = useState<Bucket>('needs');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [limit, setLimit] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, loading, error, reload } = useAsyncData<BudgetsData>(
    async () => {
      const [status, categories] = await Promise.all([
        services.budgetService.getStatus(range.year, range.month + 1),
        services.categories.list('expense'),
      ]);
      return {
        budgets: status.budgets,
        totalLimit: status.totalLimit,
        totalActual: status.totalActual,
        totalPercent: status.totalPercent,
        categories,
      };
    },
    EMPTY,
    [services, range.year, range.month]
  );

  useReloadOnFocus(reload);

  const expenseCategories = useMemo(
    () =>
      data.categories.filter(
        (category) => !category.systemKey && !category.id.startsWith('cat-debt-')
      ),
    [data.categories]
  );

  const openCreate = () => {
    setEditing(null);
    setScope('bucket');
    setBucket('needs');
    setCategoryId(null);
    setLimit('');
    setSheetVisible(true);
  };

  const openEdit = (budget: BudgetWithActual) => {
    setEditing(budget);
    setScope(budget.categoryId ? 'category' : 'bucket');
    setBucket(budget.bucket ?? 'needs');
    setCategoryId(budget.categoryId);
    setLimit(String(Math.round(budget.limitAmount)));
    setSheetVisible(true);
  };

  const handleSave = async () => {
    const parsed = parseAmount(limit);
    if (!isPositiveMoney(parsed)) {
      notify('Nominal belum valid', 'Masukkan pagu lebih dari nol.');
      return;
    }
    if (scope === 'category' && !categoryId) {
      notify('Kategori belum dipilih', 'Pilih kategori untuk anggaran ini.');
      return;
    }

    setSaving(true);
    try {
      const input = {
        periodYear: range.year,
        periodMonth: range.month + 1,
        categoryId: scope === 'category' ? categoryId : null,
        bucket: scope === 'bucket' ? bucket : null,
        limitAmount: parsed,
      };
      if (editing) {
        await services.budgetService.update(editing.id, input);
      } else {
        await services.budgetService.create(input);
      }
      setSheetVisible(false);
      reload();
    } catch (cause) {
      notify('Gagal menyimpan', errorMessage(cause, 'Anggaran tidak tersimpan.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (budget: BudgetWithActual) => {
    const confirmed = await confirmAction({
      title: 'Hapus anggaran',
      message: `Anggaran "${budget.label}" akan dihapus dari bulan ini.`,
      confirmLabel: 'Hapus',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await services.budgetService.remove(budget.id);
      setSheetVisible(false);
      reload();
    } catch (cause) {
      notify('Gagal menghapus', errorMessage(cause, 'Anggaran tidak terhapus.'));
    }
  };

  return (
    <Screen
      edges={['bottom']}
      scroll
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 104 } }}
      fab={<Fab onPress={openCreate} label="Tambah anggaran" />}
    >
      <MonthSwitcher offset={monthOffset} onChange={setMonthOffset} />

      <Card className="mb-4">
        <View className="flex-row justify-between items-baseline">
          <AppText variant="caption" tone="muted">
            Total pemakaian
          </AppText>
          <AppText variant="caption" money className="font-semibold">
            {Math.round(data.totalPercent)}%
          </AppText>
        </View>
        <AppText variant="title" money className="mt-1">
          {formatMoney(data.totalActual)}
        </AppText>
        <AppText variant="caption" tone="muted" money>
          dari pagu {formatMoney(data.totalLimit)}
        </AppText>
      </Card>

      <DataState
        loading={loading}
        error={error}
        empty={data.budgets.length === 0}
        onRetry={reload}
        emptyTitle="Belum ada anggaran"
        emptyHint={`Tetapkan pagu untuk ${formatMonthYear(range.year, range.month)} agar pengeluaran terkendali.`}
        emptyActionLabel="Tambah anggaran"
        onEmptyAction={openCreate}
      >
        <View className="gap-3">
          {data.budgets.map((budget) => (
            <Pressable
              key={budget.id}
              accessibilityRole="button"
              accessibilityLabel={`Ubah anggaran ${budget.label}`}
              onPress={() => openEdit(budget)}
              className="rounded-card bg-surface-light dark:bg-surface-dark border border-hairline-light dark:border-hairline-dark p-4 active:opacity-80"
            >
              <BudgetBar
                label={budget.label}
                actual={budget.actualAmount}
                limit={budget.limitAmount}
                percent={budget.variance.percent}
                status={budget.variance.status}
              />
              <View className="flex-row items-center justify-between mt-3">
                <Badge
                  label={budget.categoryId ? 'Kategori' : 'Kelompok'}
                  tone={budget.categoryId ? 'accent' : 'neutral'}
                />
                <AppText variant="caption" tone="muted">
                  Ketuk untuk ubah
                </AppText>
              </View>
            </Pressable>
          ))}
        </View>
      </DataState>

      <Sheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        title={editing ? 'Ubah anggaran' : 'Anggaran baru'}
      >
        <SegmentedControl
          options={[
            { value: 'bucket', label: 'Kelompok' },
            { value: 'category', label: 'Kategori' },
          ]}
          value={scope}
          onChange={(value) => setScope(value)}
          className="mb-4"
        />

        {scope === 'bucket' ? (
          <SegmentedControl
            options={[
              { value: 'needs', label: 'Kebutuhan' },
              { value: 'wants', label: 'Keinginan' },
            ]}
            value={bucket}
            onChange={(value) => setBucket(value)}
            className="mb-4"
          />
        ) : (
          <View className="mb-4">
            <AppText variant="caption" className="mb-2 font-medium">
              Kategori
            </AppText>
            <View className="flex-row flex-wrap gap-2">
              {expenseCategories.map((category) => {
                const active = category.id === categoryId;
                return (
                  <Pressable
                    key={category.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={category.name}
                    onPress={() => setCategoryId(category.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-chip border ${
                      active
                        ? 'border-accent-light dark:border-accent-dark bg-accent-light dark:bg-accent-dark'
                        : 'border-hairline-light dark:border-hairline-dark bg-surface-light dark:bg-surface-dark'
                    }`}
                  >
                    <AppText
                      variant="caption"
                      tone={active ? 'inverse' : 'default'}
                      className={active ? 'font-semibold' : ''}
                    >
                      {category.name}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <AmountInput label="Pagu anggaran" value={limit} onChange={setLimit} autoFocus />
        <Button title="Simpan" onPress={handleSave} loading={saving} />
        {editing && (
          <Button
            title="Hapus anggaran"
            variant="ghost"
            textTone="danger"
            onPress={() => handleDelete(editing)}
            className="mt-2"
          />
        )}
      </Sheet>
    </Screen>
  );
}

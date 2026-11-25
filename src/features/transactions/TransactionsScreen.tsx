import { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { formatDayHeading, monthRange } from '@/src/lib/date';
import { formatMoney } from '@/src/lib/money';
import { errorMessage } from '@/src/data/services/errors';
import type { Account, Category, Transaction } from '@/src/db/types';
import {
  AppText,
  Badge,
  Button,
  DataState,
  Fab,
  Input,
  Screen,
  SegmentedControl,
  confirmAction,
  notify,
} from '@/src/ui';
import { EMPTY_FILTER, FilterSheet, isFilterActive, type TransactionFilter } from './FilterSheet';
import { MonthSwitcher } from './MonthSwitcher';
import { QuickAddSheet } from './QuickAddSheet';

type TransactionsData = {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  income: number;
  expense: number;
};

const EMPTY: TransactionsData = {
  transactions: [],
  accounts: [],
  categories: [],
  income: 0,
  expense: 0,
};

function transactionAmount(transaction: Transaction): number {
  // A transfer has two entries that cancel out; its amount is the money moved.
  if (transaction.kind === 'transfer') {
    return transaction.entries.reduce((max, entry) => Math.max(max, Math.abs(entry.delta)), 0);
  }
  return transaction.entries.reduce((total, entry) => total + entry.delta, 0);
}

function accountLabel(transaction: Transaction, accounts: Account[]): string {
  const names = transaction.entries
    .map((entry) => accounts.find((account) => account.id === entry.accountId)?.name)
    .filter((name): name is string => Boolean(name));
  return names.join(' → ');
}

function badgeFor(transaction: Transaction, title: string) {
  // The row title already reads "Transfer" or "Bayar Utang"; a badge with the
  // same words is noise, so only show a badge that adds information.
  if (transaction.kind === 'transfer') return null;
  if (transaction.debtId) {
    const label = transaction.kind === 'expense' ? 'Bayar utang' : 'Terima piutang';
    if (label.toLowerCase() === title.trim().toLowerCase()) return null;
    return { label, tone: transaction.kind === 'expense' ? ('danger' as const) : ('accent' as const) };
  }
  if (transaction.systemKey) return { label: 'Non-halal', tone: 'neutral' as const };
  if (transaction.kind === 'adjustment') return { label: 'Penyesuaian', tone: 'neutral' as const };
  return null;
}

export default function TransactionsScreen() {
  const services = useServices();
  const [monthOffset, setMonthOffset] = useState(0);
  const [filter, setFilter] = useState<TransactionFilter>(EMPTY_FILTER);
  const [search, setSearch] = useState('');
  const [addVisible, setAddVisible] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const range = useMemo(() => monthRange(monthOffset), [monthOffset]);

  const { data, loading, error, reload } = useAsyncData<TransactionsData>(
    async () => {
      const [transactions, accounts, categories, income, expense] = await Promise.all([
        services.transactions.listByRange(range.start, range.end),
        services.accounts.list(),
        services.categories.list(),
        services.transactions.totalByKind('income', range.start, range.end),
        services.transactions.totalByKind('expense', range.start, range.end),
      ]);
      return { transactions, accounts, categories, income, expense };
    },
    EMPTY,
    [services, range.start, range.end]
  );

  useReloadOnFocus(reload);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.transactions.filter((transaction) => {
      if (filter.kind !== 'all' && transaction.kind !== filter.kind) return false;
      if (filter.bucket !== 'all' && transaction.bucket !== filter.bucket) return false;
      if (filter.categoryId && transaction.categoryId !== filter.categoryId) return false;
      if (!query) return true;
      const haystack = `${transaction.categoryName ?? ''} ${transaction.note}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [data.transactions, filter, search]);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const transaction of filtered) {
      const list = map.get(transaction.occurredOn) ?? [];
      list.push(transaction);
      map.set(transaction.occurredOn, list);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  const handleDelete = async (transaction: Transaction) => {
    const confirmed = await confirmAction({
      title: 'Hapus transaksi',
      message: 'Saldo akun akan menyesuaikan otomatis. Lanjutkan?',
      confirmLabel: 'Hapus',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await services.transactionService.remove(transaction.id);
      reload();
    } catch (cause) {
      notify('Gagal menghapus', errorMessage(cause, 'Transaksi tidak terhapus.'));
    }
  };

  const renderRow = (transaction: Transaction) => {
    const amount = transactionAmount(transaction);
    const title =
      transaction.categoryName ??
      (transaction.kind === 'transfer'
        ? 'Transfer'
        : transaction.kind === 'adjustment'
          ? 'Penyesuaian saldo'
          : 'Tanpa kategori');
    const badge = badgeFor(transaction, title);
    const tone =
      transaction.systemKey
        ? 'muted'
        : transaction.kind === 'income'
          ? 'accent'
          : transaction.kind === 'expense'
            ? 'danger'
            : 'default';
    const prefix =
      transaction.kind === 'income' ? '+' : transaction.kind === 'expense' ? '-' : '';

    return (
      <View
        key={transaction.id}
        className="flex-row items-start py-3 border-b border-hairline-light dark:border-hairline-dark"
      >
        <View className="flex-1 pr-2">
          <View className="flex-row items-center gap-2 flex-wrap">
            <AppText variant="body" className="font-medium">
              {title}
            </AppText>
            {badge && <Badge label={badge.label} tone={badge.tone} />}
          </View>
          <AppText variant="caption" tone="muted" className="mt-0.5">
            {accountLabel(transaction, data.accounts)}
          </AppText>
          {transaction.note ? (
            <AppText variant="caption" tone="muted" className="mt-0.5">
              {transaction.note}
            </AppText>
          ) : null}
        </View>
        <View className="items-end">
          <AppText variant="body" tone={tone} className="font-semibold" money>
            {prefix}
            {formatMoney(Math.abs(amount))}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Hapus transaksi ${transaction.categoryName ?? ''}`}
            onPress={() => handleDelete(transaction)}
            className="min-h-[44px] min-w-[44px] items-center justify-center"
          >
            <AppText variant="caption" tone="danger">
              Hapus
            </AppText>
          </Pressable>
        </View>
      </View>
    );
  };

  const incomeCategories = data.categories.filter((category) => category.kind === 'income');
  const expenseCategories = data.categories.filter((category) => category.kind === 'expense');

  const header = (
    <View className="mb-2">
      <AppText variant="display">Transaksi</AppText>

      <View className="mt-4">
        <MonthSwitcher offset={monthOffset} onChange={setMonthOffset} />
      </View>

      <View className="flex-row gap-3 mb-4">
        <View className="flex-1">
          <AppText variant="caption" tone="muted">
            Masuk
          </AppText>
          <AppText variant="subtitle" tone="accent" money>
            {formatMoney(data.income)}
          </AppText>
        </View>
        <View className="flex-1">
          <AppText variant="caption" tone="muted">
            Keluar
          </AppText>
          <AppText variant="subtitle" tone="danger" money>
            {formatMoney(data.expense)}
          </AppText>
        </View>
        <View className="flex-1">
          <AppText variant="caption" tone="muted">
            Selisih
          </AppText>
          <AppText
            variant="subtitle"
            tone={data.income - data.expense >= 0 ? 'default' : 'danger'}
            money
          >
            {formatMoney(data.income - data.expense)}
          </AppText>
        </View>
      </View>

      <Input
        value={search}
        onChangeText={setSearch}
        placeholder="Cari kategori atau catatan"
        className="mb-3"
        accessibilityLabel="Cari transaksi"
      />

      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <SegmentedControl
            options={[
              { value: 'all', label: 'Semua' },
              { value: 'income', label: 'Masuk' },
              { value: 'expense', label: 'Keluar' },
            ]}
            value={filter.kind === 'transfer' ? 'all' : filter.kind}
            onChange={(kind) => setFilter({ ...filter, kind })}
          />
        </View>
        <Button
          title={isFilterActive(filter) ? 'Filter •' : 'Filter'}
          variant="secondary"
          onPress={() => setFilterVisible(true)}
        />
      </View>
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={groups}
        keyExtractor={([date]) => date}
        ListHeaderComponent={header}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 96, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item: [date, items] }) => (
          <View className="mb-4">
            <AppText variant="caption" tone="muted" className="mb-1">
              {formatDayHeading(date)}
            </AppText>
            {items.map(renderRow)}
          </View>
        )}
        ListEmptyComponent={
          loading || error ? (
            <DataState
              loading={loading}
              error={error}
              empty={false}
              onRetry={reload}
              emptyTitle=""
            >
              <View />
            </DataState>
          ) : (
            <View className="items-center py-12 px-6">
              <AppText variant="subtitle" className="text-center">
                {data.transactions.length === 0 ? 'Belum ada transaksi' : 'Tidak ada hasil'}
              </AppText>
              <AppText variant="caption" tone="muted" className="text-center mt-2">
                {data.transactions.length === 0
                  ? 'Catat pemasukan atau pengeluaran pertama Anda.'
                  : 'Coba ubah kata kunci atau jenis transaksi.'}
              </AppText>
              {data.transactions.length === 0 && (
                <Button
                  title="Catat transaksi"
                  onPress={() => setAddVisible(true)}
                  className="mt-6"
                />
              )}
            </View>
          )
        }
      />

      <Fab onPress={() => setAddVisible(true)} label="Catat transaksi" />

      <QuickAddSheet
        visible={addVisible}
        accounts={data.accounts}
        incomeCategories={incomeCategories}
        expenseCategories={expenseCategories}
        onClose={() => setAddVisible(false)}
        onSaved={reload}
      />

      <FilterSheet
        visible={filterVisible}
        filter={filter}
        categories={data.categories}
        onApply={setFilter}
        onClose={() => setFilterVisible(false)}
      />
    </Screen>
  );
}

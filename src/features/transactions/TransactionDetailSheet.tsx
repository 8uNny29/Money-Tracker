import { View } from 'react-native';
import { formatDate } from '@/src/lib/date';
import { formatMoney } from '@/src/lib/money';
import type { Account, Transaction } from '@/src/db/types';
import { AppText, Badge, Button, Sheet } from '@/src/ui';

type TransactionDetailSheetProps = {
  transaction: Transaction | null;
  accounts: Account[];
  onClose: () => void;
  onDelete: (transaction: Transaction) => void;
};

const KIND_LABEL = {
  income: 'Pemasukan',
  expense: 'Pengeluaran',
  transfer: 'Transfer',
  adjustment: 'Penyesuaian saldo',
} as const;

function transactionAmount(transaction: Transaction): number {
  if (transaction.kind === 'transfer') {
    return transaction.entries.reduce((max, entry) => Math.max(max, Math.abs(entry.delta)), 0);
  }
  return transaction.entries.reduce((total, entry) => total + entry.delta, 0);
}

function accountNames(transaction: Transaction, accounts: Account[]): string {
  const names = transaction.entries
    .map((entry) => accounts.find((account) => account.id === entry.accountId)?.name)
    .filter((name): name is string => Boolean(name));
  return names.join(' → ');
}

export function TransactionDetailSheet({
  transaction,
  accounts,
  onClose,
  onDelete,
}: TransactionDetailSheetProps) {
  const amount = transaction ? transactionAmount(transaction) : 0;
  const prefix =
    transaction?.kind === 'income' ? '+' : transaction?.kind === 'expense' ? '-' : '';
  const tone =
    transaction?.kind === 'income'
      ? 'success'
      : transaction?.kind === 'expense'
        ? 'danger'
        : 'default';
  const title =
    transaction?.categoryName ??
    (transaction?.kind === 'transfer'
      ? 'Transfer'
      : transaction?.kind === 'adjustment'
        ? 'Penyesuaian saldo'
        : 'Tanpa kategori');

  return (
    <Sheet visible={transaction !== null} onClose={onClose} title="Detail transaksi">
      {transaction && (
        <>
          <View className="items-center pb-4">
            <AppText variant="display" tone={tone} money>
              {prefix}
              {formatMoney(Math.abs(amount))}
            </AppText>
            <View className="flex-row items-center gap-2 mt-2">
              <AppText variant="body" className="font-medium">
                {title}
              </AppText>
              {transaction.systemKey && <Badge label="Non-halal" tone="neutral" />}
              {transaction.debtId && (
                <Badge
                  label={transaction.kind === 'expense' ? 'Bayar utang' : 'Terima piutang'}
                  tone={transaction.kind === 'expense' ? 'danger' : 'success'}
                />
              )}
            </View>
          </View>

          <View className="rounded-card bg-surfaceAlt-light dark:bg-surfaceAlt-dark px-4">
            <View className="flex-row justify-between py-3 border-b border-hairline-light dark:border-hairline-dark">
              <AppText variant="caption" tone="muted">
                Jenis
              </AppText>
              <AppText variant="caption" className="font-medium">
                {KIND_LABEL[transaction.kind]}
              </AppText>
            </View>
            <View className="flex-row justify-between py-3 border-b border-hairline-light dark:border-hairline-dark">
              <AppText variant="caption" tone="muted">
                Akun
              </AppText>
              <AppText variant="caption" className="font-medium flex-1 text-right ml-4">
                {accountNames(transaction, accounts) || '—'}
              </AppText>
            </View>
            <View className="flex-row justify-between py-3 border-b border-hairline-light dark:border-hairline-dark">
              <AppText variant="caption" tone="muted">
                Tanggal
              </AppText>
              <AppText variant="caption" className="font-medium">
                {formatDate(transaction.occurredOn)}
              </AppText>
            </View>
            {transaction.note ? (
              <View className="flex-row justify-between py-3">
                <AppText variant="caption" tone="muted">
                  Catatan
                </AppText>
                <AppText variant="caption" className="font-medium flex-1 text-right ml-4">
                  {transaction.note}
                </AppText>
              </View>
            ) : null}
          </View>

          <Button
            title="Hapus transaksi"
            variant="danger"
            onPress={() => onDelete(transaction)}
            className="mt-5"
          />
          <Button title="Tutup" variant="ghost" onPress={onClose} className="mt-2" />
        </>
      )}
    </Sheet>
  );
}

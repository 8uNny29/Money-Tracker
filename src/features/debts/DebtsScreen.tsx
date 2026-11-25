import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { formatDate, todayISO } from '@/src/lib/date';
import { formatMoney } from '@/src/lib/money';
import { errorMessage } from '@/src/data/services/errors';
import type { Account, Debt, DebtPayment } from '@/src/db/types';
import {
  AppText,
  Badge,
  Button,
  Card,
  DataState,
  Fab,
  ProgressBar,
  Screen,
  SegmentedControl,
  confirmAction,
  notify,
} from '@/src/ui';
import { useRouter } from 'expo-router';
import { PayDebtSheet } from './PayDebtSheet';

type DebtsData = {
  debts: Debt[];
  accounts: Account[];
  owedByMe: number;
  owedToMe: number;
};

const EMPTY: DebtsData = { debts: [], accounts: [], owedByMe: 0, owedToMe: 0 };

type DirectionFilter = 'all' | 'owed_by_me' | 'owed_to_me';

export default function DebtsScreen() {
  const services = useServices();
  const router = useRouter();
  const [filter, setFilter] = useState<DirectionFilter>('all');
  const [payTarget, setPayTarget] = useState<Debt | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [payments, setPayments] = useState<DebtPayment[]>([]);

  const { data, loading, error, reload } = useAsyncData<DebtsData>(
    async () => {
      const [debts, accounts, totals] = await Promise.all([
        services.debtService.list(),
        services.accounts.list(),
        services.debtService.totals(),
      ]);
      return { debts, accounts, owedByMe: totals.owedByMe, owedToMe: totals.owedToMe };
    },
    EMPTY,
    [services]
  );

  useReloadOnFocus(reload);

  const visible = useMemo(
    () =>
      filter === 'all'
        ? data.debts
        : data.debts.filter((debt) => debt.direction === filter),
    [data.debts, filter]
  );

  const toggleExpand = async (debt: Debt) => {
    if (expandedId === debt.id) {
      setExpandedId(null);
      setPayments([]);
      return;
    }
    setExpandedId(debt.id);
    try {
      setPayments(await services.debtService.payments(debt.id));
    } catch (cause) {
      notify('Gagal memuat riwayat', errorMessage(cause, 'Riwayat pembayaran tidak dimuat.'));
    }
  };

  const handleDelete = async (debt: Debt) => {
    const confirmed = await confirmAction({
      title: 'Hapus catatan utang',
      message:
        'Semua pembayaran terkait akan dihapus dan saldo akun menyesuaikan. Lanjutkan?',
      confirmLabel: 'Hapus',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await services.debtService.remove(debt.id);
      reload();
    } catch (cause) {
      notify('Gagal menghapus', errorMessage(cause, 'Utang tidak terhapus.'));
    }
  };

  const handleUndo = async (payment: DebtPayment) => {
    const confirmed = await confirmAction({
      title: 'Batalkan pembayaran',
      message: `${formatMoney(payment.amount)} akan dikembalikan ke saldo akun.`,
      confirmLabel: 'Batalkan',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await services.debtService.undoPayment(payment.transactionId);
      reload();
      if (expandedId) {
        setPayments(await services.debtService.payments(expandedId));
      }
    } catch (cause) {
      notify('Gagal membatalkan', errorMessage(cause, 'Pembayaran tidak dibatalkan.'));
    }
  };

  return (
    <Screen
      scroll
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 96 } }}
      fab={<Fab onPress={() => router.push('/debts/create')} label="Tambah utang atau piutang" />}
    >
      <View>
        <AppText variant="display">Utang & Piutang</AppText>

        <View className="flex-row gap-3 mt-4 mb-4">
          <Card className="flex-1">
            <AppText variant="caption" tone="muted">
              Saya berutang
            </AppText>
            <AppText variant="subtitle" tone="danger" money>
              {formatMoney(data.owedByMe)}
            </AppText>
          </Card>
          <Card className="flex-1">
            <AppText variant="caption" tone="muted">
              Piutang saya
            </AppText>
            <AppText variant="subtitle" tone="accent" money>
              {formatMoney(data.owedToMe)}
            </AppText>
          </Card>
        </View>

        <SegmentedControl
          options={[
            { value: 'all', label: 'Semua' },
            { value: 'owed_by_me', label: 'Utang' },
            { value: 'owed_to_me', label: 'Piutang' },
          ]}
          value={filter}
          onChange={setFilter}
          className="mb-4"
        />
      </View>

      <DataState
        loading={loading}
        error={error}
        empty={visible.length === 0}
        onRetry={reload}
        emptyTitle="Belum ada catatan"
        emptyHint="Catat utang atau piutang agar tidak lupa."
        emptyActionLabel="Tambah catatan"
        onEmptyAction={() => router.push('/debts/create')}
      >
        <View className="gap-3">
          {visible.map((debt) => {
            const isDebt = debt.direction === 'owed_by_me';
            const progress = (debt.paidAmount / debt.principal) * 100;
            const isExpanded = expandedId === debt.id;
            return (
              <Card key={debt.id}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Lihat detail ${debt.personName}`}
                  onPress={() => toggleExpand(debt)}
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1">
                      <View className="flex-row items-center gap-2 flex-wrap">
                        <AppText variant="subtitle">{debt.personName}</AppText>
                        <Badge
                          label={isDebt ? 'Utang' : 'Piutang'}
                          tone={isDebt ? 'danger' : 'accent'}
                        />
                        {debt.settledAt && <Badge label="Lunas" tone="accent" />}
                        {isDebt && debt.bucket && (
                          <Badge
                            label={debt.bucket === 'needs' ? 'Needs' : 'Wants'}
                            tone="neutral"
                          />
                        )}
                      </View>
                      {debt.dueOn && (
                        <AppText variant="caption" tone="muted" className="mt-1">
                          Jatuh tempo {formatDate(debt.dueOn)}
                        </AppText>
                      )}
                      {debt.note ? (
                        <AppText variant="caption" tone="muted" className="mt-1">
                          {debt.note}
                        </AppText>
                      ) : null}
                    </View>
                    <View className="items-end">
                      <AppText variant="body" className="font-semibold" money>
                        {formatMoney(debt.remaining)}
                      </AppText>
                      <AppText variant="caption" tone="muted" money>
                        dari {formatMoney(debt.principal)}
                      </AppText>
                    </View>
                  </View>

                  {debt.paidAmount > 0 && (
                    <View className="mt-3">
                      <ProgressBar progress={progress} />
                      <AppText variant="caption" tone="muted" className="mt-1">
                        Dibayar {formatMoney(debt.paidAmount)} ({Math.round(progress)}%)
                      </AppText>
                    </View>
                  )}
                </Pressable>

                {isExpanded && (
                  <View className="mt-3 pt-3 border-t border-hairline-light dark:border-hairline-dark">
                    <AppText variant="caption" className="font-semibold mb-2">
                      Riwayat pembayaran
                    </AppText>
                    {payments.length === 0 ? (
                      <AppText variant="caption" tone="muted">
                        Belum ada pembayaran.
                      </AppText>
                    ) : (
                      payments.map((payment) => (
                        <View
                          key={payment.id}
                          className="flex-row items-center justify-between py-2 border-b border-hairline-light dark:border-hairline-dark"
                        >
                          <View>
                            <AppText variant="body" money>
                              {formatMoney(payment.amount)}
                            </AppText>
                            <AppText variant="caption" tone="muted">
                              {formatDate(payment.paidOn)}
                            </AppText>
                          </View>
                          <Button
                            title="Batalkan"
                            variant="ghost"
                            onPress={() => handleUndo(payment)}
                          />
                        </View>
                      ))
                    )}
                  </View>
                )}

                <View className="flex-row gap-2 mt-3">
                  {!debt.settledAt && (
                    <Button
                      title={isDebt ? 'Bayar' : 'Terima'}
                      onPress={() => setPayTarget(debt)}
                      className="flex-1"
                    />
                  )}
                  <Button
                    title="Hapus"
                    variant="ghost"
                    onPress={() => handleDelete(debt)}
                    className="flex-1"
                  />
                </View>
              </Card>
            );
          })}
        </View>
      </DataState>

      <PayDebtSheet
        debt={payTarget}
        accounts={data.accounts}
        onClose={() => setPayTarget(null)}
        onSaved={async () => {
          reload();
          if (expandedId) {
            setPayments(await services.debtService.payments(expandedId));
          }
        }}
        defaultDate={todayISO()}
      />
    </Screen>
  );
}

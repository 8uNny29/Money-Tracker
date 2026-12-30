import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
  DataState,
  Fab,
  PressableScale,
  ProgressBar,
  Screen,
  SegmentedControl,
  confirmAction,
  layout,
  notify,
} from '@/src/ui';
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
  const params = useLocalSearchParams<{ pay?: string }>();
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

  // Deep link from the dashboard's due alert: open the pay sheet once, then
  // clear the param so closing the sheet does not reopen it.
  const handledPayParam = useRef<string | null>(null);
  useEffect(() => {
    const payId = typeof params.pay === 'string' ? params.pay : null;
    if (!payId || handledPayParam.current === payId) return;
    const target = data.debts.find((debt) => debt.id === payId && !debt.settledAt);
    if (!target) return;
    handledPayParam.current = payId;
    setPayTarget(target);
    router.setParams({ pay: undefined });
  }, [params.pay, data.debts, router]);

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
      edges={['bottom']}
      scroll
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: layout.bottomInset.fab } }}
      fab={<Fab onPress={() => router.push('/debts/create')} label="Tambah utang atau piutang" />}
    >
      <View className="flex-row gap-3 mb-4">
        <View className="flex-1 rounded-card bg-danger-soft-light dark:bg-danger-soft-dark px-card py-3">
          <AppText variant="caption" tone="muted">
            Saya berutang
          </AppText>
          <AppText variant="headline" tone="danger" money className="mt-0.5" numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(data.owedByMe)}
          </AppText>
        </View>
        <View className="flex-1 rounded-card bg-success-soft-light dark:bg-success-soft-dark px-card py-3">
          <AppText variant="caption" tone="muted">
            Piutang saya
          </AppText>
          <AppText variant="headline" tone="success" money className="mt-0.5" numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(data.owedToMe)}
          </AppText>
        </View>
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
              <View
                key={debt.id}
                className="bg-surface-light dark:bg-surface-dark rounded-card overflow-hidden border border-hairline-light dark:border-hairline-dark"
              >
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={`Lihat detail ${debt.personName}`}
                  haptic="light"
                  scaleTo={0.99}
                  onPress={() => toggleExpand(debt)}
                  className="px-card pt-card pb-3"
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 pr-3">
                      <View className="flex-row items-center gap-2 flex-wrap">
                        <AppText variant="subtitle">{debt.personName}</AppText>
                        <Badge
                          label={isDebt ? 'Utang' : 'Piutang'}
                          tone={isDebt ? 'danger' : 'success'}
                        />
                        {debt.settledAt && <Badge label="Lunas" tone="success" />}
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
                      <ProgressBar progress={progress} tone={debt.settledAt ? 'success' : 'accent'} />
                      <AppText variant="caption" tone="muted" className="mt-1.5">
                        Dibayar {formatMoney(debt.paidAmount)} ({Math.round(progress)}%)
                      </AppText>
                    </View>
                  )}
                </PressableScale>

                {isExpanded && (
                  <View className="px-card pb-3 border-t border-hairline-light dark:border-hairline-dark">
                    <AppText variant="caption" className="font-semibold mt-3 mb-1">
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
                            size="sm"
                            onPress={() => handleUndo(payment)}
                          />
                        </View>
                      ))
                    )}
                    <Button
                      title="Hapus catatan"
                      variant="ghost"
                      size="sm"
                      onPress={() => handleDelete(debt)}
                      className="mt-2 self-start"
                      textTone="danger"
                    />
                  </View>
                )}

                {!debt.settledAt && (
                  <View className="px-card pb-card">
                    <Button
                      title={isDebt ? 'Bayar' : 'Terima'}
                      onPress={() => setPayTarget(debt)}
                    />
                  </View>
                )}
              </View>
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

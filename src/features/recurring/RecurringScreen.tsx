import { useState } from 'react';
import { Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { formatDate, todayISO } from '@/src/lib/date';
import { formatMoney } from '@/src/lib/money';
import { hapticSuccess } from '@/src/lib/haptics';
import { errorMessage } from '@/src/data/services/errors';
import type { Account, Category, RecurringRule } from '@/src/db/types';
import {
  AppText,
  Badge,
  Button,
  Card,
  DataState,
  Fab,
  PressableScale,
  Screen,
  confirmAction,
  layout,
  notify,
  useThemeColors,
} from '@/src/ui';

type RecurringData = {
  rules: RecurringRule[];
  accounts: Account[];
  categories: Category[];
};

const EMPTY: RecurringData = { rules: [], accounts: [], categories: [] };

export default function RecurringScreen() {
  const services = useServices();
  const router = useRouter();
  const colors = useThemeColors();
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, loading, error, reload } = useAsyncData<RecurringData>(
    async () => {
      const [rules, accounts, categories] = await Promise.all([
        services.recurringService.list(),
        services.accounts.list(),
        services.categories.list(),
      ]);
      return { rules, accounts, categories };
    },
    EMPTY,
    [services]
  );

  useReloadOnFocus(reload);

  const accountName = (id: string | null) =>
    data.accounts.find((account) => account.id === id)?.name ?? 'Akun dihapus';
  const categoryName = (id: string | null) =>
    data.categories.find((category) => category.id === id)?.name ?? 'Tanpa kategori';

  const handleToggle = async (rule: RecurringRule, value: boolean) => {
    try {
      await services.recurringService.toggle(rule.id, value);
      reload();
    } catch (cause) {
      notify('Gagal mengubah', errorMessage(cause, 'Status jadwal tidak berubah.'));
    }
  };

  const handleRecord = async (rule: RecurringRule) => {
    setBusyId(rule.id);
    try {
      await services.recurringService.recordNow(rule.id, todayISO());
      hapticSuccess();
      notify('Tercatat', `${rule.name} sudah dicatat.`);
      reload();
    } catch (cause) {
      notify('Gagal mencatat', errorMessage(cause, 'Transaksi tidak tersimpan.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (rule: RecurringRule) => {
    const confirmed = await confirmAction({
      title: 'Hapus jadwal rutin',
      message: `Jadwal "${rule.name}" akan dihapus. Transaksi yang sudah tercatat tidak terpengaruh.`,
      confirmLabel: 'Hapus',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await services.recurringService.remove(rule.id);
      reload();
    } catch (cause) {
      notify('Gagal menghapus', errorMessage(cause, 'Jadwal tidak terhapus.'));
    }
  };

  return (
    <Screen
      edges={['bottom']}
      scroll
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: layout.bottomInset.fab } }}
      fab={<Fab onPress={() => router.push('/recurring/create')} label="Tambah jadwal rutin" />}
    >
      <DataState
        loading={loading}
        error={error}
        empty={data.rules.length === 0}
        onRetry={reload}
        emptyTitle="Belum ada jadwal rutin"
        emptyHint="Catat tagihan atau pemasukan berulang agar tidak terlewat."
        emptyActionLabel="Tambah jadwal"
        onEmptyAction={() => router.push('/recurring/create')}
      >
        <View className="gap-3">
          {data.rules.map((rule) => {
            const isIncome = rule.kind === 'income';
            return (
              <Card key={rule.id}>
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <View className="flex-row items-center gap-2 flex-wrap">
                      <AppText variant="subtitle">{rule.name}</AppText>
                      <Badge
                        label={rule.frequency === 'monthly' ? 'Bulanan' : 'Mingguan'}
                        tone="neutral"
                      />
                      {!rule.isActive && <Badge label="Nonaktif" tone="neutral" />}
                    </View>
                    <AppText variant="caption" tone="muted" className="mt-1">
                      {categoryName(rule.categoryId)} · {accountName(rule.accountId)}
                    </AppText>
                    <AppText variant="caption" tone="muted" className="mt-0.5">
                      Jatuh tempo berikutnya {formatDate(rule.nextDueOn)}
                    </AppText>
                  </View>
                  <AppText
                    variant="body"
                    tone={isIncome ? 'success' : 'default'}
                    money
                    className="font-semibold"
                  >
                    {isIncome ? '+' : '-'}
                    {formatMoney(rule.amount)}
                  </AppText>
                </View>

                <View className="flex-row items-center gap-2 mt-4">
                  <Button
                    title="Catat sekarang"
                    onPress={() => void handleRecord(rule)}
                    loading={busyId === rule.id}
                    disabled={!rule.isActive}
                    className="flex-1"
                  />
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`Ubah jadwal ${rule.name}`}
                    haptic="light"
                    scaleTo={0.92}
                    onPress={() =>
                      router.push({ pathname: '/recurring/create', params: { id: rule.id } })
                    }
                    className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control bg-surfaceAlt-light dark:bg-surfaceAlt-dark"
                  >
                    <Feather name="edit-2" size={16} color={colors.muted} />
                  </PressableScale>
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus jadwal ${rule.name}`}
                    haptic="light"
                    scaleTo={0.92}
                    onPress={() => void handleDelete(rule)}
                    className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control bg-surfaceAlt-light dark:bg-surfaceAlt-dark"
                  >
                    <Feather name="trash-2" size={16} color={colors.danger} />
                  </PressableScale>
                  <Switch
                    accessibilityLabel={`Aktifkan jadwal ${rule.name}`}
                    value={rule.isActive}
                    onValueChange={(value) => void handleToggle(rule, value)}
                    trackColor={{ false: colors.hairline, true: colors.accent }}
                    thumbColor={colors.surface}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      </DataState>
    </Screen>
  );
}

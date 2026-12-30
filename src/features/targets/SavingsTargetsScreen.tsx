import { useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { formatDate } from '@/src/lib/date';
import { formatMoney, isPositiveMoney, parseAmount } from '@/src/lib/money';
import { hapticSuccess, hapticWarning } from '@/src/lib/haptics';
import { errorMessage } from '@/src/data/services/errors';
import type { SavingsTarget } from '@/src/db/types';
import {
  AmountInput,
  AppText,
  Badge,
  Button,
  DataState,
  Fab,
  PressableScale,
  ProgressBar,
  Screen,
  Sheet,
  confirmAction,
  layout,
  notify,
  useThemeColors,
} from '@/src/ui';

const CATEGORY_LABEL = {
  emergency_fund: 'Dana darurat',
  purchase: 'Pembelian',
  investment: 'Investasi',
} as const;

export default function SavingsTargetsScreen() {
  const services = useServices();
  const router = useRouter();
  const colors = useThemeColors();
  const [fundTarget, setFundTarget] = useState<SavingsTarget | null>(null);
  const [fundAmount, setFundAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, loading, error, reload } = useAsyncData<SavingsTarget[]>(
    () => services.targets.list(),
    [],
    [services]
  );

  useReloadOnFocus(reload);

  const handleAddFunds = async () => {
    if (!fundTarget) return;
    const parsed = parseAmount(fundAmount);
    if (!isPositiveMoney(parsed)) {
      hapticWarning();
      notify('Nominal belum valid', 'Masukkan nominal lebih dari nol.');
      return;
    }

    setSaving(true);
    try {
      await services.targets.addFunds(fundTarget.id, parsed);
      hapticSuccess();
      setFundTarget(null);
      setFundAmount('');
      reload();
    } catch (cause) {
      notify('Gagal menambah dana', errorMessage(cause, 'Dana tidak tercatat.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (target: SavingsTarget) => {
    const confirmed = await confirmAction({
      title: 'Hapus target',
      message: `Target "${target.name}" akan dihapus permanen.`,
      confirmLabel: 'Hapus',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await services.targets.remove(target.id);
      reload();
    } catch (cause) {
      notify('Gagal menghapus', errorMessage(cause, 'Target tidak terhapus.'));
    }
  };

  return (
    <Screen
      edges={['bottom']}
      scroll
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: layout.bottomInset.fab } }}
      fab={<Fab onPress={() => router.push('/targets/create')} label="Buat target tabungan" />}
    >
      <DataState
        loading={loading}
        error={error}
        empty={data.length === 0}
        onRetry={reload}
        emptyTitle="Belum ada target"
        emptyHint="Tetapkan tujuan tabungan agar progres terlihat."
        emptyActionLabel="Buat target"
        onEmptyAction={() => router.push('/targets/create')}
      >
        <View className="gap-3">
          {data.map((target) => {
            const progress = Math.min((target.currentAmount / target.targetAmount) * 100, 100);
            const done = target.currentAmount >= target.targetAmount;
            return (
              <View
                key={target.id}
                className="bg-surface-light dark:bg-surface-dark rounded-card p-card border border-hairline-light dark:border-hairline-dark"
              >
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <View className="flex-row items-center gap-2 flex-wrap">
                      <AppText variant="subtitle">{target.name}</AppText>
                      {CATEGORY_LABEL[target.category].toLowerCase() !==
                        target.name.trim().toLowerCase() && (
                        <Badge label={CATEGORY_LABEL[target.category]} tone="neutral" />
                      )}
                      {done && <Badge label="Tercapai" tone="success" />}
                    </View>
                    {target.targetOn && (
                      <AppText variant="caption" tone="muted" className="mt-1">
                        Target {formatDate(target.targetOn)}
                      </AppText>
                    )}
                  </View>
                  <AppText variant="headline" tone={done ? 'success' : 'accent'} money>
                    {Math.round(progress)}%
                  </AppText>
                </View>

                <View className="mt-3">
                  <ProgressBar progress={progress} tone={done ? 'success' : 'accent'} />
                  <View className="flex-row justify-between mt-2">
                    <AppText variant="caption" tone="muted" money>
                      {formatMoney(target.currentAmount)}
                    </AppText>
                    <AppText variant="caption" tone="muted" money>
                      {formatMoney(target.targetAmount)}
                    </AppText>
                  </View>
                </View>

                <View className="flex-row items-center gap-2 mt-4">
                  {!done && (
                    <Button
                      title="Tambah dana"
                      onPress={() => {
                        setFundTarget(target);
                        setFundAmount('');
                      }}
                      className="flex-1"
                    />
                  )}
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus target ${target.name}`}
                    haptic="light"
                    scaleTo={0.92}
                    onPress={() => handleDelete(target)}
                    className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-control ${
                      done ? 'flex-1 flex-row gap-2 bg-surfaceAlt-light dark:bg-surfaceAlt-dark' : ''
                    }`}
                  >
                    <Feather name="trash-2" size={16} color={colors.muted} />
                    {done && (
                      <AppText variant="body" tone="muted" className="font-semibold">
                        Hapus
                      </AppText>
                    )}
                  </PressableScale>
                </View>
              </View>
            );
          })}
        </View>
      </DataState>

      <Sheet
        visible={fundTarget !== null}
        onClose={() => setFundTarget(null)}
        title="Tambah dana"
        footer={
          fundTarget ? (
            <Button title="Tambah" onPress={handleAddFunds} loading={saving} />
          ) : undefined
        }
      >
        {fundTarget && (
          <>
            <AppText variant="caption" tone="muted" className="mb-3">
              {fundTarget.name}
            </AppText>
            <AmountInput
              label="Nominal"
              value={fundAmount}
              onChange={setFundAmount}
              autoFocus
            />
          </>
        )}
      </Sheet>
    </Screen>
  );
}

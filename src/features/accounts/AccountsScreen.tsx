import { useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { formatMoney } from '@/src/lib/money';
import { errorMessage } from '@/src/data/services/errors';
import type { Account } from '@/src/db/types';
import {
  AppText,
  Badge,
  Button,
  Card,
  DataState,
  Screen,
  SectionHeader,
  confirmAction,
  notify,
} from '@/src/ui';
import { ACCOUNT_TYPE_LABEL } from './constants';
import { TransferSheet } from './TransferSheet';

export default function AccountsScreen() {
  const services = useServices();
  const router = useRouter();
  const [transferVisible, setTransferVisible] = useState(false);

  const { data, loading, error, reload } = useAsyncData<Account[]>(
    () => services.accounts.list(),
    [],
    [services]
  );

  useReloadOnFocus(reload);

  const total = data.reduce((sum, account) => sum + account.balance, 0);

  const handleDelete = async (account: Account) => {
    if (await services.accounts.hasEntries(account.id)) {
      notify(
        'Akun tidak bisa dihapus',
        'Akun ini punya riwayat transaksi. Hapus transaksinya lebih dulu.'
      );
      return;
    }

    const confirmed = await confirmAction({
      title: 'Hapus akun',
      message: `Akun "${account.name}" akan dihapus permanen.`,
      confirmLabel: 'Hapus',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await services.accounts.remove(account.id);
      reload();
    } catch (cause) {
      notify('Gagal menghapus', errorMessage(cause, 'Akun tidak terhapus.'));
    }
  };

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 32 } }}>
      <AppText variant="display">Akun</AppText>

      <Card className="mt-4 mb-4">
        <AppText variant="caption" tone="muted">
          Total saldo
        </AppText>
        <AppText variant="display" money>
          {formatMoney(total)}
        </AppText>
        <AppText variant="caption" tone="muted" className="mt-1">
          {data.length} akun terdaftar
        </AppText>
      </Card>

      <DataState
        loading={loading}
        error={error}
        empty={data.length === 0}
        onRetry={reload}
        emptyTitle="Belum ada akun"
        emptyHint="Tambahkan dompet, rekening bank, atau e-wallet untuk mulai mencatat."
        emptyActionLabel="Tambah akun"
        onEmptyAction={() => router.push('/accounts/create')}
      >
        <SectionHeader title="Daftar akun" />
        <View className="gap-3">
          {data.map((account) => (
            <Card key={account.id}>
              <View className="flex-row items-center">
                <View
                  className="w-10 h-10 rounded-full mr-3"
                  style={{ backgroundColor: account.color }}
                />
                <View className="flex-1">
                  <View className="flex-row items-center gap-2">
                    <AppText variant="subtitle">{account.name}</AppText>
                    {!account.includeInNetWorth && (
                      <Badge label="Di luar net worth" tone="neutral" />
                    )}
                  </View>
                  <AppText variant="caption" tone="muted" className="mt-0.5">
                    {ACCOUNT_TYPE_LABEL[account.type]}
                  </AppText>
                </View>
                <AppText variant="subtitle" money>
                  {formatMoney(account.balance)}
                </AppText>
              </View>

              <View className="flex-row gap-2 mt-3">
                <Button
                  title="Ubah"
                  variant="secondary"
                  onPress={() =>
                    router.push({ pathname: '/accounts/edit', params: { id: account.id } })
                  }
                  className="flex-1"
                />
                <Button
                  title="Hapus"
                  variant="ghost"
                  onPress={() => handleDelete(account)}
                  className="flex-1"
                />
              </View>
            </Card>
          ))}
        </View>

        <View className="flex-row gap-3 mt-6">
          <Button
            title="Transfer"
            variant="secondary"
            onPress={() => setTransferVisible(true)}
            disabled={data.length < 2}
            className="flex-1"
          />
          <Button
            title="Tambah akun"
            onPress={() => router.push('/accounts/create')}
            className="flex-1"
          />
        </View>
      </DataState>

      <TransferSheet
        visible={transferVisible}
        accounts={data}
        onClose={() => setTransferVisible(false)}
        onSaved={reload}
      />
    </Screen>
  );
}

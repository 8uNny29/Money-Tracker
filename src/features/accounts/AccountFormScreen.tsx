import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { useAsyncData } from '@/src/data/hooks';
import { todayISO } from '@/src/lib/date';
import { parseAmount } from '@/src/lib/money';
import { errorMessage } from '@/src/data/services/errors';
import type { Account, AccountType } from '@/src/db/types';
import {
  AppText,
  Button,
  Input,
  Screen,
  SegmentedControl,
  notify,
} from '@/src/ui';
import { ACCOUNT_COLORS, ACCOUNT_TYPE_OPTIONS } from './constants';

type Mode = 'create' | 'edit';

export function AccountFormScreen({ mode }: { mode: Mode }) {
  const services = useServices();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const accountId = mode === 'edit' ? params.id ?? null : null;

  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('cash');
  const [balance, setBalance] = useState('0');
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [includeInNetWorth, setIncludeInNetWorth] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(mode === 'create');

  const { data: account, loading: loadingAccount, error: loadError, reload } = useAsyncData<Account | null>(
    () => (accountId ? services.accounts.getById(accountId) : Promise.resolve(null)),
    null,
    [services, accountId]
  );

  useEffect(() => {
    if (mode !== 'edit' || !account) return;
    setName(account.name);
    setType(account.type);
    setBalance(String(account.balance));
    setColor(account.color);
    setIncludeInNetWorth(account.includeInNetWorth);
    setLoaded(true);
  }, [account, mode]);

  const handleSave = async () => {
    if (!name.trim()) {
      notify('Nama belum diisi', 'Beri nama akun agar mudah dikenali.');
      return;
    }

    const parsedBalance = parseAmount(balance);
    setSaving(true);
    try {
      if (mode === 'create') {
        await services.accounts.insert({
          name,
          type,
          openingBalance: parsedBalance,
          color,
          includeInNetWorth,
        });
      } else if (accountId) {
        await services.accounts.update(accountId, {
          name,
          type,
          openingBalance: account?.openingBalance ?? parsedBalance,
          color,
          includeInNetWorth,
        });
        if (account && Math.abs(parsedBalance - account.balance) > 0.01) {
          await services.transactionService.adjustBalance(accountId, parsedBalance, todayISO());
        }
      }
      router.back();
    } catch (cause) {
      notify('Gagal menyimpan', errorMessage(cause, 'Perubahan tidak tersimpan.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      edges={['bottom']}
      scrollProps={{ contentContainerStyle: { flexGrow: 1, padding: 16, paddingBottom: 32 } }}
    >
      <AppText variant="title" className="mb-4">
        {mode === 'create' ? 'Tambah akun' : 'Ubah akun'}
      </AppText>

      <Input label="Nama akun" value={name} onChangeText={setName} placeholder="Contoh: Dompet" />

      <AppText variant="caption" className="mb-2 font-medium">
        Jenis akun
      </AppText>
      <SegmentedControl
        options={ACCOUNT_TYPE_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        }))}
        value={type}
        onChange={setType}
        className="mb-4"
      />

      <Input
        label={mode === 'create' ? 'Saldo awal' : 'Saldo saat ini'}
        value={balance}
        onChangeText={setBalance}
        keyboardType="numeric"
        placeholder="0"
        hint={
          mode === 'edit'
            ? 'Perubahan saldo dicatat sebagai transaksi penyesuaian.'
            : undefined
        }
      />

      <AppText variant="caption" className="mb-2 font-medium">
        Warna
      </AppText>
      <View className="flex-row flex-wrap gap-3 mb-4">
        {ACCOUNT_COLORS.map((option) => {
          const active = color === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Pilih warna ${option}`}
              onPress={() => setColor(option)}
              className={`w-11 h-11 rounded-full items-center justify-center border-2 ${
                active ? 'border-ink-light dark:border-ink-dark' : 'border-transparent'
              }`}
            >
              <View className="w-8 h-8 rounded-full" style={{ backgroundColor: option }} />
            </Pressable>
          );
        })}
      </View>

      <Button
        title={includeInNetWorth ? '✓ Hitung dalam net worth' : 'Tidak dihitung dalam net worth'}
        variant="secondary"
        onPress={() => setIncludeInNetWorth((value) => !value)}
        className="mb-6"
      />

      {mode === 'edit' && loadError && (
        <View className="mb-4">
          <AppText variant="caption" tone="danger">
            {loadError}
          </AppText>
          <Button title="Coba lagi" variant="secondary" onPress={reload} className="mt-2" />
        </View>
      )}

      {mode === 'edit' && loadingAccount && (
        <AppText variant="caption" tone="muted" className="mb-4">
          Memuat data akun...
        </AppText>
      )}

      {loaded && (
        <>
          <Button title="Simpan" onPress={handleSave} loading={saving} />
          <Button title="Batal" variant="ghost" onPress={() => router.back()} className="mt-3" />
        </>
      )}
    </Screen>
  );
}

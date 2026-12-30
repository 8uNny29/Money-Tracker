import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Switch, View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { useAsyncData } from '@/src/data/hooks';
import { todayISO } from '@/src/lib/date';
import { parseAmount } from '@/src/lib/money';
import { hapticSuccess, hapticWarning } from '@/src/lib/haptics';
import { errorMessage } from '@/src/data/services/errors';
import type { Account, AccountType } from '@/src/db/types';
import {
  AmountInput,
  AppText,
  BottomActionBar,
  Button,
  Input,
  PressableScale,
  Screen,
  SegmentedControl,
  SectionHeader,
  confirmAction,
  layout,
  notify,
  useThemeColors,
} from '@/src/ui';
import { ACCOUNT_COLORS, ACCOUNT_TYPE_OPTIONS } from './constants';

type Mode = 'create' | 'edit';

export function AccountFormScreen({ mode }: { mode: Mode }) {
  const services = useServices();
  const router = useRouter();
  const colors = useThemeColors();
  const params = useLocalSearchParams<{ id?: string }>();
  const accountId = mode === 'edit' ? params.id ?? null : null;

  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('cash');
  const [balance, setBalance] = useState('0');
  const [balanceTouched, setBalanceTouched] = useState(false);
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
    setBalance(String(Math.max(0, Math.round(account.balance))));
    setBalanceTouched(false);
    setColor(account.color);
    setIncludeInNetWorth(account.includeInNetWorth);
    setLoaded(true);
  }, [account, mode]);

  const handleSave = async () => {
    if (!name.trim()) {
      hapticWarning();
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
        if (balanceTouched && account && Math.abs(parsedBalance - account.balance) > 0.01) {
          await services.transactionService.adjustBalance(accountId, parsedBalance, todayISO());
        }
      }
      hapticSuccess();
      router.back();
    } catch (cause) {
      notify('Gagal menyimpan', errorMessage(cause, 'Perubahan tidak tersimpan.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!accountId) return;
    if (await services.accounts.hasEntries(accountId)) {
      hapticWarning();
      notify(
        'Akun tidak bisa dihapus',
        'Akun ini punya riwayat transaksi. Hapus transaksinya lebih dulu.'
      );
      return;
    }

    const confirmed = await confirmAction({
      title: 'Hapus akun',
      message: 'Akun akan dihapus permanen. Lanjutkan?',
      confirmLabel: 'Hapus',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await services.accounts.remove(accountId);
      router.back();
    } catch (cause) {
      notify('Gagal menghapus', errorMessage(cause, 'Akun tidak terhapus.'));
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      edges={['bottom']}
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: layout.bottomInset.form } }}
      footer={
        loaded ? (
          <BottomActionBar>
            <Button
              title="Batal"
              variant="secondary"
              onPress={() => router.back()}
              className="flex-1"
            />
            <Button
              title="Simpan"
              onPress={handleSave}
              loading={saving}
              className="flex-[2]"
            />
          </BottomActionBar>
        ) : undefined
      }
    >
      <SectionHeader title="Identitas" />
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
        className="mb-5"
      />

      <SectionHeader title="Saldo" />
      <AmountInput
        label={mode === 'create' ? 'Saldo awal' : 'Saldo saat ini'}
        value={balance}
        onChange={(digits) => {
          setBalance(digits);
          setBalanceTouched(true);
        }}
        hint={
          mode === 'edit'
            ? 'Perubahan saldo dicatat sebagai transaksi penyesuaian.'
            : undefined
        }
      />

      <SectionHeader title="Tampilan" />
      <AppText variant="caption" className="mb-2 font-medium">
        Warna
      </AppText>
      <View className="flex-row flex-wrap gap-3 mb-5">
        {ACCOUNT_COLORS.map((option) => {
          const active = color === option;
          return (
            <PressableScale
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Pilih warna ${option}`}
              haptic="selection"
              scaleTo={0.92}
              onPress={() => setColor(option)}
              className={`w-11 h-11 rounded-full items-center justify-center border-2 ${
                active ? 'border-ink-light dark:border-ink-dark' : 'border-transparent'
              }`}
            >
              <View className="w-8 h-8 rounded-full" style={{ backgroundColor: option }} />
            </PressableScale>
          );
        })}
      </View>

      <View className="flex-row items-center justify-between rounded-control bg-surface-light dark:bg-surface-dark border border-hairline-light dark:border-hairline-dark px-4 py-3 mb-6">
        <View className="flex-1 pr-3">
          <AppText variant="body" className="font-medium">
            Hitung dalam net worth
          </AppText>
          <AppText variant="caption" tone="muted" className="mt-0.5">
            Saldo akun ini ikut dihitung di kekayaan bersih.
          </AppText>
        </View>
        <Switch
          accessibilityLabel="Hitung dalam net worth"
          value={includeInNetWorth}
          onValueChange={setIncludeInNetWorth}
          trackColor={{ false: colors.hairline, true: colors.accent }}
          thumbColor={colors.surface}
        />
      </View>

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

      {loaded && mode === 'edit' && account && (
        <Button
          title="Hapus akun"
          variant="ghost"
          onPress={handleDelete}
          className="mt-2"
          textTone="danger"
        />
      )}
    </Screen>
  );
}

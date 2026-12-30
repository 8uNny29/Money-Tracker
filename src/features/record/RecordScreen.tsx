import { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView as RNKeyboardAvoidingView,
  Platform,
  Switch,
  View,
} from 'react-native';
import {
  KeyboardAwareScrollView,
  KeyboardAvoidingView as KCKeyboardAvoidingView,
} from 'react-native-keyboard-controller';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useServices } from '@/src/data/services-context';
import { useAsyncData } from '@/src/data/hooks';
import { todayISO } from '@/src/lib/date';
import { formatMoney, isPositiveMoney, parseAmount, toAmountDigits } from '@/src/lib/money';
import { hapticSuccess, hapticWarning } from '@/src/lib/haptics';
import { errorMessage } from '@/src/data/services/errors';
import { isAutoCategory } from '@/src/db/schema';
import type { Account, Category } from '@/src/db/types';
import {
  AccountPicker,
  AmountInput,
  AppText,
  BottomActionBar,
  Button,
  CategoryPicker,
  DataState,
  HeroCard,
  Input,
  PressableScale,
  SegmentedControl,
  layout,
  notify,
  useThemeColors,
} from '@/src/ui';

type RecordKind = 'expense' | 'income' | 'transfer';

type RecordData = {
  accounts: Account[];
  categories: Category[];
};

const EMPTY: RecordData = { accounts: [], categories: [] };

const KIND_OPTIONS: { value: RecordKind; label: string }[] = [
  { value: 'expense', label: 'Pengeluaran' },
  { value: 'income', label: 'Pemasukan' },
  { value: 'transfer', label: 'Transfer' },
];

const SAVE_LABEL: Record<RecordKind, string> = {
  expense: 'Simpan pengeluaran',
  income: 'Simpan pemasukan',
  transfer: 'Simpan transfer',
};

type FieldErrors = {
  amount?: string;
  category?: string;
  account?: string;
};

function KeyboardShell({ children }: { children: React.ReactNode }) {
  if (Platform.OS === 'web') {
    return (
      <RNKeyboardAvoidingView behavior="padding" className="flex-1">
        {children}
      </RNKeyboardAvoidingView>
    );
  }
  return (
    <KCKeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      {children}
    </KCKeyboardAvoidingView>
  );
}

function parseMode(value: string | string[] | undefined): RecordKind {
  const mode = Array.isArray(value) ? value[0] : value;
  if (mode === 'income' || mode === 'transfer') return mode;
  return 'expense';
}

function paramString(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && raw.length > 0 ? raw : null;
}

export default function RecordScreen() {
  const services = useServices();
  const router = useRouter();
  const colors = useThemeColors();
  const params = useLocalSearchParams<{
    mode?: string;
    categoryId?: string;
    accountId?: string;
    amount?: string;
    note?: string;
  }>();

  const [kind, setKind] = useState<RecordKind>(() => parseMode(params.mode));
  const [amount, setAmount] = useState(() => {
    const initial = paramString(params.amount);
    return initial ? toAmountDigits(initial) : '';
  });
  const [categoryId, setCategoryId] = useState<string | null>(() => paramString(params.categoryId));
  const [bucket, setBucket] = useState<'needs' | 'wants'>('needs');
  const [accountId, setAccountId] = useState<string | null>(() => paramString(params.accountId));
  const [toAccountId, setToAccountId] = useState<string | null>(null);
  const [note, setNote] = useState(() => paramString(params.note) ?? '');
  const [isNonHalal, setIsNonHalal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const { data, loading, error, reload } = useAsyncData<RecordData>(
    async () => {
      const [accounts, categories] = await Promise.all([
        services.accounts.list(),
        services.categories.list(),
      ]);
      return { accounts, categories };
    },
    EMPTY,
    [services]
  );

  useEffect(() => {
    if (!data.accounts.length) return;
    // Default the source to the account with the most money so the transfer
    // has the best chance of succeeding without extra taps.
    const sorted = [...data.accounts].sort((a, b) => b.balance - a.balance);
    const source = sorted[0];
    setAccountId((current) =>
      current && data.accounts.some((account) => account.id === current) ? current : source.id
    );
    setToAccountId((current) => {
      if (current && data.accounts.some((account) => account.id === current)) return current;
      return data.accounts.find((account) => account.id !== source.id)?.id ?? null;
    });
  }, [data.accounts]);

  const incomeCategories = useMemo(
    () => data.categories.filter((category) => category.kind === 'income'),
    [data.categories]
  );
  const expenseCategories = useMemo(
    () => data.categories.filter((category) => category.kind === 'expense'),
    [data.categories]
  );

  const nonHalalCategory = (kind === 'income' ? incomeCategories : expenseCategories).find(
    (category) => category.systemKey === (kind === 'income' ? 'bunga_bank' : 'purifikasi_bunga')
  );

  const categories = useMemo(() => {
    if (kind === 'transfer') return [];
    if (kind === 'income') {
      return incomeCategories.filter(
        (category) => !category.systemKey && !isAutoCategory(category.id)
      );
    }
    return expenseCategories.filter(
      (category) =>
        !category.systemKey && !isAutoCategory(category.id) && category.bucket === bucket
    );
  }, [bucket, expenseCategories, incomeCategories, kind]);

  const clearErrors = () => setErrors((current) => (Object.keys(current).length ? {} : current));

  const handleKindChange = (value: RecordKind) => {
    setKind(value);
    setCategoryId(null);
    setIsNonHalal(false);
    setErrors({});
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/transactions');
    }
  };

  const handleSave = async () => {
    const parsed = parseAmount(amount);
    const nextErrors: FieldErrors = {};

    if (!isPositiveMoney(parsed)) {
      nextErrors.amount = 'Masukkan nominal lebih dari nol.';
    }

    if (kind === 'transfer') {
      if (!accountId) nextErrors.account = 'Pilih akun sumber.';
      if (!toAccountId) nextErrors.account = 'Pilih akun tujuan.';
      if (accountId && toAccountId && accountId === toAccountId) {
        nextErrors.account = 'Akun sumber dan tujuan harus berbeda.';
      }
    } else {
      if (!accountId) nextErrors.account = 'Pilih akun.';
      const resolvedCategoryId = isNonHalal ? nonHalalCategory?.id : categoryId;
      if (!resolvedCategoryId) nextErrors.category = 'Pilih kategori transaksi.';
    }

    if (Object.keys(nextErrors).length) {
      hapticWarning();
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      if (kind === 'transfer') {
        await services.transactionService.transfer({
          fromAccountId: accountId!,
          toAccountId: toAccountId!,
          amount: parsed,
          occurredOn: todayISO(),
          note,
        });
      } else {
        const resolvedCategoryId = isNonHalal ? nonHalalCategory?.id : categoryId;
        await services.transactionService.record({
          kind,
          accountId: accountId!,
          amount: parsed,
          categoryId: resolvedCategoryId!,
          bucket: kind === 'expense' && !isNonHalal ? bucket : null,
          occurredOn: todayISO(),
          note,
        });
      }
      hapticSuccess();
      goBack();
    } catch (cause) {
      notify('Gagal menyimpan', errorMessage(cause, 'Transaksi tidak tersimpan.'));
    } finally {
      setSaving(false);
    }
  };

  const fromAccount = data.accounts.find((account) => account.id === accountId);

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-canvas-light dark:bg-canvas-dark">
      <KeyboardShell>
        <View className="flex-row items-center px-5 pt-2 pb-1">
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Tutup"
            haptic="light"
            scaleTo={0.92}
            onPress={goBack}
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-surfaceAlt-light dark:bg-surfaceAlt-dark"
          >
            <Feather name="x" size={20} color={colors.muted} />
          </PressableScale>
          <AppText variant="subtitle" className="ml-3">
            Catat transaksi
          </AppText>
        </View>

        <DataState
          loading={loading}
          error={error}
          empty={false}
          onRetry={reload}
          emptyTitle=""
        >
          {data.accounts.length === 0 ? (
            <View className="flex-1 items-center justify-center px-8">
              <View className="w-16 h-16 rounded-full bg-accent-soft-light dark:bg-accent-soft-dark items-center justify-center mb-4">
                <Feather name="credit-card" size={26} color={colors.accent} />
              </View>
              <AppText variant="subtitle" className="text-center">
                Belum ada akun
              </AppText>
              <AppText variant="caption" tone="muted" className="text-center mt-2">
                Tambahkan dompet atau rekening dulu, lalu catat transaksi pertamamu.
              </AppText>
              <Button
                title="Tambah akun"
                onPress={() => router.replace('/accounts/create')}
                className="mt-6"
              />
            </View>
          ) : (
            <KeyboardAwareScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bottomOffset={24}
              contentContainerStyle={{ padding: layout.gutter, paddingBottom: layout.bottomInset.form }}
            >
              <SegmentedControl
                options={KIND_OPTIONS}
                value={kind}
                onChange={handleKindChange}
                className="mb-4"
              />

              <HeroCard className="mb-4">
                <AmountInput
                  variant="hero"
                  label="Nominal"
                  value={amount}
                  onChange={(digits) => {
                    setAmount(digits);
                    if (errors.amount) clearErrors();
                  }}
                  error={errors.amount}
                  autoFocus
                />
              </HeroCard>

              {kind === 'transfer' ? (
                <>
                  <AccountPicker
                    layout="chips"
                    accounts={data.accounts}
                    value={accountId}
                    onChange={(id) => {
                      setAccountId(id);
                      if (id === toAccountId) setToAccountId(null);
                      if (errors.account) clearErrors();
                    }}
                    label="Dari akun"
                  />
                  <AccountPicker
                    layout="chips"
                    accounts={data.accounts}
                    value={toAccountId}
                    onChange={(id) => {
                      setToAccountId(id);
                      if (errors.account) clearErrors();
                    }}
                    excludeId={accountId}
                    label="Ke akun"
                  />
                  {errors.account ? (
                    <AppText variant="caption" tone="danger" className="-mt-2 mb-4">
                      {errors.account}
                    </AppText>
                  ) : fromAccount ? (
                    <AppText variant="caption" tone="muted" className="-mt-2 mb-4">
                      Saldo tersedia {formatMoney(fromAccount.balance)}
                    </AppText>
                  ) : null}
                  <Input
                    label="Catatan"
                    value={note}
                    onChangeText={setNote}
                    placeholder="Opsional"
                  />
                </>
              ) : (
                <>
                  {kind === 'expense' && (
                    <>
                      <AppText variant="caption" className="mb-2 font-medium">
                        Kelompok
                      </AppText>
                      <SegmentedControl
                        options={[
                          { value: 'needs', label: 'Kebutuhan' },
                          { value: 'wants', label: 'Keinginan' },
                        ]}
                        value={bucket}
                        onChange={(value) => {
                          setBucket(value);
                          setCategoryId(null);
                          if (errors.category) clearErrors();
                        }}
                        className="mb-4"
                      />
                    </>
                  )}

                  <View className="flex-row items-center justify-between mb-4 rounded-control bg-surface-light dark:bg-surface-dark border border-hairline-light dark:border-hairline-dark px-4 py-3">
                    <View className="flex-1 pr-3">
                      <AppText variant="body" className="font-medium">
                        Bunga / dana non-halal
                      </AppText>
                      <AppText variant="caption" tone="muted" className="mt-0.5">
                        Saldo akun tetap berubah, tetapi tidak dihitung sebagai pemasukan atau
                        pengeluaran.
                      </AppText>
                    </View>
                    <Switch
                      accessibilityLabel="Bunga atau dana non-halal"
                      value={isNonHalal}
                      onValueChange={(value) => {
                        setIsNonHalal(value);
                        setCategoryId(null);
                        if (errors.category) clearErrors();
                      }}
                      trackColor={{ false: colors.hairline, true: colors.accent }}
                      thumbColor={colors.surface}
                    />
                  </View>

                  {isNonHalal ? (
                    <View className="mb-4 rounded-control bg-warning-soft-light dark:bg-warning-soft-dark px-4 py-3">
                      <AppText variant="caption" className="font-medium">
                        Kategori otomatis
                      </AppText>
                      <AppText variant="body" tone="warning" className="mt-1 font-medium">
                        {nonHalalCategory?.name ?? 'Kategori sistem tidak ditemukan'}
                      </AppText>
                    </View>
                  ) : (
                    <>
                      <CategoryPicker
                        categories={categories}
                        value={categoryId}
                        onChange={(id) => {
                          setCategoryId(id);
                          if (errors.category) clearErrors();
                        }}
                        emptyLabel="Belum ada kategori. Tambahkan lewat menu Planning."
                      />
                      {errors.category ? (
                        <AppText variant="caption" tone="danger" className="-mt-2 mb-4">
                          {errors.category}
                        </AppText>
                      ) : null}
                    </>
                  )}

                  <AccountPicker
                    layout="chips"
                    accounts={data.accounts}
                    value={accountId}
                    onChange={(id) => {
                      setAccountId(id);
                      if (errors.account) clearErrors();
                    }}
                    label="Akun"
                  />
                  {errors.account ? (
                    <AppText variant="caption" tone="danger" className="-mt-2 mb-4">
                      {errors.account}
                    </AppText>
                  ) : null}

                  <Input
                    label="Catatan"
                    value={note}
                    onChangeText={setNote}
                    placeholder="Opsional"
                  />
                </>
              )}
            </KeyboardAwareScrollView>
          )}
        </DataState>

        {data.accounts.length > 0 && (
          <BottomActionBar>
            <Button
              title={SAVE_LABEL[kind]}
              size="lg"
              onPress={handleSave}
              loading={saving}
              className="flex-1"
            />
          </BottomActionBar>
        )}
      </KeyboardShell>
    </SafeAreaView>
  );
}

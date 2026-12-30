import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { useAsyncData } from '@/src/data/hooks';
import { dayOfMonth, todayISO } from '@/src/lib/date';
import { isPositiveMoney, parseAmount } from '@/src/lib/money';
import { hapticSuccess, hapticWarning } from '@/src/lib/haptics';
import { errorMessage } from '@/src/data/services/errors';
import { isAutoCategory } from '@/src/db/schema';
import type { Account, Bucket, Category, RecurringFrequency } from '@/src/db/types';
import {
  AccountPicker,
  AmountInput,
  AppText,
  BottomActionBar,
  Button,
  CategoryPicker,
  DataState,
  Input,
  Screen,
  SectionHeader,
  SegmentedControl,
  layout,
  notify,
} from '@/src/ui';

type FormData = {
  accounts: Account[];
  categories: Category[];
};

const EMPTY: FormData = { accounts: [], categories: [] };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function RecurringFormScreen() {
  const services = useServices();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const ruleId = params.id ?? null;

  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [bucket, setBucket] = useState<Bucket>('needs');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDueOn, setNextDueOn] = useState(todayISO());
  const [isActive, setIsActive] = useState(true);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(ruleId === null);

  const { data, loading, error, reload } = useAsyncData<FormData>(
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

  const {
    data: existing,
    loading: loadingExisting,
    error: existingError,
  } = useAsyncData(
    () => (ruleId ? services.recurringService.getById(ruleId) : Promise.resolve(null)),
    null,
    [services, ruleId]
  );

  useEffect(() => {
    if (!data.accounts.length) return;
    setAccountId((current) =>
      current && data.accounts.some((account) => account.id === current)
        ? current
        : data.accounts[0].id
    );
  }, [data.accounts]);

  useEffect(() => {
    if (!ruleId || !existing) return;
    setKind(existing.kind);
    setName(existing.name);
    setAmount(String(Math.round(existing.amount)));
    setCategoryId(existing.categoryId);
    setAccountId(existing.accountId);
    setBucket(existing.bucket ?? 'needs');
    setFrequency(existing.frequency);
    setNextDueOn(existing.nextDueOn);
    setIsActive(existing.isActive);
    setNote(existing.note);
    setLoaded(true);
  }, [ruleId, existing]);

  const categories = useMemo(() => {
    const list = data.categories.filter(
      (category) =>
        category.kind === kind &&
        !category.systemKey &&
        !isAutoCategory(category.id) &&
        (kind === 'income' || category.bucket === bucket)
    );
    return list;
  }, [data.categories, kind, bucket]);

  const handleSave = async () => {
    if (!name.trim()) {
      hapticWarning();
      notify('Nama belum diisi', 'Beri nama jadwal rutin ini.');
      return;
    }
    const parsed = parseAmount(amount);
    if (!isPositiveMoney(parsed)) {
      hapticWarning();
      notify('Nominal belum valid', 'Masukkan nominal lebih dari nol.');
      return;
    }
    if (!categoryId) {
      hapticWarning();
      notify('Kategori belum dipilih', 'Pilih kategori transaksi.');
      return;
    }
    if (!accountId) {
      hapticWarning();
      notify('Akun belum dipilih', 'Pilih akun untuk jadwal ini.');
      return;
    }
    if (!ISO_DATE.test(nextDueOn.trim())) {
      hapticWarning();
      notify('Tanggal belum valid', 'Gunakan format YYYY-MM-DD.');
      return;
    }

    setSaving(true);
    try {
      const input = {
        name,
        kind,
        amount: parsed,
        categoryId,
        accountId,
        bucket: kind === 'expense' ? bucket : null,
        frequency,
        nextDueOn: nextDueOn.trim(),
        dueDay: frequency === 'monthly' ? dayOfMonth(nextDueOn.trim()) : null,
        isActive,
        note,
      };
      if (ruleId) {
        await services.recurringService.update(ruleId, input);
      } else {
        await services.recurringService.create(input);
      }
      hapticSuccess();
      router.back();
    } catch (cause) {
      notify('Gagal menyimpan', errorMessage(cause, 'Jadwal tidak tersimpan.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      edges={['bottom']}
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: layout.bottomInset.form } }}
      footer={
        !ruleId || loaded ? (
          <BottomActionBar>
            <Button title="Batal" variant="secondary" onPress={() => router.back()} className="flex-1" />
            <Button
              title={ruleId ? 'Simpan perubahan' : 'Buat jadwal'}
              onPress={handleSave}
              loading={saving}
              className="flex-[2]"
            />
          </BottomActionBar>
        ) : undefined
      }
    >
      <DataState loading={loading} error={error} empty={false} onRetry={reload} emptyTitle="">
        <SegmentedControl
          options={[
            { value: 'expense', label: 'Pengeluaran' },
            { value: 'income', label: 'Pemasukan' },
          ]}
          value={kind}
          onChange={(value) => {
            setKind(value);
            setCategoryId(null);
          }}
          className="mb-5"
        />

        <SectionHeader title="Detail" />
        <Input
          label="Nama jadwal"
          value={name}
          onChangeText={setName}
          placeholder="Contoh: Internet rumah"
        />
        <AmountInput label="Nominal" value={amount} onChange={setAmount} />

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
              }}
              className="mb-4"
            />
          </>
        )}

        <CategoryPicker
          categories={categories}
          value={categoryId}
          onChange={setCategoryId}
          emptyLabel="Belum ada kategori yang cocok."
        />

        <AccountPicker
          layout="chips"
          accounts={data.accounts}
          value={accountId}
          onChange={setAccountId}
          label="Akun"
        />

        <SectionHeader title="Jadwal" />
        <SegmentedControl
          options={[
            { value: 'monthly', label: 'Bulanan' },
            { value: 'weekly', label: 'Mingguan' },
          ]}
          value={frequency}
          onChange={setFrequency}
          className="mb-4"
        />
        <Input
          label="Jatuh tempo berikutnya"
          value={nextDueOn}
          onChangeText={setNextDueOn}
          placeholder="YYYY-MM-DD"
          hint="Pilih tanggal tagihan berikutnya. Tanggal akan maju otomatis setelah dicatat."
        />
        <Input label="Catatan" value={note} onChangeText={setNote} placeholder="Opsional" />

        {!loaded && ruleId && !loadingExisting && !existing && (
          <View className="mb-4 rounded-card border border-hairline-light dark:border-hairline-dark bg-surfaceAlt-light dark:bg-surfaceAlt-dark px-4 py-3">
            <AppText variant="body" className="font-medium">
              Jadwal tidak ditemukan
            </AppText>
            <AppText variant="caption" tone="muted" className="mt-1">
              {existingError ?? 'Jadwal ini mungkin sudah dihapus.'}
            </AppText>
          </View>
        )}

        {!loaded && ruleId && loadingExisting && (
          <AppText variant="caption" tone="muted" className="mb-4">
            Memuat jadwal...
          </AppText>
        )}
      </DataState>
    </Screen>
  );
}

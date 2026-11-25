import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { todayISO } from '@/src/lib/date';
import { isPositiveMoney, parseAmount } from '@/src/lib/money';
import type { Account, Category } from '@/src/db/types';
import { isAutoCategory } from '@/src/db/schema';
import { errorMessage } from '@/src/data/services/errors';
import {
  AccountPicker,
  AppText,
  Button,
  CategoryPicker,
  Input,
  SegmentedControl,
  Sheet,
  notify,
} from '@/src/ui';

type QuickAddSheetProps = {
  visible: boolean;
  accounts: Account[];
  incomeCategories: Category[];
  expenseCategories: Category[];
  onClose: () => void;
  onSaved: () => void;
};

export function QuickAddSheet({
  visible,
  accounts,
  incomeCategories,
  expenseCategories,
  onClose,
  onSaved,
}: QuickAddSheetProps) {
  const services = useServices();
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [bucket, setBucket] = useState<'needs' | 'wants'>('needs');
  const [accountId, setAccountId] = useState<string | null>(accounts[0]?.id ?? null);
  const [note, setNote] = useState('');
  const [isNonHalal, setIsNonHalal] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setAmount('');
    setCategoryId(null);
    setNote('');
    setKind('expense');
    setBucket('needs');
    setIsNonHalal(false);
    setAccountId(accounts[0]?.id ?? null);
  }, [visible, accounts]);

  const nonHalalCategory = (kind === 'income' ? incomeCategories : expenseCategories).find(
    (category) => category.systemKey === (kind === 'income' ? 'bunga_bank' : 'purifikasi_bunga')
  );

  const categories = kind === 'expense'
    ? expenseCategories.filter(
        (category) =>
          !category.systemKey && !isAutoCategory(category.id) && category.bucket === bucket
      )
    : incomeCategories.filter(
        (category) => !category.systemKey && !isAutoCategory(category.id)
      );

  const reset = () => {
    setAmount('');
    setCategoryId(null);
    setNote('');
    setKind('expense');
    setBucket('needs');
    setIsNonHalal(false);
    setAccountId(accounts[0]?.id ?? null);
  };

  const handleSave = async () => {
    const parsed = parseAmount(amount);
    if (!isPositiveMoney(parsed)) {
      notify('Nominal belum valid', 'Masukkan nominal lebih dari nol.');
      return;
    }
    if (!accountId) {
      notify('Akun belum dipilih', 'Pilih akun sumber dana.');
      return;
    }

    const resolvedCategoryId = isNonHalal ? nonHalalCategory?.id : categoryId;
    if (!resolvedCategoryId) {
      notify('Kategori belum dipilih', 'Pilih kategori transaksi.');
      return;
    }

    setSaving(true);
    try {
      await services.transactionService.record({
        kind,
        accountId,
        amount: parsed,
        categoryId: resolvedCategoryId,
        bucket: kind === 'expense' && !isNonHalal ? bucket : null,
        occurredOn: todayISO(),
        note,
      });
      reset();
      onSaved();
      onClose();
    } catch (error) {
      notify('Gagal menyimpan', errorMessage(error, 'Transaksi tidak tersimpan.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Catat transaksi">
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
        className="mb-4"
      />

      <Input
        label="Nominal"
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
        placeholder="0"
        inputMode="numeric"
      />

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isNonHalal }}
        onPress={() => setIsNonHalal((value) => !value)}
        className="flex-row items-start mb-4"
      >
        <View
          className={`w-6 h-6 rounded border-2 mr-3 mt-0.5 items-center justify-center ${
            isNonHalal
              ? 'bg-accent-light dark:bg-accent-dark border-accent-light dark:border-accent-dark'
              : 'border-hairline-light dark:border-hairline-dark'
          }`}
        >
          {isNonHalal && (
            <AppText variant="caption" tone="inverse">
              ✓
            </AppText>
          )}
        </View>
        <View className="flex-1">
          <AppText variant="body">Bunga / dana non-halal</AppText>
          <AppText variant="caption" tone="muted" className="mt-0.5">
            Saldo akun tetap berubah, tetapi tidak dihitung sebagai pemasukan atau pengeluaran.
          </AppText>
        </View>
      </Pressable>

      {isNonHalal ? (
        <View className="mb-4">
          <AppText variant="caption" className="font-medium">
            Kategori otomatis
          </AppText>
          <AppText variant="body" tone="accent" className="mt-1">
            {nonHalalCategory?.name ?? 'Kategori sistem tidak ditemukan'}
          </AppText>
        </View>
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
                }}
                className="mb-4"
              />
            </>
          )}

          <CategoryPicker
            categories={categories}
            value={categoryId}
            onChange={setCategoryId}
            emptyLabel="Belum ada kategori. Tambahkan lewat menu Alat."
          />
        </>
      )}

      <AccountPicker accounts={accounts} value={accountId} onChange={setAccountId} />

      <Input label="Catatan" value={note} onChangeText={setNote} placeholder="Opsional" />

      <Button title="Simpan transaksi" onPress={handleSave} loading={saving} className="mt-2" />
    </Sheet>
  );
}

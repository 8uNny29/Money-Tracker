import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useServices } from '@/src/data/services-context';
import { isPositiveMoney, parseAmount } from '@/src/lib/money';
import { hapticSuccess, hapticWarning } from '@/src/lib/haptics';
import { errorMessage } from '@/src/data/services/errors';
import type { SavingsCategory } from '@/src/db/types';
import {
  AmountInput,
  AppText,
  BottomActionBar,
  Button,
  Input,
  Screen,
  SectionHeader,
  SegmentedControl,
  layout,
  notify,
} from '@/src/ui';

export function SavingsTargetFormScreen() {
  const services = useServices();
  const router = useRouter();
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetOn, setTargetOn] = useState('');
  const [category, setCategory] = useState<SavingsCategory>('emergency_fund');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      hapticWarning();
      notify('Nama belum diisi', 'Beri nama target tabungan.');
      return;
    }
    const parsedTarget = parseAmount(targetAmount);
    if (!isPositiveMoney(parsedTarget)) {
      hapticWarning();
      notify('Nominal belum valid', 'Masukkan target lebih dari nol.');
      return;
    }

    setSaving(true);
    try {
      await services.targets.insert({
        name,
        targetAmount: parsedTarget,
        currentAmount: parseAmount(currentAmount),
        targetOn: targetOn.trim() || null,
        category,
      });
      hapticSuccess();
      router.back();
    } catch (cause) {
      notify('Gagal menyimpan', errorMessage(cause, 'Target tidak tersimpan.'));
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
        <BottomActionBar>
          <Button title="Batal" variant="secondary" onPress={() => router.back()} className="flex-1" />
          <Button title="Buat target" onPress={handleSave} loading={saving} className="flex-[2]" />
        </BottomActionBar>
      }
    >
      <SectionHeader title="Tujuan" />
      <Input label="Nama target" value={name} onChangeText={setName} placeholder="Contoh: Dana darurat" />

      <AppText variant="caption" className="mb-2 font-medium">
        Jenis target
      </AppText>
      <SegmentedControl
        options={[
          { value: 'emergency_fund', label: 'Darurat' },
          { value: 'purchase', label: 'Pembelian' },
          { value: 'investment', label: 'Investasi' },
        ]}
        value={category}
        onChange={setCategory}
        className="mb-5"
      />

      <SectionHeader title="Nominal & waktu" />
      <AmountInput label="Target nominal" value={targetAmount} onChange={setTargetAmount} />
      <AmountInput
        label="Dana terkumpul saat ini"
        value={currentAmount}
        onChange={setCurrentAmount}
      />
      <Input
        label="Target tanggal"
        value={targetOn}
        onChangeText={setTargetOn}
        placeholder="YYYY-MM-DD (opsional)"
      />
    </Screen>
  );
}

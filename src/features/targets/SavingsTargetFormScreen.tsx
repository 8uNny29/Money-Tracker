import { useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { isPositiveMoney, parseAmount } from '@/src/lib/money';
import { errorMessage } from '@/src/data/services/errors';
import type { SavingsCategory } from '@/src/db/types';
import {
  AppText,
  Button,
  Input,
  Screen,
  SegmentedControl,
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
      notify('Nama belum diisi', 'Beri nama target tabungan.');
      return;
    }
    const parsedTarget = parseAmount(targetAmount);
    if (!isPositiveMoney(parsedTarget)) {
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
      scrollProps={{ contentContainerStyle: { flexGrow: 1, padding: 16, paddingBottom: 32 } }}
    >
      <AppText variant="title" className="mb-4">
        Target baru
      </AppText>

      <Input label="Nama target" value={name} onChangeText={setName} placeholder="Contoh: Dana darurat" />
      <Input
        label="Target nominal"
        value={targetAmount}
        onChangeText={setTargetAmount}
        keyboardType="numeric"
        placeholder="0"
      />
      <Input
        label="Dana terkumpul saat ini"
        value={currentAmount}
        onChangeText={setCurrentAmount}
        keyboardType="numeric"
        placeholder="0"
      />
      <Input
        label="Target tanggal"
        value={targetOn}
        onChangeText={setTargetOn}
        placeholder="YYYY-MM-DD (opsional)"
      />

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
        className="mb-4"
      />

      <View className="mt-2">
        <Button title="Buat target" onPress={handleSave} loading={saving} />
        <Button title="Batal" variant="ghost" onPress={() => router.back()} className="mt-3" />
      </View>
    </Screen>
  );
}

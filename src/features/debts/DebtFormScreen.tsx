import { useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { isPositiveMoney, parseAmount } from '@/src/lib/money';
import { errorMessage } from '@/src/data/services/errors';
import type { DebtDirection } from '@/src/db/types';
import {
  AppText,
  Button,
  Input,
  Screen,
  SegmentedControl,
  notify,
} from '@/src/ui';

export function DebtFormScreen() {
  const services = useServices();
  const router = useRouter();
  const [direction, setDirection] = useState<DebtDirection>('owed_by_me');
  const [personName, setPersonName] = useState('');
  const [principal, setPrincipal] = useState('');
  const [bucket, setBucket] = useState<'needs' | 'wants'>('needs');
  const [dueOn, setDueOn] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!personName.trim()) {
      notify('Nama belum diisi', 'Sebutkan dengan siapa utang ini.');
      return;
    }
    const parsed = parseAmount(principal);
    if (!isPositiveMoney(parsed)) {
      notify('Nominal belum valid', 'Masukkan nominal lebih dari nol.');
      return;
    }

    setSaving(true);
    try {
      await services.debtService.create({
        personName,
        direction,
        principal: parsed,
        bucket: direction === 'owed_by_me' ? bucket : null,
        dueOn: dueOn.trim() || null,
        note,
      });
      router.back();
    } catch (cause) {
      notify('Gagal menyimpan', errorMessage(cause, 'Catatan tidak tersimpan.'));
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
        Catatan utang
      </AppText>

      <SegmentedControl
        options={[
          { value: 'owed_by_me', label: 'Saya berutang' },
          { value: 'owed_to_me', label: 'Saya piutang' },
        ]}
        value={direction}
        onChange={setDirection}
        className="mb-4"
      />

      <Input
        label="Nama orang"
        value={personName}
        onChangeText={setPersonName}
        placeholder="Contoh: Budi"
      />
      <Input
        label="Nominal"
        value={principal}
        onChangeText={setPrincipal}
        keyboardType="numeric"
        placeholder="0"
      />

      {direction === 'owed_by_me' && (
        <>
          <AppText variant="caption" className="mb-2 font-medium">
            Kelompok pengeluaran
          </AppText>
          <SegmentedControl
            options={[
              { value: 'needs', label: 'Kebutuhan' },
              { value: 'wants', label: 'Keinginan' },
            ]}
            value={bucket}
            onChange={setBucket}
            className="mb-4"
          />
        </>
      )}

      <Input
        label="Jatuh tempo"
        value={dueOn}
        onChangeText={setDueOn}
        placeholder="YYYY-MM-DD (opsional)"
      />
      <Input label="Catatan" value={note} onChangeText={setNote} placeholder="Opsional" />

      <View className="mt-2">
        <Button title="Simpan" onPress={handleSave} loading={saving} />
        <Button title="Batal" variant="ghost" onPress={() => router.back()} className="mt-3" />
      </View>
    </Screen>
  );
}

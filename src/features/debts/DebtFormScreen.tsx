import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useServices } from '@/src/data/services-context';
import { isPositiveMoney, parseAmount } from '@/src/lib/money';
import { hapticSuccess, hapticWarning } from '@/src/lib/haptics';
import { errorMessage } from '@/src/data/services/errors';
import type { DebtDirection } from '@/src/db/types';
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
      hapticWarning();
      notify('Nama belum diisi', 'Sebutkan dengan siapa utang ini.');
      return;
    }
    const parsed = parseAmount(principal);
    if (!isPositiveMoney(parsed)) {
      hapticWarning();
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
      hapticSuccess();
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
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: layout.bottomInset.form } }}
      footer={
        <BottomActionBar>
          <Button title="Batal" variant="secondary" onPress={() => router.back()} className="flex-1" />
          <Button title="Simpan" onPress={handleSave} loading={saving} className="flex-[2]" />
        </BottomActionBar>
      }
    >
      <SegmentedControl
        options={[
          { value: 'owed_by_me', label: 'Saya berutang' },
          { value: 'owed_to_me', label: 'Saya piutang' },
        ]}
        value={direction}
        onChange={setDirection}
        className="mb-5"
      />

      <SectionHeader title="Detail" />
      <Input
        label="Nama orang"
        value={personName}
        onChangeText={setPersonName}
        placeholder="Contoh: Budi"
      />
      <AmountInput label="Nominal" value={principal} onChange={setPrincipal} />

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
            className="mb-5"
          />
        </>
      )}

      <SectionHeader title="Tambahan" />
      <Input
        label="Jatuh tempo"
        value={dueOn}
        onChangeText={setDueOn}
        placeholder="YYYY-MM-DD (opsional)"
      />
      <Input label="Catatan" value={note} onChangeText={setNote} placeholder="Opsional" />
    </Screen>
  );
}

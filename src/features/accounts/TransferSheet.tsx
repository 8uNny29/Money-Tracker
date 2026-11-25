import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { todayISO } from '@/src/lib/date';
import { formatMoney, isPositiveMoney, parseAmount } from '@/src/lib/money';
import { errorMessage } from '@/src/data/services/errors';
import type { Account } from '@/src/db/types';
import {
  AccountPicker,
  Button,
  Input,
  Sheet,
  notify,
} from '@/src/ui';

type TransferSheetProps = {
  visible: boolean;
  accounts: Account[];
  onClose: () => void;
  onSaved: () => void;
};

export function TransferSheet({ visible, accounts, onClose, onSaved }: TransferSheetProps) {
  const services = useServices();
  const [fromId, setFromId] = useState<string | null>(accounts[0]?.id ?? null);
  const [toId, setToId] = useState<string | null>(accounts[1]?.id ?? null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    // Default to the account with the most money as the source, and the first
    // other account as the destination. Picking accounts[0] blindly can select
    // an empty account and make the transfer fail for no visible reason.
    const sorted = [...accounts].sort((a, b) => b.balance - a.balance);
    const source = sorted[0] ?? null;
    const destination = accounts.find((account) => account.id !== source?.id) ?? null;
    setFromId(source?.id ?? null);
    setToId(destination?.id ?? null);
    setAmount('');
    setNote('');
  }, [visible, accounts]);

  const handleSave = async () => {
    const parsed = parseAmount(amount);
    if (!fromId || !toId) {
      notify('Akun belum lengkap', 'Pilih akun sumber dan akun tujuan.');
      return;
    }
    if (fromId === toId) {
      notify('Akun sama', 'Akun sumber dan tujuan harus berbeda.');
      return;
    }
    if (!isPositiveMoney(parsed)) {
      notify('Nominal belum valid', 'Masukkan nominal lebih dari nol.');
      return;
    }

    const source = accounts.find((account) => account.id === fromId);
    if (source && source.balance < parsed) {
      notify(
        'Saldo tidak cukup',
        `Saldo ${source.name} ${formatMoney(source.balance)}, nominal transfer ${formatMoney(parsed)}.`
      );
      return;
    }

    setSaving(true);
    try {
      await services.transactionService.transfer({
        fromAccountId: fromId,
        toAccountId: toId,
        amount: parsed,
        occurredOn: todayISO(),
        note,
      });
      onSaved();
      onClose();
    } catch (cause) {
      notify('Transfer gagal', errorMessage(cause, 'Transfer tidak berhasil.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Transfer saldo">
      <AccountPicker
        accounts={accounts}
        value={fromId}
        onChange={(id) => {
          setFromId(id);
          if (id === toId) setToId(null);
        }}
        label="Dari akun"
      />
      <AccountPicker
        accounts={accounts}
        value={toId}
        onChange={setToId}
        excludeId={fromId}
        label="Ke akun"
      />
      <Input
        label="Nominal"
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
        placeholder="0"
      />
      <Input label="Catatan" value={note} onChangeText={setNote} placeholder="Opsional" />

      <View className="mt-2">
        <Button title="Transfer" onPress={handleSave} loading={saving} />
      </View>
    </Sheet>
  );
}

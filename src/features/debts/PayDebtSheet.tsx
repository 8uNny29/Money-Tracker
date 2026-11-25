import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { formatMoney, isPositiveMoney, parseAmount } from '@/src/lib/money';
import { errorMessage } from '@/src/data/services/errors';
import type { Account, Debt } from '@/src/db/types';
import {
  AccountPicker,
  AppText,
  Button,
  Input,
  Sheet,
  notify,
} from '@/src/ui';

type PayDebtSheetProps = {
  debt: Debt | null;
  accounts: Account[];
  onClose: () => void;
  onSaved: () => void;
  defaultDate: string;
};

export function PayDebtSheet({
  debt,
  accounts,
  onClose,
  onSaved,
  defaultDate,
}: PayDebtSheetProps) {
  const services = useServices();
  const [accountId, setAccountId] = useState<string | null>(accounts[0]?.id ?? null);
  const [amount, setAmount] = useState('');
  const [paidOn, setPaidOn] = useState(defaultDate);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!debt) return;
    setAccountId(accounts[0]?.id ?? null);
    setAmount(String(debt.remaining));
    setPaidOn(defaultDate);
    setNote('');
  }, [debt, accounts, defaultDate]);

  const isDebt = debt?.direction === 'owed_by_me';

  const handleSave = async () => {
    if (!debt || !accountId) return;
    const parsed = parseAmount(amount);

    if (!isPositiveMoney(parsed)) {
      notify('Nominal belum valid', 'Masukkan nominal lebih dari nol.');
      return;
    }
    if (parsed > debt.remaining) {
      notify('Nominal terlalu besar', `Sisa yang belum dibayar ${debt.remaining}.`);
      return;
    }

    setSaving(true);
    try {
      await services.debtService.pay({
        debtId: debt.id,
        accountId,
        amount: parsed,
        paidOn,
        note,
      });
      onSaved();
      onClose();
    } catch (cause) {
      notify('Pembayaran gagal', errorMessage(cause, 'Pembayaran tidak tercatat.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      visible={debt !== null}
      onClose={onClose}
      title={isDebt ? 'Bayar utang' : 'Terima piutang'}
    >
      {debt && (
        <>
          <View className="mb-4">
            <AppText variant="subtitle">{debt.personName}</AppText>
            <AppText variant="caption" tone="muted" className="mt-1">
              Sisa {formatMoney(debt.remaining)} dari total {formatMoney(debt.principal)}
            </AppText>
          </View>

          <AccountPicker
            accounts={accounts}
            value={accountId}
            onChange={setAccountId}
            label={isDebt ? 'Bayar dari akun' : 'Terima ke akun'}
          />

          <Input
            label="Nominal"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="0"
          />
          <Input
            label="Tanggal"
            value={paidOn}
            onChangeText={setPaidOn}
            placeholder="YYYY-MM-DD"
          />
          <Input label="Catatan" value={note} onChangeText={setNote} placeholder="Opsional" />

          <Button
            title={isDebt ? 'Konfirmasi bayar' : 'Konfirmasi terima'}
            onPress={handleSave}
            loading={saving}
            className="mt-2"
          />
        </>
      )}
    </Sheet>
  );
}

import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useServices } from '@/src/data/services-context';
import { formatMoney, isPositiveMoney, parseAmount } from '@/src/lib/money';
import { hapticSuccess, hapticWarning } from '@/src/lib/haptics';
import { errorMessage } from '@/src/data/services/errors';
import type { Account, Debt } from '@/src/db/types';
import {
  AccountPicker,
  AmountInput,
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
    setAmount(String(Math.round(debt.remaining)));
    setPaidOn(defaultDate);
    setNote('');
  }, [debt, accounts, defaultDate]);

  const isDebt = debt?.direction === 'owed_by_me';

  const handleSave = async () => {
    if (!debt || !accountId) return;
    const parsed = parseAmount(amount);

    if (!isPositiveMoney(parsed)) {
      hapticWarning();
      notify('Nominal belum valid', 'Masukkan nominal lebih dari nol.');
      return;
    }
    if (parsed > debt.remaining) {
      hapticWarning();
      notify('Nominal terlalu besar', `Sisa yang belum dibayar ${formatMoney(debt.remaining)}.`);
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
      hapticSuccess();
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
      footer={
        debt ? (
          <Button
            title={isDebt ? 'Konfirmasi bayar' : 'Konfirmasi terima'}
            onPress={handleSave}
            loading={saving}
          />
        ) : undefined
      }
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

          <AmountInput label="Nominal" value={amount} onChange={setAmount} />
          <Input
            label="Tanggal"
            value={paidOn}
            onChangeText={setPaidOn}
            placeholder="YYYY-MM-DD"
          />
          <Input label="Catatan" value={note} onChangeText={setNote} placeholder="Opsional" />
        </>
      )}
    </Sheet>
  );
}

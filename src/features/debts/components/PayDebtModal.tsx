import { Modal, View, TouchableOpacity, Alert, ScrollView, Keyboard, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { ThemedText } from '@/src/components/ThemedText';
import { Button } from '@/src/components/Button';
import { Input } from '@/src/components/Input';
import { formatCurrency } from '@/src/utils/formatters';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import { useDebtRepository } from '@/src/db/repositories/debtRepository';
import type { Debt, Account } from '@/src/db/schema';
import { Feather } from '@expo/vector-icons';
import { DesignSystem } from '@/constants/designSystem';

interface PayDebtModalProps {
  visible: boolean;
  debt: Debt | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function PayDebtModal({ visible, debt, onClose, onSuccess }: PayDebtModalProps) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [remainingAmount, setRemainingAmount] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const insets = useSafeAreaInsets();

  const accountRepo = useAccountRepository();
  const transactionRepo = useTransactionRepository();
  const debtRepo = useDebtRepository();

  useEffect(() => {
    if (visible && debt) {
      loadAccounts();
      const remaining = debt.amount - debt.paidAmount;
      setRemainingAmount(remaining);
      setAmount(remaining.toString());
      setCategory(debt.type === 'debt' ? 'Utang' : 'Piutang');
      setNote(`${debt.type === 'debt' ? 'Bayar utang' : 'Terima piutang'} - ${debt.personName}`);
      setDate(new Date().toISOString().split('T')[0]);
    }
  }, [visible, debt]);

  useEffect(() => {
    const showListener = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });

    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  const loadAccounts = async () => {
    try {
      const data = await accountRepo.getAllAccounts();
      setAccounts(data);
      if (data.length > 0 && !selectedAccountId) {
        setSelectedAccountId(data[0].id);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load accounts');
    }
  };

  const handleConfirm = async () => {
    if (!debt || !selectedAccountId) return;

    const paymentAmount = parseFloat(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      Alert.alert('Error', 'Masukkan nominal yang valid');
      return;
    }

    if (paymentAmount > remainingAmount) {
      Alert.alert('Error', `Nominal melebihi sisa ${debt.type === 'debt' ? 'utang' : 'piutang'} (${formatCurrency(remainingAmount)})`);
      return;
    }

    const selectedAccount = accounts.find(a => a.id === selectedAccountId);
    if (!selectedAccount) {
      Alert.alert('Error', 'Please select an account');
      return;
    }

    if (debt.type === 'debt' && selectedAccount.balance < paymentAmount) {
      Alert.alert(
        'Saldo Tidak Cukup',
        `Saldo akun ${selectedAccount.name} (${formatCurrency(selectedAccount.balance)}) kurang dari nominal pembayaran (${formatCurrency(paymentAmount)}). Lanjutkan?`,
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Lanjutkan', onPress: () => processPayment(paymentAmount) },
        ]
      );
    } else {
      processPayment(paymentAmount);
    }
  };

  const processPayment = async (paymentAmount: number) => {
    if (!debt || !selectedAccountId) return;

    setLoading(true);
    try {
      const transactionType = debt.type === 'debt' ? 'expense' : 'income';

      await transactionRepo.createTransaction({
        accountId: selectedAccountId,
        amount: paymentAmount,
        type: transactionType,
        category,
        date,
        note,
        debtId: debt.id,
        bucket: debt.type === 'debt' ? debt.bucket : undefined,
      });

      await debtRepo.addPayment(debt.id, paymentAmount);

      Alert.alert('Berhasil', `Pembayaran ${debt.type === 'debt' ? 'utang' : 'piutang'} berhasil dicatat`);
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Payment failed:', error);
      Alert.alert('Error', 'Gagal memproses pembayaran');
    } finally {
      setLoading(false);
    }
  };

  if (!debt) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/50">
        <View
          className="bg-white dark:bg-stone-950 border-t border-stone-200 dark:border-stone-800 p-6 max-h-[85%]"
          style={{ paddingBottom: Math.max(insets.bottom, 24) + keyboardHeight }}
        >
          <View className="flex-row justify-between items-center mb-medium">
            <ThemedText variant="title">
              {debt.type === 'debt' ? 'Bayar Utang' : 'Terima Piutang'}
            </ThemedText>
            <TouchableOpacity onPress={onClose}>
              <Feather name="x" size={24} color={DesignSystem.colors.ui.light.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View className="mb-medium p-3 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
              <ThemedText variant="caption">
                {debt.personName}
              </ThemedText>
              <ThemedText variant="subtitle" className="mt-1">
                Sisa: {formatCurrency(remainingAmount)}
              </ThemedText>
            </View>

            <ThemedText variant="subtitle" className="mb-small">
              Pilih Akun
            </ThemedText>
            <View className="flex-row flex-wrap mb-medium">
              {accounts.map((acc) => (
                <TouchableOpacity
                  key={acc.id}
                  onPress={() => setSelectedAccountId(acc.id)}
                  className="px-4 py-2 mr-2 mb-2 flex-row items-center border border-stone-200 dark:border-stone-800"
                  style={selectedAccountId === acc.id ? { backgroundColor: DesignSystem.colors.accent.primary } : {}}
                >
                  <View className="w-4 h-4 rounded-full mr-2" style={{ backgroundColor: acc.color }} />
                  <Text className={selectedAccountId === acc.id ? 'text-white' : 'text-stone-900 dark:text-stone-50'}>
                    {acc.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input
              label="Nominal Pembayaran"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="0"
            />

            <Input
              label="Tanggal (YYYY-MM-DD)"
              value={date}
              onChangeText={setDate}
            />

            <Input
              label="Catatan"
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={2}
            />

            <Button
              title="Konfirmasi Pembayaran"
              onPress={handleConfirm}
              disabled={loading}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

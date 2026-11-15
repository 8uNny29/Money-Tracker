import { Modal, View, TouchableOpacity, Alert, ScrollView, Keyboard } from 'react-native';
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

    // Warning if balance insufficient (only for debt payment, not receivable)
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
      // Create transaction
      // debt payment = expense (money out), receivable collection = income (money in)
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

      // Update debt paid amount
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
          <View className="bg-white dark:bg-gray-900 rounded-t-3xl p-6 max-h-[85%]" style={{ paddingBottom: Math.max(insets.bottom, 24) + keyboardHeight }}>
            <View className="flex-row justify-between items-center mb-4">
              <ThemedText variant="title">
                {debt.type === 'debt' ? 'Bayar Utang' : 'Terima Piutang'}
              </ThemedText>
              <TouchableOpacity onPress={onClose}>
                <Feather name="x" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Debt Info */}
              <View className={`p-4 rounded-lg mb-4 ${
                debt.type === 'debt' ? 'bg-red-50 dark:bg-red-900/20' : 'bg-green-50 dark:bg-green-900/20'
              }`}>
                <ThemedText variant="subtitle">{debt.personName}</ThemedText>
                <View className="flex-row items-center gap-2 mt-1">
                  <View className={`px-2 py-1 rounded ${
                    debt.type === 'debt' ? 'bg-red-600' : 'bg-green-600'
                  }`}>
                    <ThemedText variant="caption" className="text-white">
                      {debt.type === 'debt' ? 'Utang' : 'Piutang'}
                    </ThemedText>
                  </View>
                </View>
                <View className="mt-2">
                  <ThemedText variant="caption">Total: {formatCurrency(debt.amount)}</ThemedText>
                  <ThemedText variant="caption">Sudah dibayar: {formatCurrency(debt.paidAmount)}</ThemedText>
                  <ThemedText variant="body" className="font-bold mt-1">
                    Sisa: {formatCurrency(remainingAmount)}
                  </ThemedText>
                </View>
              </View>

              {/* Account Selection */}
              <View className="mb-4">
                <ThemedText variant="subtitle" className="mb-2">
                  {debt.type === 'debt' ? 'Bayar dari Akun' : 'Terima ke Akun'}
                </ThemedText>
                {accounts.map(account => (
                  <TouchableOpacity
                    key={account.id}
                    onPress={() => setSelectedAccountId(account.id)}
                    className={`p-3 rounded-lg mb-2 flex-row justify-between items-center ${
                      selectedAccountId === account.id
                        ? 'bg-blue-100 dark:bg-blue-900/40 border-2 border-blue-600'
                        : 'bg-gray-100 dark:bg-gray-800'
                    }`}
                  >
                    <View className="flex-row items-center">
                      <View
                        className="w-4 h-4 rounded-full mr-3"
                        style={{ backgroundColor: account.color }}
                      />
                      <View>
                        <ThemedText variant="body">{account.name}</ThemedText>
                        <ThemedText variant="caption">{formatCurrency(account.balance)}</ThemedText>
                      </View>
                    </View>
                    {selectedAccountId === account.id && (
                      <Feather name="check-circle" size={20} color="#2563EB" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>

              {/* Amount */}
              <Input
                label="Nominal Pembayaran"
                value={amount}
                onChangeText={setAmount}
                placeholder="0"
                keyboardType="numeric"
              />

              {/* Date */}
              <Input
                label="Tanggal"
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
              />

              {/* Category */}
              <Input
                label="Kategori"
                value={category}
                onChangeText={setCategory}
                placeholder="Kategori transaksi"
              />

              {/* Note */}
              <Input
                label="Catatan"
                value={note}
                onChangeText={setNote}
                placeholder="Catatan tambahan"
                multiline
              />
            </ScrollView>

            {/* Actions */}
            <View className="flex-row gap-3 mt-4">
              <Button title="Batal" onPress={onClose} variant="secondary" style={{ flex: 1 }} />
              <Button
                title={loading ? 'Memproses...' : 'Konfirmasi Bayar'}
                onPress={handleConfirm}
                disabled={loading || !selectedAccountId}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
    </Modal>
  );
}

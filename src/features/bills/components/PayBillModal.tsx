import { Modal, View, TouchableOpacity, Alert, ScrollView, Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { ThemedText } from '@/src/components/ThemedText';
import { Button } from '@/src/components/Button';
import { Input } from '@/src/components/Input';
import { formatCurrency } from '@/src/utils/formatters';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import { useBillRepository } from '@/src/db/repositories/billRepository';
import type { Bill, Account } from '@/src/db/schema';
import { Feather } from '@expo/vector-icons';

interface PayBillModalProps {
  visible: boolean;
  bill: Bill | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function PayBillModal({ visible, bill, onClose, onSuccess }: PayBillModalProps) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const insets = useSafeAreaInsets();

  const accountRepo = useAccountRepository();
  const transactionRepo = useTransactionRepository();
  const billRepo = useBillRepository();

  useEffect(() => {
    if (visible && bill) {
      loadAccounts();
      setCategory(bill.category);
      setNote(`Pembayaran: ${bill.title}`);
      setDate(new Date().toISOString().split('T')[0]);
    }
  }, [visible, bill]);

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
    if (!bill || !selectedAccountId) return;

    const selectedAccount = accounts.find(a => a.id === selectedAccountId);
    if (!selectedAccount) {
      Alert.alert('Error', 'Please select an account');
      return;
    }

    // Warning if balance insufficient
    if (selectedAccount.balance < bill.amount) {
      Alert.alert(
        'Saldo Tidak Cukup',
        `Saldo akun ${selectedAccount.name} (${formatCurrency(selectedAccount.balance)}) kurang dari nominal tagihan (${formatCurrency(bill.amount)}). Lanjutkan?`,
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Lanjutkan', onPress: () => processPayment() },
        ]
      );
    } else {
      processPayment();
    }
  };

  const processPayment = async () => {
    if (!bill || !selectedAccountId) return;

    setLoading(true);
    try {
      // Create transaction
      await transactionRepo.createTransaction({
        accountId: selectedAccountId,
        amount: bill.amount,
        type: 'expense',
        category,
        date,
        note,
        billId: bill.id,
      });

      // Mark bill as paid
      await billRepo.markAsPaid(bill.id, date);

      Alert.alert('Berhasil', 'Tagihan berhasil dibayar');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Payment failed:', error);
      Alert.alert('Error', 'Gagal memproses pembayaran');
    } finally {
      setLoading(false);
    }
  };

  if (!bill) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white dark:bg-gray-900 rounded-t-3xl p-6 max-h-[85%]" style={{ paddingBottom: Math.max(insets.bottom, 24) + keyboardHeight }}>
            <View className="flex-row justify-between items-center mb-4">
              <ThemedText variant="title">Bayar Tagihan</ThemedText>
              <TouchableOpacity onPress={onClose}>
                <Feather name="x" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Bill Info */}
              <View className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg mb-4">
                <ThemedText variant="subtitle">{bill.title}</ThemedText>
                <ThemedText variant="body" className="font-bold text-blue-600 dark:text-blue-400 mt-1">
                  {formatCurrency(bill.amount)}
                </ThemedText>
                <ThemedText variant="caption">
                  Jatuh tempo: Tanggal {bill.dueDate} - {bill.frequency === 'monthly' ? 'Bulanan' : 'Tahunan'}
                </ThemedText>
              </View>

              {/* Account Selection */}
              <View className="mb-4">
                <ThemedText variant="subtitle" className="mb-2">
                  Bayar dari Akun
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

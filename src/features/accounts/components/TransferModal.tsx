import { View, Modal, ScrollView, TouchableOpacity, Text, Alert, Pressable, Keyboard } from 'react-native';
import { useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import type { Account } from '@/src/db/schema';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { Button } from '@/src/components/Button';
import { getTodayISO, formatCurrency } from '@/src/utils/formatters';
import { Feather } from '@expo/vector-icons';

type TransferModalProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  accounts: Account[];
};

export function TransferModal({ visible, onClose, onSuccess, accounts }: TransferModalProps) {
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const insets = useSafeAreaInsets();
  const txRepo = useTransactionRepository();

  // Get available destination accounts (exclude source)
  const availableToAccounts = accounts.filter((acc) => acc.id !== fromAccountId);

  // Get source account details for balance validation
  const sourceAccount = accounts.find((acc) => acc.id === fromAccountId);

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

  // Reset toAccountId when fromAccountId changes
  useEffect(() => {
    if (toAccountId === fromAccountId) {
      setToAccountId('');
    }
  }, [fromAccountId]);

  const handleTransfer = async () => {
    const transferAmount = parseFloat(amount);

    // Validation
    if (!fromAccountId) {
      Alert.alert('Error', 'Pilih akun sumber');
      return;
    }
    if (!toAccountId) {
      Alert.alert('Error', 'Pilih akun tujuan');
      return;
    }
    if (!amount || transferAmount <= 0) {
      Alert.alert('Error', 'Masukkan jumlah yang valid');
      return;
    }

    // Check balance sufficiency (BLOCK if insufficient)
    if (sourceAccount && sourceAccount.balance < transferAmount) {
      Alert.alert(
        'Saldo Tidak Cukup',
        `Saldo ${sourceAccount.name}: ${formatCurrency(sourceAccount.balance)}\nJumlah transfer: ${formatCurrency(transferAmount)}\n\nTransfer tidak dapat dilanjutkan.`
      );
      return;
    }

    setLoading(true);
    try {
      await txRepo.createTransfer(fromAccountId, toAccountId, transferAmount, note.trim(), getTodayISO());
      Alert.alert('Berhasil', 'Transfer berhasil dilakukan');
      onSuccess();
      // Reset form
      setFromAccountId('');
      setToAccountId('');
      setAmount('');
      setNote('');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Gagal melakukan transfer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <Pressable className="flex-1 bg-black/50" onPress={onClose} />
      <View
        className="mt-auto rounded-t-3xl bg-white px-6 pb-8 pt-6 dark:bg-gray-800"
        style={{ paddingBottom: Math.max(insets.bottom, 32) + keyboardHeight }}
      >
        <View className="flex-row justify-between items-center mb-4">
          <ThemedText variant="title">Transfer Saldo</ThemedText>
          <TouchableOpacity onPress={onClose}>
            <Feather name="x" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* From Account */}
          <ThemedText variant="body" className="mb-2 font-medium">
            Dari Akun
          </ThemedText>
          <View className="flex-row flex-wrap mb-4">
            {accounts.map((acc) => (
              <TouchableOpacity
                key={acc.id}
                onPress={() => setFromAccountId(acc.id)}
                className={`px-4 py-2 rounded-lg mr-2 mb-2 flex-row items-center ${
                  fromAccountId === acc.id ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
                }`}
              >
                <View className="w-4 h-4 rounded-full mr-2" style={{ backgroundColor: acc.color }} />
                <Text
                  className={`${fromAccountId === acc.id ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}
                >
                  {acc.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Balance info */}
          {sourceAccount && (
            <View className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <ThemedText variant="body" className="text-sm">
                Saldo tersedia: {formatCurrency(sourceAccount.balance)}
              </ThemedText>
            </View>
          )}

          {/* To Account */}
          <ThemedText variant="body" className="mb-2 font-medium">
            Ke Akun
          </ThemedText>
          {availableToAccounts.length === 0 ? (
            <View className="mb-4 p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
              <ThemedText variant="body" className="text-sm text-gray-500 dark:text-gray-400">
                Pilih akun sumber terlebih dahulu
              </ThemedText>
            </View>
          ) : (
            <View className="flex-row flex-wrap mb-4">
              {availableToAccounts.map((acc) => (
                <TouchableOpacity
                  key={acc.id}
                  onPress={() => setToAccountId(acc.id)}
                  className={`px-4 py-2 rounded-lg mr-2 mb-2 flex-row items-center ${
                    toAccountId === acc.id ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                >
                  <View className="w-4 h-4 rounded-full mr-2" style={{ backgroundColor: acc.color }} />
                  <Text className={`${toAccountId === acc.id ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                    {acc.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Input label="Jumlah" value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="0" />

          <Input
            label="Catatan (Opsional)"
            value={note}
            onChangeText={setNote}
            placeholder="Tambahkan catatan..."
            multiline
            numberOfLines={3}
          />

          <Button title="Transfer" onPress={handleTransfer} disabled={loading} />
        </ScrollView>
      </View>
    </Modal>
  );
}
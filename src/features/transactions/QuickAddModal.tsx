import { View, Modal, ScrollView, TouchableOpacity, Text, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import type { Account } from '@/src/db/schema';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { Button } from '@/src/components/Button';
import { getTodayISO } from '@/src/utils/formatters';
import { Feather } from '@expo/vector-icons';

const INCOME_CATEGORIES = ['Gaji', 'Freelance', 'Bonus', 'Investasi', 'Lainnya'];
const EXPENSE_CATEGORIES = ['Makan', 'Transport', 'Tagihan', 'Belanja', 'Hiburan', 'Kesehatan', 'Lainnya'];

type QuickAddModalProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  accounts: Account[];
};

export function QuickAddModal({ visible, onClose, onSuccess, accounts }: QuickAddModalProps) {
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [accountId, setAccountId] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const txRepo = useTransactionRepository();

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleSave = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter valid amount');
      return;
    }
    if (!category) {
      Alert.alert('Error', 'Please select category');
      return;
    }
    if (!accountId) {
      Alert.alert('Error', 'Please select account');
      return;
    }

    setLoading(true);
    try {
      await txRepo.createTransaction({
        accountId,
        amount: parseFloat(amount),
        type,
        category,
        date: getTodayISO(),
        note: note.trim(),
      });
      Alert.alert('Success', 'Transaction added');
      onSuccess();
      setAmount('');
      setCategory('');
      setNote('');
    } catch (error) {
      Alert.alert('Error', 'Failed to add transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-end bg-black/50"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View className="bg-white dark:bg-gray-800 rounded-t-3xl max-h-[90%]">
          <View className="flex-row justify-between items-center p-6 pb-4">
            <ThemedText variant="title">Add Transaction</ThemedText>
            <TouchableOpacity onPress={onClose}>
              <Feather name="x" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 200 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Type Toggle */}
            <View className="flex-row mb-4">
              <TouchableOpacity
                onPress={() => setType('income')}
                className={`flex-1 py-3 rounded-lg mr-2 ${
                  type === 'income' ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-700'
                }`}
              >
                <Text
                  className={`text-center font-semibold ${
                    type === 'income' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  Income
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setType('expense')}
                className={`flex-1 py-3 rounded-lg ${
                  type === 'expense' ? 'bg-red-600' : 'bg-gray-300 dark:bg-gray-700'
                }`}
              >
                <Text
                  className={`text-center font-semibold ${
                    type === 'expense' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  Expense
                </Text>
              </TouchableOpacity>
            </View>

            <Input
              label="Amount"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="0"
            />

            {/* Categories */}
            <ThemedText variant="body" className="mb-2 font-medium">
              Category
            </ThemedText>
            <View className="flex-row flex-wrap mb-4">
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-lg mr-2 mb-2 ${
                    category === cat ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                >
                  <Text
                    className={`${
                      category === cat ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Account Selection */}
            <ThemedText variant="body" className="mb-2 font-medium">
              Account
            </ThemedText>
            <View className="flex-row flex-wrap mb-4">
              {accounts.map((acc) => (
                <TouchableOpacity
                  key={acc.id}
                  onPress={() => setAccountId(acc.id)}
                  className={`px-4 py-2 rounded-lg mr-2 mb-2 flex-row items-center ${
                    accountId === acc.id ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                >
                  <View
                    className="w-4 h-4 rounded-full mr-2"
                    style={{ backgroundColor: acc.color }}
                  />
                  <Text
                    className={`${
                      accountId === acc.id ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {acc.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input
              label="Note (Optional)"
              value={note}
              onChangeText={setNote}
              placeholder="Add note..."
              multiline
              numberOfLines={3}
            />

            <Button title="Save Transaction" onPress={handleSave} disabled={loading} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
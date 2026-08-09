import { View, ScrollView, Alert, TouchableOpacity, Text, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import type { Account } from '@/src/db/schema';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { Button } from '@/src/components/Button';
import { getTodayISO } from '@/src/utils/formatters';

const ACCOUNT_TYPES = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
  { value: 'e-wallet', label: 'E-Wallet' },
  { value: 'investment', label: 'Investment' },
] as const;

const COLORS = [
  '#EF4444', '#F59E0B', '#10B981', '#3B82F6',
  '#8B5CF6', '#EC4899', '#6366F1', '#14B8A6',
];

export default function EditAccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState('');
  const [type, setType] = useState<'cash' | 'bank' | 'e-wallet' | 'investment'>('cash');
  const [balance, setBalance] = useState('');
  const [originalBalance, setOriginalBalance] = useState(0);
  const [color, setColor] = useState(COLORS[0]);
  const [isIncludedInNetWorth, setIsIncludedInNetWorth] = useState(true);
  const [loading, setLoading] = useState(false);

  const repo = useAccountRepository();
  const txRepo = useTransactionRepository();

  useEffect(() => {
    if (id) {
      loadAccount();
    }
  }, [id]);

  const loadAccount = async () => {
    try {
      const account = await repo.getAccountById(id);
      if (account) {
        setName(account.name);
        setType(account.type);
        setBalance(account.balance.toString());
        setOriginalBalance(account.balance);
        setColor(account.color);
        setIsIncludedInNetWorth(account.isIncludedInNetWorth === 1);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load account');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter account name');
      return;
    }

    const newBalance = parseFloat(balance) || 0;
    const balanceDiff = newBalance - originalBalance;

    setLoading(true);
    try {
      // If balance changed, create adjustment transaction first
      if (Math.abs(balanceDiff) > 0.01) {
        // Set balance to original, then let transaction adjust it
        await repo.updateAccount(id, { balance: originalBalance });
        
        await txRepo.createTransaction({
          accountId: id,
          amount: Math.abs(balanceDiff),
          type: balanceDiff > 0 ? 'income' : 'expense',
          category: 'Penyesuaian',
          date: getTodayISO(),
          note: 'Penyesuaian saldo manual',
        });
      }

      // Update account details (without balance)
      await repo.updateAccount(id, {
        name: name.trim(),
        type,
        color,
        isIncludedInNetWorth: isIncludedInNetWorth ? 1 : 0,
      });

      Alert.alert('Success', 'Account updated successfully');
      router.back();
    } catch (error) {
      console.error('Update account error:', error);
      Alert.alert('Error', 'Failed to update account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-gray-50 dark:bg-gray-900"
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
      >
        <ThemedText variant="title" className="mb-6">
          Edit Account
        </ThemedText>

        <Input
          label="Account Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g., SeaBank, Cash Wallet"
        />

        <Input
          label="Balance"
          value={balance}
          onChangeText={setBalance}
          keyboardType="numeric"
          placeholder="0"
        />

        <ThemedText variant="caption" className="mb-4 text-gray-500 -mt-2">
          Mengubah saldo akan mencatat transaksi penyesuaian
        </ThemedText>

        <ThemedText variant="body" className="mb-2 font-medium">
          Account Type
        </ThemedText>
        <View className="flex-row flex-wrap mb-4">
          {ACCOUNT_TYPES.map((t) => (
            <TouchableOpacity
              key={t.value}
              onPress={() => setType(t.value)}
              className={`px-4 py-2 rounded-lg mr-2 mb-2 ${
                type === t.value ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <Text
                className={`font-medium ${
                  type === t.value ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <ThemedText variant="body" className="mb-2 font-medium">
          Color
        </ThemedText>
        <View className="flex-row flex-wrap mb-4">
          {COLORS.map((c) => (
            <TouchableOpacity
              key={c}
              onPress={() => setColor(c)}
              className="mr-3 mb-3"
            >
              <View
                className={`w-12 h-12 rounded-full ${
                  color === c ? 'border-4 border-gray-900 dark:border-white' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          onPress={() => setIsIncludedInNetWorth(!isIncludedInNetWorth)}
          className="flex-row items-center mb-6"
        >
          <View
            className={`w-6 h-6 rounded border-2 mr-3 items-center justify-center ${
              isIncludedInNetWorth
                ? 'bg-blue-600 border-blue-600'
                : 'border-gray-400 dark:border-gray-600'
            }`}
          >
            {isIncludedInNetWorth && (
              <Text className="text-white text-xs">Ã¢Å“â€œ</Text>
            )}
          </View>
          <ThemedText variant="body">Include in Net Worth</ThemedText>
        </TouchableOpacity>

        <Button title="Save Changes" onPress={handleSave} disabled={loading} />
        <Button
          title="Cancel"
          variant="secondary"
          onPress={() => router.back()}
          className="mt-3"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
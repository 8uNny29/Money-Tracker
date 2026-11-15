import { View, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity, Text } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { Button } from '@/src/components/Button';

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

export default function CreateAccountScreen() {
  const [name, setName] = useState('');
  const [type, setType] = useState<'cash' | 'bank' | 'e-wallet' | 'investment'>('cash');
  const [balance, setBalance] = useState('0');
  const [color, setColor] = useState(COLORS[0]);
  const [isIncludedInNetWorth, setIsIncludedInNetWorth] = useState(true);
  const [loading, setLoading] = useState(false);

  const repo = useAccountRepository();

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter account name');
      return;
    }

    setLoading(true);
    try {
      await repo.createAccount({
        name: name.trim(),
        type,
        balance: parseFloat(balance) || 0,
        color,
        isIncludedInNetWorth: isIncludedInNetWorth ? 1 : 0,
      });
      Alert.alert('Success', 'Account created successfully');
      router.back();
    } catch (error) {
      console.error('Create account error:', error);
      Alert.alert('Error', `Failed to create account: ${error}`);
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
          Create Account
        </ThemedText>

        <Input
          label="Account Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g., SeaBank, Cash Wallet"
        />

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

        <Input
          label="Initial Balance"
          value={balance}
          onChangeText={setBalance}
          keyboardType="numeric"
          placeholder="0"
        />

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
              <Text className="text-white text-xs">✓</Text>
            )}
          </View>
          <ThemedText variant="body">Include in Net Worth</ThemedText>
        </TouchableOpacity>

        <Button title="Save Account" onPress={handleSave} disabled={loading} />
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
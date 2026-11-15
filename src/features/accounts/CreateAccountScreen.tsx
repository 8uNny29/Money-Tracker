import { View, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity, Text } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { Button } from '@/src/components/Button';
import { DesignSystem } from '@/constants/designSystem';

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
      className="flex-1 bg-white dark:bg-stone-950"
    >
      <ScrollView
        contentContainerStyle={{ padding: DesignSystem.spacing.base, paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
      >
        <ThemedText variant="title" className="mb-medium">
          Create Account
        </ThemedText>

        <Input
          label="Account Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g., SeaBank, Cash Wallet"
        />

        <ThemedText variant="subtitle" className="mb-small">
          Account Type
        </ThemedText>
        <View className="flex-row flex-wrap mb-medium">
          {ACCOUNT_TYPES.map((t) => (
            <TouchableOpacity
              key={t.value}
              onPress={() => setType(t.value)}
              className="px-4 py-2 mr-2 mb-2 border border-stone-200 dark:border-stone-800"
              style={type === t.value ? { backgroundColor: DesignSystem.colors.accent.primary } : {}}
            >
              <Text className={type === t.value ? 'text-white' : 'text-stone-900 dark:text-stone-50'}>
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

        <ThemedText variant="subtitle" className="mb-small">
          Color
        </ThemedText>
        <View className="flex-row flex-wrap mb-medium">
          {COLORS.map((c) => (
            <TouchableOpacity
              key={c}
              onPress={() => setColor(c)}
              className="mr-3 mb-3"
            >
              <View
                className={`w-12 h-12 rounded-full ${
                  color === c ? 'border-4 border-stone-900 dark:border-stone-50' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          onPress={() => setIsIncludedInNetWorth(!isIncludedInNetWorth)}
          className="flex-row items-center mb-medium"
        >
          <View
            className={`w-6 h-6 border-2 mr-3 items-center justify-center ${
              isIncludedInNetWorth
                ? 'bg-primary border-primary'
                : 'border-stone-400 dark:border-stone-600'
            }`}
            style={isIncludedInNetWorth ? { backgroundColor: DesignSystem.colors.accent.primary, borderColor: DesignSystem.colors.accent.primary } : {}}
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

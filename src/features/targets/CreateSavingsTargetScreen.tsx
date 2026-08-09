import { View, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity, Text } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { useSavingsTargetRepository } from '@/src/db/repositories/savingsTargetRepository';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { Button } from '@/src/components/Button';
import { getTodayISO } from '@/src/utils/formatters';

const CATEGORIES = [
  { value: 'emergency_fund', label: 'Emergency Fund' },
  { value: 'purchase', label: 'Purchase' },
  { value: 'investment', label: 'Investment' },
] as const;

export default function CreateSavingsTargetScreen() {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [category, setCategory] = useState<'emergency_fund' | 'purchase' | 'investment'>('emergency_fund');
  const [loading, setLoading] = useState(false);

  const repo = useSavingsTargetRepository();

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter target name');
      return;
    }
    if (!targetAmount || parseFloat(targetAmount) <= 0) {
      Alert.alert('Error', 'Please enter valid target amount');
      return;
    }

    setLoading(true);
    try {
      await repo.createTarget({
        name: name.trim(),
        targetAmount: parseFloat(targetAmount),
        currentAmount: parseFloat(currentAmount) || 0,
        targetDate: targetDate || getTodayISO(),
        category,
      });
      Alert.alert('Success', 'Savings target created successfully');
      router.back();
    } catch (error) {
      Alert.alert('Error', 'Failed to create target');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { padding: 16 } }} edges={['bottom']} keyboardAvoiding>
      <ThemedText variant="title" className="mb-6">
        Create Savings Target
      </ThemedText>

      <Input label="Target Name" value={name} onChangeText={setName} placeholder="e.g., Emergency Fund" />

      <Input
        label="Target Amount"
        value={targetAmount}
        onChangeText={setTargetAmount}
        keyboardType="numeric"
        placeholder="0"
      />

      <Input
        label="Current Amount (Optional)"
        value={currentAmount}
        onChangeText={setCurrentAmount}
        keyboardType="numeric"
        placeholder="0"
      />

      <Input
        label="Target Date (Optional)"
        value={targetDate}
        onChangeText={setTargetDate}
        placeholder="YYYY-MM-DD"
      />

      <ThemedText variant="body" className="mb-2 font-medium">
        Category
      </ThemedText>
      <View className="flex-row flex-wrap mb-4">
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.value}
            onPress={() => setCategory(cat.value)}
            className={`px-4 py-2 rounded-lg mr-2 mb-2 ${
              category === cat.value ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
            }`}
          >
            <Text
              className={`${
                category === cat.value ? 'text-white' : 'text-gray-700 dark:text-gray-300'
              }`}
            >
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Button title="Create Target" onPress={handleSave} disabled={loading} />
      <Button
        title="Cancel"
        variant="secondary"
        onPress={() => router.back()}
        className="mt-3"
      />
    </Screen>
  );
}
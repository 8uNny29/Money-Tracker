import { View, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity, Text } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { useDebtRepository } from '@/src/db/repositories/debtRepository';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { Button } from '@/src/components/Button';
import { getTodayISO } from '@/src/utils/formatters';

export default function CreateDebtScreen() {
  const [personName, setPersonName] = useState('');
  const [type, setType] = useState<'debt' | 'receivable'>('debt');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [bucket, setBucket] = useState<'needs' | 'wants'>('needs');
  const [loading, setLoading] = useState(false);

  const repo = useDebtRepository();

  const handleSave = async () => {
    if (!personName.trim()) {
      Alert.alert('Error', 'Please enter person name');
      return;
    }
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter valid amount');
      return;
    }

    setLoading(true);
    try {
      await repo.createDebt({
        personName: personName.trim(),
        type,
        amount: parseFloat(amount),
        dueDate: dueDate || getTodayISO(),
        isSettled: 0,
        notes: notes.trim(),
        paidAmount: 0,
        bucket,
      });
      Alert.alert('Success', `${type === 'debt' ? 'Utang' : 'Piutang'} created successfully`);
      router.back();
    } catch (error) {
      Alert.alert('Error', 'Failed to create debt');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-gray-50 dark:bg-gray-900"
    >
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }} keyboardShouldPersistTaps="handled">
      <ThemedText variant="title" className="mb-6">
        Add Debt/Receivable
      </ThemedText>

      {/* Type Toggle */}
      <View className="flex-row mb-4">
        <TouchableOpacity
          onPress={() => setType('debt')}
          className={`flex-1 py-3 rounded-lg mr-2 ${
            type === 'debt' ? 'bg-red-600' : 'bg-gray-300 dark:bg-gray-700'
          }`}
        >
          <Text
            className={`text-center font-semibold ${
              type === 'debt' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
            }`}
          >
            Utang (I Owe)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setType('receivable')}
          className={`flex-1 py-3 rounded-lg ${
            type === 'receivable' ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-700'
          }`}
        >
          <Text
            className={`text-center font-semibold ${
              type === 'receivable' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
            }`}
          >
            Piutang (They Owe)
          </Text>
        </TouchableOpacity>
      </View>

      {/* Bucket Toggle (only for debt type) */}
      {type === 'debt' && (
        <View className="mb-4">
          <ThemedText variant="body" className="mb-2 font-semibold text-gray-700 dark:text-gray-300">
            Kategori
          </ThemedText>
          <View className="flex-row">
            <TouchableOpacity
              onPress={() => setBucket('needs')}
              className={`flex-1 py-3 rounded-lg mr-2 ${
                bucket === 'needs' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <Text
                className={`text-center font-semibold ${
                  bucket === 'needs' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                Needs
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setBucket('wants')}
              className={`flex-1 py-3 rounded-lg ${
                bucket === 'wants' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <Text
                className={`text-center font-semibold ${
                  bucket === 'wants' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                Wants
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <Input
        label="Person Name"
        value={personName}
        onChangeText={setPersonName}
        placeholder="e.g., John Doe"
      />

      <Input
        label="Amount"
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
        placeholder="0"
      />

      <Input
        label="Due Date (Optional)"
        value={dueDate}
        onChangeText={setDueDate}
        placeholder="YYYY-MM-DD"
      />

      <Input
        label="Notes (Optional)"
        value={notes}
        onChangeText={setNotes}
        placeholder="Add notes..."
        multiline
        numberOfLines={3}
      />

      <Button title="Save" onPress={handleSave} disabled={loading} />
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
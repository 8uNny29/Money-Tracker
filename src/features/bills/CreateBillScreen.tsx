import { View, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity, Text } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { useBillRepository } from '@/src/db/repositories/billRepository';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { Button } from '@/src/components/Button';

const BILL_CATEGORIES = ['Listrik', 'Air', 'Internet', 'Telepon', 'Streaming', 'Asuransi', 'Lainnya'];

export default function CreateBillScreen() {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('1');
  const [frequency, setFrequency] = useState<'monthly' | 'yearly'>('monthly');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(false);

  const repo = useBillRepository();

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter bill title');
      return;
    }
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter valid amount');
      return;
    }
    if (!category) {
      Alert.alert('Error', 'Please select category');
      return;
    }

    const dueDateNum = parseInt(dueDate);
    if (dueDateNum < 1 || dueDateNum > 31) {
      Alert.alert('Error', 'Due date must be between 1-31');
      return;
    }

    setLoading(true);
    try {
      await repo.createBill({
        title: title.trim(),
        amount: parseFloat(amount),
        dueDate: dueDateNum,
        frequency,
        isPaid: 0,
        category,
      });
      Alert.alert('Success', 'Bill created successfully');
      router.back();
    } catch (error) {
      Alert.alert('Error', 'Failed to create bill');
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
        Create Bill
      </ThemedText>

      <Input label="Bill Title" value={title} onChangeText={setTitle} placeholder="e.g., Netflix" />

      <Input
        label="Amount"
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
        placeholder="0"
      />

      <Input
        label="Due Date (Day of Month)"
        value={dueDate}
        onChangeText={setDueDate}
        keyboardType="numeric"
        placeholder="1-31"
      />

      <ThemedText variant="body" className="mb-2 font-medium">
        Frequency
      </ThemedText>
      <View className="flex-row mb-4">
        <TouchableOpacity
          onPress={() => setFrequency('monthly')}
          className={`flex-1 py-2 rounded-lg mr-2 ${
            frequency === 'monthly' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
          }`}
        >
          <Text
            className={`text-center ${
              frequency === 'monthly' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
            }`}
          >
            Monthly
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setFrequency('yearly')}
          className={`flex-1 py-2 rounded-lg ${
            frequency === 'yearly' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
          }`}
        >
          <Text
            className={`text-center ${
              frequency === 'yearly' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
            }`}
          >
            Yearly
          </Text>
        </TouchableOpacity>
      </View>

      <ThemedText variant="body" className="mb-2 font-medium">
        Category
      </ThemedText>
      <View className="flex-row flex-wrap mb-4">
        {BILL_CATEGORIES.map((cat) => (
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

      <Button title="Save Bill" onPress={handleSave} disabled={loading} />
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
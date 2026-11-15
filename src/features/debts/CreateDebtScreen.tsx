import { View, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity, Text } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { useDebtRepository } from '@/src/db/repositories/debtRepository';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { Button } from '@/src/components/Button';
import { getTodayISO } from '@/src/utils/formatters';
import { DesignSystem } from '@/constants/designSystem';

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
      className="flex-1 bg-white dark:bg-stone-950"
    >
      <ScrollView
        contentContainerStyle={{ padding: DesignSystem.spacing.base, paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
      >
        <ThemedText variant="title" className="mb-medium">
          Add Debt/Receivable
        </ThemedText>

        {/* Type Toggle */}
        <ThemedText variant="subtitle" className="mb-small">
          Type
        </ThemedText>
        <View className="flex-row mb-medium">
          <TouchableOpacity
            onPress={() => setType('debt')}
            className="flex-1 py-3 mr-2 border border-stone-200 dark:border-stone-800"
            style={type === 'debt' ? { backgroundColor: DesignSystem.colors.data.critical } : {}}
          >
            <Text className={`text-center font-semibold ${type === 'debt' ? 'text-white' : 'text-stone-900 dark:text-stone-50'}`}>
              Utang (I Owe)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setType('receivable')}
            className="flex-1 py-3 border border-stone-200 dark:border-stone-800"
            style={type === 'receivable' ? { backgroundColor: DesignSystem.colors.data.success } : {}}
          >
            <Text className={`text-center font-semibold ${type === 'receivable' ? 'text-white' : 'text-stone-900 dark:text-stone-50'}`}>
              Piutang (They Owe)
            </Text>
          </TouchableOpacity>
        </View>

        {/* Bucket Toggle (only for debt type) */}
        {type === 'debt' && (
          <View className="mb-medium">
            <ThemedText variant="subtitle" className="mb-small">
              Kategori
            </ThemedText>
            <View className="flex-row">
              <TouchableOpacity
                onPress={() => setBucket('needs')}
                className="flex-1 py-3 mr-2 border border-stone-200 dark:border-stone-800"
                style={bucket === 'needs' ? { backgroundColor: DesignSystem.colors.chart.needs } : {}}
              >
                <Text className={`text-center font-semibold ${bucket === 'needs' ? 'text-white' : 'text-stone-900 dark:text-stone-50'}`}>
                  Needs
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setBucket('wants')}
                className="flex-1 py-3 border border-stone-200 dark:border-stone-800"
                style={bucket === 'wants' ? { backgroundColor: DesignSystem.colors.chart.wants } : {}}
              >
                <Text className={`text-center font-semibold ${bucket === 'wants' ? 'text-white' : 'text-stone-900 dark:text-stone-50'}`}>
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
          label="Due Date (YYYY-MM-DD)"
          value={dueDate}
          onChangeText={setDueDate}
          placeholder={getTodayISO()}
        />

        <Input
          label="Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Add notes..."
          multiline
          numberOfLines={3}
        />

        <Button
          title={`Save ${type === 'debt' ? 'Utang' : 'Piutang'}`}
          onPress={handleSave}
          disabled={loading}
        />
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

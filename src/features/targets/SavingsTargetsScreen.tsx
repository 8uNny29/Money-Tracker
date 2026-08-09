import { View, FlatList, TouchableOpacity, Alert, Modal, Text, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { router } from 'expo-router';
import { useSavingsTargetRepository } from '@/src/db/repositories/savingsTargetRepository';
import type { SavingsTarget } from '@/src/db/schema';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Button } from '@/src/components/Button';
import { formatCurrency, formatDate } from '@/src/utils/formatters';
import { Feather } from '@expo/vector-icons';

export default function SavingsTargetsScreen() {
  const [targets, setTargets] = useState<SavingsTarget[]>([]);
  const [loading, setLoading] = useState(true);
  const [addFundsTarget, setAddFundsTarget] = useState<SavingsTarget | null>(null);
  const [addFundsAmount, setAddFundsAmount] = useState('');

  const repo = useSavingsTargetRepository();

  const loadTargets = async () => {
    try {
      const data = await repo.getAllTargets();
      setTargets(data);
    } catch (error) {
      console.error('Failed to load targets:', error);
      Alert.alert('Error', 'Failed to load savings targets');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadTargets();
    }, [])
  );

  const handleDelete = async (id: string, name: string) => {
    Alert.alert('Delete Target', `Are you sure you want to delete "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await repo.deleteTarget(id);
            loadTargets();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete target');
          }
        },
      },
    ]);
  };

  const confirmAddFunds = async () => {
    const amount = parseFloat(addFundsAmount);
    if (!addFundsTarget || isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter valid amount');
      return;
    }
    try {
      await repo.addToTarget(addFundsTarget.id, amount);
      setAddFundsTarget(null);
      setAddFundsAmount('');
      loadTargets();
    } catch (error) {
      Alert.alert('Error', 'Failed to add funds');
    }
  };

  const renderTarget = ({ item }: { item: SavingsTarget }) => {
    const progress = (item.currentAmount / item.targetAmount) * 100;
    const isCompleted = item.currentAmount >= item.targetAmount;

    return (
      <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3">
        <View className="flex-row justify-between items-start mb-2">
          <View className="flex-1">
            <ThemedText variant="subtitle">{item.name}</ThemedText>
            <View className="flex-row items-center mt-1">
              <View
                className={`px-2 py-1 rounded mr-2 ${
                  item.category === 'emergency_fund'
                    ? 'bg-red-600'
                    : item.category === 'purchase'
                    ? 'bg-blue-600'
                    : 'bg-green-600'
                }`}
              >
                <ThemedText variant="caption" className="text-white text-xs">
                  {item.category.replace('_', ' ').toUpperCase()}
                </ThemedText>
              </View>
              <ThemedText variant="caption">Due: {formatDate(item.targetDate)}</ThemedText>
            </View>
          </View>
          <TouchableOpacity onPress={() => handleDelete(item.id, item.name)} className="p-2">
            <Feather name="trash-2" size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>

        <View className="mb-3">
          <View className="flex-row justify-between mb-1">
            <ThemedText variant="caption">
              {formatCurrency(item.currentAmount)} / {formatCurrency(item.targetAmount)}
            </ThemedText>
            <ThemedText variant="caption" className="font-bold">
              {progress.toFixed(0)}%
            </ThemedText>
          </View>
          <View className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <View
              className={`h-full ${isCompleted ? 'bg-green-600' : 'bg-blue-600'}`}
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </View>
        </View>

        {!isCompleted ? (
          <TouchableOpacity
            onPress={() => {
              setAddFundsTarget(item);
              setAddFundsAmount('');
            }}
            className="bg-blue-600 py-2 rounded-lg flex-row items-center justify-center"
          >
            <Feather name="plus-circle" size={16} color="white" />
            <ThemedText className="text-white font-semibold ml-2">Add Funds</ThemedText>
          </TouchableOpacity>
        ) : (
          <View className="bg-green-100 dark:bg-green-900/20 py-2 rounded-lg flex-row items-center justify-center">
            <Feather name="check-circle" size={16} color="#10B981" />
            <ThemedText className="text-green-600 font-semibold ml-2">Target Reached!</ThemedText>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <Screen className="justify-center items-center">
        <ThemedText>Loading targets...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen className="p-4" edges={['bottom']}>
      <ThemedText variant="title" className="mb-4">
        Savings Targets
      </ThemedText>

      {targets.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="target" size={64} color="#9CA3AF" />
          <ThemedText variant="subtitle" className="mt-4 text-gray-500 dark:text-gray-400">
            No savings targets yet
          </ThemedText>
          <ThemedText variant="caption" className="mt-2 text-center px-8">
            Set your first savings goal
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={targets}
          renderItem={renderTarget}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 80 }}
          className="flex-1"
        />
      )}

      <Button
        title="Create Target"
        onPress={() => router.push('/targets/create')}
        className="mt-4"
      />

      {/* Add Funds Modal */}
      <Modal visible={!!addFundsTarget} animationType="fade" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-center bg-black/50 p-6"
        >
          <View className="bg-white dark:bg-gray-800 rounded-2xl p-6">
            <ThemedText variant="subtitle" className="mb-1">
              Add Funds
            </ThemedText>
            <ThemedText variant="caption" className="mb-4">
              {addFundsTarget?.name}
            </ThemedText>
            <TextInput
              value={addFundsAmount}
              onChangeText={setAddFundsAmount}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              autoFocus
              className="border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-3 mb-4 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            />
            <View className="flex-row">
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setAddFundsTarget(null)}
                className="flex-1 mr-2"
              />
              <Button title="Add" onPress={confirmAddFunds} className="flex-1 ml-2" />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}
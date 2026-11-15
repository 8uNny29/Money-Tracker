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
import { DesignSystem } from '@/constants/designSystem';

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

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'emergency_fund':
        return DesignSystem.colors.data.critical;
      case 'purchase':
        return DesignSystem.colors.accent.primary;
      case 'investment':
        return DesignSystem.colors.data.success;
      default:
        return DesignSystem.colors.data.neutral;
    }
  };

  const renderTarget = ({ item }: { item: SavingsTarget }) => {
    const progress = (item.currentAmount / item.targetAmount) * 100;
    const isCompleted = item.currentAmount >= item.targetAmount;

    return (
      <View
        className="border-b border-stone-200 dark:border-stone-800 p-base"
        style={{
          borderLeftWidth: DesignSystem.accentBorder.medium,
          borderLeftColor: getCategoryColor(item.category),
        }}
      >
        <View className="flex-row justify-between items-start mb-small ml-3">
          <View className="flex-1">
            <ThemedText variant="subtitle">{item.name}</ThemedText>
            <View className="flex-row items-center mt-1 gap-2">
              <View
                className="px-2 py-0.5 rounded-pill"
                style={{ backgroundColor: getCategoryColor(item.category) }}
              >
                <ThemedText variant="micro" className="text-white">
                  {item.category.replace('_', ' ').toUpperCase()}
                </ThemedText>
              </View>
              <ThemedText variant="caption">Due: {formatDate(item.targetDate)}</ThemedText>
            </View>
          </View>
          <TouchableOpacity onPress={() => handleDelete(item.id, item.name)} className="p-2">
            <Feather name="trash-2" size={18} color={DesignSystem.colors.data.critical} />
          </TouchableOpacity>
        </View>

        <View className="ml-3 mb-small">
          <View className="flex-row justify-between mb-1">
            <ThemedText variant="caption">
              {formatCurrency(item.currentAmount)} / {formatCurrency(item.targetAmount)}
            </ThemedText>
            <ThemedText variant="body" className="font-semibold">
              {progress.toFixed(0)}%
            </ThemedText>
          </View>
          <View className="h-2 bg-stone-200 dark:bg-stone-800 rounded-pill overflow-hidden">
            <View
              className={`h-full ${isCompleted ? 'bg-success' : 'bg-primary'}`}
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
            className="ml-3 flex-row items-center justify-center py-2 border border-stone-200 dark:border-stone-800"
            style={{ backgroundColor: DesignSystem.colors.accent.primary }}
          >
            <Feather name="plus-circle" size={16} color="white" />
            <ThemedText className="text-white font-semibold ml-2">Add Funds</ThemedText>
          </TouchableOpacity>
        ) : (
          <View className="ml-3 flex-row items-center justify-center py-2 border border-stone-200 dark:border-stone-800" style={{ backgroundColor: DesignSystem.colors.data.success }}>
            <Feather name="check-circle" size={16} color="white" />
            <ThemedText className="text-white font-semibold ml-2">Target Reached!</ThemedText>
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
    <Screen className="p-base" edges={['bottom']}>
      <ThemedText variant="title" className="mb-medium">
        Savings Targets
      </ThemedText>

      {targets.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="target" size={64} color={DesignSystem.colors.ui.light.textMuted} />
          <ThemedText variant="subtitle" className="mt-medium text-stone-500 dark:text-stone-400">
            No savings targets yet
          </ThemedText>
          <ThemedText variant="caption" className="mt-small text-center px-8">
            Set your first savings goal
          </ThemedText>
        </View>
      ) : (
        <View className="border border-stone-200 dark:border-stone-800 mb-medium">
          <FlatList
            data={targets}
            renderItem={renderTarget}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
          />
        </View>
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
          <View className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6">
            <ThemedText variant="subtitle" className="mb-1">
              Add Funds
            </ThemedText>
            <ThemedText variant="caption" className="mb-medium">
              {addFundsTarget?.name}
            </ThemedText>
            <TextInput
              value={addFundsAmount}
              onChangeText={setAddFundsAmount}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={DesignSystem.colors.ui.light.textMuted}
              autoFocus
              className="border border-stone-200 dark:border-stone-800 px-4 py-3 mb-medium bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-50"
            />
            <View className="flex-row gap-2">
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setAddFundsTarget(null)}
                className="flex-1"
              />
              <Button title="Add" onPress={confirmAddFunds} className="flex-1" />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

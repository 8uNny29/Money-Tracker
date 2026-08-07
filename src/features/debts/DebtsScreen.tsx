import { View, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { router } from 'expo-router';
import { useDebtRepository } from '@/src/db/repositories/debtRepository';
import type { Debt } from '@/src/db/schema';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Button } from '@/src/components/Button';
import { formatCurrency, formatDate } from '@/src/utils/formatters';
import { Feather } from '@expo/vector-icons';

export default function DebtsScreen() {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [filter, setFilter] = useState<'all' | 'debt' | 'receivable'>('all');
  const [loading, setLoading] = useState(true);
  const [totalDebt, setTotalDebt] = useState(0);
  const [totalReceivable, setTotalReceivable] = useState(0);

  const repo = useDebtRepository();

  const loadDebts = async () => {
    try {
      let data: Debt[];
      if (filter === 'all') {
        data = await repo.getActiveDebts();
      } else {
        data = await repo.getDebtsByType(filter);
      }
      setDebts(data);

      const [debt, receivable] = await Promise.all([
        repo.getTotalByType('debt'),
        repo.getTotalByType('receivable'),
      ]);
      setTotalDebt(debt);
      setTotalReceivable(receivable);
    } catch (error) {
      console.error('Failed to load debts:', error);
      Alert.alert('Error', 'Failed to load debts');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadDebts();
    }, [filter])
  );

  const handleToggleSettled = async (id: string) => {
    try {
      await repo.toggleSettledStatus(id);
      loadDebts();
    } catch (error) {
      Alert.alert('Error', 'Failed to update debt status');
    }
  };

  const handleDelete = async (id: string, personName: string) => {
    Alert.alert('Delete Debt', `Are you sure you want to delete debt with "${personName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await repo.deleteDebt(id);
            loadDebts();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete debt');
          }
        },
      },
    ]);
  };

  const renderDebt = ({ item }: { item: Debt }) => (
    <View
      className={`p-4 rounded-lg mb-3 flex-row items-center ${
        item.type === 'debt' ? 'bg-red-50 dark:bg-red-900/20' : 'bg-green-50 dark:bg-green-900/20'
      }`}
    >
      <TouchableOpacity onPress={() => handleToggleSettled(item.id)} className="mr-3">
        <View
          className={`w-6 h-6 rounded border-2 items-center justify-center ${
            item.isSettled
              ? 'bg-green-600 border-green-600'
              : item.type === 'debt'
              ? 'border-red-600'
              : 'border-green-600'
          }`}
        >
          {item.isSettled && <Feather name="check" size={16} color="white" />}
        </View>
      </TouchableOpacity>

      <View className="flex-1">
        <View className="flex-row items-center mb-1">
          <ThemedText variant="subtitle" className={item.isSettled ? 'line-through opacity-50' : ''}>
            {item.personName}
          </ThemedText>
          <View
            className={`ml-2 px-2 py-1 rounded ${
              item.type === 'debt' ? 'bg-red-600' : 'bg-green-600'
            }`}
          >
            <ThemedText variant="caption" className="text-white text-xs">
              {item.type === 'debt' ? 'Utang' : 'Piutang'}
            </ThemedText>
          </View>
        </View>
        <ThemedText variant="caption">Due: {formatDate(item.dueDate)}</ThemedText>
        {item.notes && (
          <ThemedText variant="caption" className="italic mt-1">
            {item.notes}
          </ThemedText>
        )}
        <ThemedText
          variant="body"
          className={`font-bold mt-1 ${
            item.type === 'debt' ? 'text-red-600' : 'text-green-600'
          }`}
        >
          {formatCurrency(item.amount)}
        </ThemedText>
      </View>

      <TouchableOpacity onPress={() => handleDelete(item.id, item.personName)} className="p-2">
        <Feather name="trash-2" size={18} color="#EF4444" />
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <Screen className="justify-center items-center">
        <ThemedText>Loading debts...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen className="p-4">
      <ThemedText variant="title" className="mb-4">
        Utang - Piutang
      </ThemedText>

      {/* Summary */}
      <View className="flex-row mb-4">
        <View className="flex-1 bg-red-100 dark:bg-red-900/30 p-4 rounded-lg mr-2">
          <ThemedText variant="caption" className="text-red-800 dark:text-red-300 mb-1">
            Total Utang
          </ThemedText>
          <ThemedText variant="subtitle" className="text-red-600 font-bold">
            {formatCurrency(totalDebt)}
          </ThemedText>
        </View>
        <View className="flex-1 bg-green-100 dark:bg-green-900/30 p-4 rounded-lg ml-2">
          <ThemedText variant="caption" className="text-green-800 dark:text-green-300 mb-1">
            Total Piutang
          </ThemedText>
          <ThemedText variant="subtitle" className="text-green-600 font-bold">
            {formatCurrency(totalReceivable)}
          </ThemedText>
        </View>
      </View>

      {/* Filter */}
      <View className="flex-row mb-4">
        {(['all', 'debt', 'receivable'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            onPress={() => setFilter(f)}
            className={`flex-1 py-2 rounded-lg mx-1 ${
              filter === f ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
            }`}
          >
            <ThemedText
              variant="caption"
              className={`text-center capitalize ${filter === f ? 'text-white' : ''}`}
            >
              {f === 'all' ? 'All' : f === 'debt' ? 'Utang' : 'Piutang'}
            </ThemedText>
          </TouchableOpacity>
        ))}
      </View>

      {debts.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="dollar-sign" size={64} color="#9CA3AF" />
          <ThemedText variant="subtitle" className="mt-4 text-gray-500">
            No debts/receivables
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={debts}
          renderItem={renderDebt}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 80 }}
          className="flex-1"
        />
      )}

      <Button title="Add Debt/Receivable" onPress={() => router.push('/debts/create')} className="mt-4" />
    </Screen>
  );
}
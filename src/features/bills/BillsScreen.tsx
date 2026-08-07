import { View, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { router } from 'expo-router';
import { useBillRepository } from '@/src/db/repositories/billRepository';
import type { Bill } from '@/src/db/schema';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Button } from '@/src/components/Button';
import { formatCurrency } from '@/src/utils/formatters';
import { Feather } from '@expo/vector-icons';

export default function BillsScreen() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [filter, setFilter] = useState<'all' | 'unpaid'>('unpaid');
  const [loading, setLoading] = useState(true);

  const repo = useBillRepository();

  const loadBills = async () => {
    try {
      const data = filter === 'all' ? await repo.getAllBills() : await repo.getUnpaidBills();
      setBills(data);
    } catch (error) {
      console.error('Failed to load bills:', error);
      Alert.alert('Error', 'Failed to load bills');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadBills();
    }, [filter])
  );

  const handleTogglePaid = async (id: string) => {
    try {
      await repo.togglePaidStatus(id);
      loadBills();
    } catch (error) {
      Alert.alert('Error', 'Failed to update bill status');
    }
  };

  const handleDelete = async (id: string, title: string) => {
    Alert.alert('Delete Bill', `Are you sure you want to delete "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await repo.deleteBill(id);
            loadBills();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete bill');
          }
        },
      },
    ]);
  };

  const renderBill = ({ item }: { item: Bill }) => (
    <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3 flex-row items-center">
      <TouchableOpacity onPress={() => handleTogglePaid(item.id)} className="mr-3">
        <View
          className={`w-6 h-6 rounded border-2 items-center justify-center ${
            item.isPaid ? 'bg-green-600 border-green-600' : 'border-gray-400'
          }`}
        >
          {item.isPaid && <Feather name="check" size={16} color="white" />}
        </View>
      </TouchableOpacity>

      <View className="flex-1">
        <ThemedText variant="subtitle" className={item.isPaid ? 'line-through opacity-50' : ''}>
          {item.title}
        </ThemedText>
        <ThemedText variant="caption">
          Due: Day {item.dueDate} • {item.frequency}
        </ThemedText>
        <ThemedText variant="body" className="font-bold mt-1">
          {formatCurrency(item.amount)}
        </ThemedText>
      </View>

      <TouchableOpacity onPress={() => handleDelete(item.id, item.title)} className="p-2">
        <Feather name="trash-2" size={18} color="#EF4444" />
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <Screen className="justify-center items-center">
        <ThemedText>Loading bills...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen className="p-4">
      <ThemedText variant="title" className="mb-4">
        Tagihan Rutin
      </ThemedText>

      {/* Filter */}
      <View className="flex-row mb-4">
        <TouchableOpacity
          onPress={() => setFilter('unpaid')}
          className={`flex-1 py-2 rounded-lg mr-2 ${
            filter === 'unpaid' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
          }`}
        >
          <ThemedText
            variant="body"
            className={`text-center ${filter === 'unpaid' ? 'text-white' : ''}`}
          >
            Unpaid
          </ThemedText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setFilter('all')}
          className={`flex-1 py-2 rounded-lg ${
            filter === 'all' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
          }`}
        >
          <ThemedText
            variant="body"
            className={`text-center ${filter === 'all' ? 'text-white' : ''}`}
          >
            All
          </ThemedText>
        </TouchableOpacity>
      </View>

      {bills.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="calendar" size={64} color="#9CA3AF" />
          <ThemedText variant="subtitle" className="mt-4 text-gray-500">
            No bills yet
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={bills}
          renderItem={renderBill}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 80 }}
          className="flex-1"
        />
      )}

      <Button title="Add Bill" onPress={() => router.push('/bills/create')} className="mt-4" />
    </Screen>
  );
}
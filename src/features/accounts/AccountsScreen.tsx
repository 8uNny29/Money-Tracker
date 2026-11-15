import { FlatList, TouchableOpacity, Alert, View } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { router } from 'expo-router';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import type { Account } from '@/src/db/schema';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Button } from '@/src/components/Button';
import { formatCurrency } from '@/src/utils/formatters';
import { Feather } from '@expo/vector-icons';
import { TransferModal } from './components/TransferModal';

export default function AccountsScreen() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const repo = useAccountRepository();

  const loadAccounts = async () => {
    try {
      const data = await repo.getAllAccounts();
      setAccounts(data);
    } catch (error) {
      console.error('Failed to load accounts:', error);
      Alert.alert('Error', 'Failed to load accounts');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadAccounts();
    }, [])
  );

  const handleDelete = async (id: string, name: string) => {
    Alert.alert(
      'Delete Account',
      `Are you sure you want to delete "${name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await repo.deleteAccount(id);
              loadAccounts();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete account');
            }
          },
        },
      ]
    );
  };

  const handleTransferSuccess = () => {
    setTransferModalVisible(false);
    loadAccounts();
  };

  const renderAccount = ({ item }: { item: Account }) => (
    <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3 flex-row items-center">
      <View
        className="w-12 h-12 rounded-full mr-4"
        style={{ backgroundColor: item.color }}
      />
      <View className="flex-1">
        <ThemedText variant="subtitle">{item.name}</ThemedText>
        <ThemedText variant="caption" className="capitalize">
          {item.type.replace('-', ' ')}
        </ThemedText>
        <ThemedText variant="body" className="font-bold mt-1">
          {formatCurrency(item.balance)}
        </ThemedText>
      </View>
      <TouchableOpacity
        onPress={() => router.push(`/accounts/edit?id=${item.id}`)}
        className="p-2"
      >
        <Feather name="edit-2" size={20} color="#6B7280" />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => handleDelete(item.id, item.name)}
        className="p-2"
      >
        <Feather name="trash-2" size={20} color="#EF4444" />
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <Screen className="justify-center items-center">
        <ThemedText>Loading accounts...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen className="p-4">
      <ThemedText variant="title" className="mb-4">
        Accounts
      </ThemedText>
      
      {accounts.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="inbox" size={64} color="#9CA3AF" />
          <ThemedText variant="subtitle" className="mt-4 text-gray-500 dark:text-gray-400">
            No accounts yet
          </ThemedText>
          <ThemedText variant="caption" className="mt-2 text-center px-8">
            Create your first account to start tracking your money
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={accounts}
          renderItem={renderAccount}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 80 }}
          className="flex-1"
        />
      )}

      <View className="flex-row gap-2">
        <Button
          title="Transfer"
          onPress={() => setTransferModalVisible(true)}
          className="flex-1"
          disabled={accounts.length < 2}
        />
        <Button
          title="Add Account"
          onPress={() => router.push('/accounts/create')}
          className="flex-1"
        />
      </View>

      <TransferModal
        visible={transferModalVisible}
        onClose={() => setTransferModalVisible(false)}
        onSuccess={handleTransferSuccess}
        accounts={accounts}
      />
    </Screen>
  );
}
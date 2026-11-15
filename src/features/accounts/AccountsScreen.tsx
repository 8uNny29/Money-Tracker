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
import { DesignSystem } from '@/constants/designSystem';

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

  const renderAccount = ({ item, index }: { item: Account; index: number }) => (
    <View
      className={`flex-row items-center p-base ${
        index < accounts.length - 1 ? 'border-b border-stone-200 dark:border-stone-800' : ''
      }`}
      style={{
        borderLeftWidth: DesignSystem.accentBorder.medium,
        borderLeftColor: item.color,
      }}
    >
      <View className="flex-1 ml-3">
        <ThemedText variant="subtitle">{item.name}</ThemedText>
        <ThemedText variant="caption" className="capitalize mt-0.5">
          {item.type.replace('-', ' ')}
        </ThemedText>
        <ThemedText variant="body" className="font-semibold mt-1">
          {formatCurrency(item.balance)}
        </ThemedText>
      </View>
      <TouchableOpacity
        onPress={() => router.push(`/accounts/edit?id=${item.id}`)}
        className="p-2"
      >
        <Feather name="edit-2" size={18} color={DesignSystem.colors.ui.light.text} />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => handleDelete(item.id, item.name)}
        className="p-2"
      >
        <Feather name="trash-2" size={18} color={DesignSystem.colors.data.critical} />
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
    <Screen className="p-base">
      <ThemedText variant="title" className="mb-medium">
        Accounts
      </ThemedText>

      {accounts.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="inbox" size={64} color={DesignSystem.colors.ui.light.textMuted} />
          <ThemedText variant="subtitle" className="mt-medium text-stone-500 dark:text-stone-400">
            No accounts yet
          </ThemedText>
          <ThemedText variant="caption" className="mt-small text-center px-8">
            Create your first account to start tracking your money
          </ThemedText>
        </View>
      ) : (
        <View className="border border-stone-200 dark:border-stone-800 mb-medium">
          <FlatList
            data={accounts}
            renderItem={renderAccount}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
          />
        </View>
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
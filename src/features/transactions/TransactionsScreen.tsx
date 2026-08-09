import { View, FlatList, TouchableOpacity, Text, Alert, ScrollView } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import type { Transaction, Account } from '@/src/db/schema';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { formatCurrency, formatDate, groupTransactionsByDate, getMonthStartISO, getMonthEndISO } from '@/src/utils/formatters';
import { QuickAddModal } from './QuickAddModal';
import { Feather } from '@expo/vector-icons';

type FilterType = 'all' | 'income' | 'expense';
type SourceFilterType = 'all' | 'manual' | 'bill' | 'debt';

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sourceFilter, setSourceFilter] = useState<SourceFilterType>('all');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);

  const txRepo = useTransactionRepository();
  const accRepo = useAccountRepository();

  const loadData = async () => {
    try {
      let txData: Transaction[];
      
      if (sourceFilter === 'all') {
        txData = await txRepo.getTransactionsByDateRange(getMonthStartISO(), getMonthEndISO());
      } else {
        const allTx = await txRepo.getTransactionsByDateRange(getMonthStartISO(), getMonthEndISO());
        if (sourceFilter === 'manual') {
          txData = allTx.filter(tx => !tx.billId && !tx.debtId);
        } else if (sourceFilter === 'bill') {
          txData = allTx.filter(tx => tx.billId);
        } else {
          txData = allTx.filter(tx => tx.debtId);
        }
      }

      setTransactions(txData);
      
      const accData = await accRepo.getAllAccounts();
      setAccounts(accData);

      const income = await txRepo.getTotalByType('income', getMonthStartISO(), getMonthEndISO());
      const expense = await txRepo.getTotalByType('expense', getMonthStartISO(), getMonthEndISO());
      setTotalIncome(income);
      setTotalExpense(expense);
    } catch (error) {
      console.error('Failed to load transactions:', error);
      Alert.alert('Error', 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [sourceFilter])
  );

  const handleDelete = async (id: string, tx: Transaction) => {
    if (tx.billId || tx.debtId) {
      Alert.alert(
        'Tidak Bisa Dihapus',
        'Transaksi ini terhubung dengan tagihan/utang. Batalkan pembayaran dari halaman Bills/Debts.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Delete Transaction',
      'Are you sure? This will also update account balance.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await txRepo.deleteTransaction(id);
              loadData();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete transaction');
            }
          },
        },
      ]
    );
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (filter === 'all') return true;
    return tx.type === filter;
  });

  const groupedTransactions = groupTransactionsByDate(filteredTransactions);

  const getBadgeInfo = (tx: Transaction) => {
    if (tx.billId) {
      return { label: 'Tagihan', color: 'bg-blue-600' };
    } else if (tx.debtId) {
      return { label: tx.type === 'expense' ? 'Utang' : 'Piutang', color: tx.type === 'expense' ? 'bg-red-600' : 'bg-green-600' };
    }
    return null;
  };

  const renderTransaction = ({ item }: { item: Transaction }) => {
    const account = accounts.find((a) => a.id === item.accountId);
    const badge = getBadgeInfo(item);

    return (
      <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-2 flex-row items-center">
        <View
          className="w-10 h-10 rounded-full mr-3"
          style={{ backgroundColor: account?.color || '#6B7280' }}
        />
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <ThemedText variant="subtitle">{item.category}</ThemedText>
            {badge && (
              <View className={`px-2 py-0.5 rounded ${badge.color}`}>
                <ThemedText variant="caption" className="text-white text-xs">
                  {badge.label}
                </ThemedText>
              </View>
            )}
          </View>
          <ThemedText variant="caption">{account?.name}</ThemedText>
          {item.note && (
            <ThemedText variant="caption" className="italic">
              {item.note}
            </ThemedText>
          )}
        </View>
        <View className="items-end">
          <ThemedText
            variant="subtitle"
            className={item.type === 'income' ? 'text-green-600' : item.type === 'expense' ? 'text-red-600' : 'text-gray-600'}
          >
            {item.type === 'income' ? '+' : item.type === 'expense' ? '-' : '±'}{formatCurrency(item.amount)}
          </ThemedText>
        </View>
        <TouchableOpacity onPress={() => handleDelete(item.id, item)} className="ml-3 p-2">
          <Feather name="trash-2" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <Screen className="justify-center items-center">
        <ThemedText>Loading transactions...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen className="p-4">
      {/* Summary */}
      <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-4">
        <ThemedText variant="caption" className="mb-2">This Month</ThemedText>
        <View className="flex-row justify-between">
          <View>
            <ThemedText variant="caption">Income</ThemedText>
            <ThemedText variant="subtitle" className="text-green-600">
              {formatCurrency(totalIncome)}
            </ThemedText>
          </View>
          <View>
            <ThemedText variant="caption">Expense</ThemedText>
            <ThemedText variant="subtitle" className="text-red-600">
              {formatCurrency(totalExpense)}
            </ThemedText>
          </View>
          <View>
            <ThemedText variant="caption">Net</ThemedText>
            <ThemedText variant="subtitle" className={totalIncome - totalExpense >= 0 ? 'text-green-600' : 'text-red-600'}>
              {formatCurrency(totalIncome - totalExpense)}
            </ThemedText>
          </View>
        </View>
      </View>

      {/* Type Filter */}
      <View className="flex-row mb-3">
        {(['all', 'income', 'expense'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            onPress={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg mr-2 ${
              filter === f ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
            }`}
          >
            <Text
              className={`capitalize ${
                filter === f ? 'text-white' : 'text-gray-700 dark:text-gray-300'
              }`}
            >
              {f}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Source Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
        <View className="flex-row gap-2">
          {(['all', 'manual', 'bill', 'debt'] as const).map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setSourceFilter(f)}
              className={`px-3 py-1.5 rounded-full ${
                sourceFilter === f ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'
              }`}
            >
              <Text
                className={`text-sm ${
                  sourceFilter === f ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                {f === 'all' ? 'Semua' : f === 'manual' ? 'Manual' : f === 'bill' ? 'Tagihan' : 'Utang/Piutang'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Transactions List */}
      {filteredTransactions.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="file-text" size={64} color="#9CA3AF" />
          <ThemedText variant="subtitle" className="mt-4 text-gray-500">
            No transactions yet
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={Object.keys(groupedTransactions).sort().reverse()}
          renderItem={({ item: date }) => (
            <View className="mb-4">
              <ThemedText variant="caption" className="mb-2">
                {formatDate(date)}
              </ThemedText>
              {groupedTransactions[date].map((tx) => (
                <View key={tx.id}>{renderTransaction({ item: tx })}</View>
              ))}
            </View>
          )}
          keyExtractor={(item) => item}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 96 }}
          className="flex-1"
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        className="absolute bottom-6 right-6 bg-blue-600 w-16 h-16 rounded-full items-center justify-center shadow-lg"
        style={{ elevation: 8 }}
      >
        <Feather name="plus" size={28} color="white" />
      </TouchableOpacity>

      <QuickAddModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSuccess={() => {
          setModalVisible(false);
          loadData();
        }}
        accounts={accounts}
      />
    </Screen>
  );
}
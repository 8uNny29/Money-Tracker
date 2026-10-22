import { View, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { router } from 'expo-router';
import { useDebtRepository } from '@/src/db/repositories/debtRepository';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import type { Debt } from '@/src/db/schema';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Button } from '@/src/components/Button';
import { formatCurrency, formatDate } from '@/src/utils/formatters';
import { Feather } from '@expo/vector-icons';
import { PayDebtModal } from './components/PayDebtModal';

export default function DebtsScreen() {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [filter, setFilter] = useState<'all' | 'debt' | 'receivable'>('all');
  const [loading, setLoading] = useState(true);
  const [totalDebt, setTotalDebt] = useState(0);
  const [totalReceivable, setTotalReceivable] = useState(0);
  const [selectedDebt, setSelectedDebt] = useState<Debt | null>(null);
  const [payModalVisible, setPayModalVisible] = useState(false);
  const [expandedDebtId, setExpandedDebtId] = useState<string | null>(null);
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);

  const debtRepo = useDebtRepository();
  const transactionRepo = useTransactionRepository();

  // Legacy debts have no bucket: ask once, on first visit, which bucket they belong to.
  const promptUserForBucket = async (debt: Debt) => {
    await new Promise<void>((resolve) => {
      Alert.alert(
        'Pilih Kategori',
        `Utang ke "${debt.personName}" belum punya kategori. Pilih kategori agar pembayaran dihitung di Expense Breakdown.`,
        [
          {
            text: 'Needs',
            onPress: async () => {
              await debtRepo.updateDebt(debt.id, { bucket: 'needs' });
              resolve();
            },
          },
          {
            text: 'Wants',
            onPress: async () => {
              await debtRepo.updateDebt(debt.id, { bucket: 'wants' });
              resolve();
            },
          },
          { text: 'Nanti', style: 'cancel', onPress: () => resolve() },
        ],
        { cancelable: true }
      );
    });
  };

  const loadDebts = async () => {
    try {
      let data: Debt[];
      if (filter === 'all') {
        data = await debtRepo.getAllDebts();
      } else {
        data = await debtRepo.getDebtsByType(filter);
      }
      setDebts(data);

      // Prompt for bucket on legacy debts (type=debt, no bucket, not settled)
      const legacyDebts = data.filter(d => d.type === 'debt' && !d.bucket && !d.isSettled);
      for (const debt of legacyDebts) {
        await promptUserForBucket(debt);
      }

      // Reload to get updated bucket values
      if (legacyDebts.length > 0) {
        if (filter === 'all') {
          data = await debtRepo.getAllDebts();
        } else {
          data = await debtRepo.getDebtsByType(filter);
        }
        setDebts(data);
      }

      const [debt, receivable] = await Promise.all([
        debtRepo.getTotalByType('debt'),
        debtRepo.getTotalByType('receivable'),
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

  const handlePayPress = (debt: Debt) => {
    setSelectedDebt(debt);
    setPayModalVisible(true);
  };

  const handleToggleExpand = async (debtId: string) => {
    if (expandedDebtId === debtId) {
      setExpandedDebtId(null);
      setPaymentHistory([]);
    } else {
      setExpandedDebtId(debtId);
      try {
        const history = await debtRepo.getPaymentTransactions(debtId);
        setPaymentHistory(history);
      } catch (error) {
        console.error('Failed to load payment history:', error);
      }
    }
  };

  const handleToggleSettled = async (debt: Debt) => {
    if (debt.isSettled) {
      // Unsettled: reset all payments
      Alert.alert(
        'Batalkan Semua Pembayaran',
        `Ini akan menghapus semua transaksi pembayaran ${debt.type === 'debt' ? 'utang' : 'piutang'} dan mengembalikan saldo akun. Lanjutkan?`,
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Batalkan',
            style: 'destructive',
            onPress: async () => {
              try {
                // Get all linked transactions
                const transactions = await debtRepo.getPaymentTransactions(debt.id);
                
                // Delete all linked transactions (will auto-reverse balance)
                for (const tx of transactions) {
                  await transactionRepo.deleteTransaction(tx.id);
                }
                
                // Reset debt
                await debtRepo.resetAllPayments(debt.id);
                
                loadDebts();
              } catch (error) {
                console.error('Failed to unsettled debt:', error);
                Alert.alert('Error', 'Gagal membatalkan pembayaran');
              }
            },
          },
        ]
      );
    } else {
      // Do nothing for now - user can only pay via "Bayar" button
      return;
    }
  };

  const handleUndoPayment = async (transactionId: string, amount: number, debtId: string) => {
    Alert.alert(
      'Batalkan Pembayaran',
      `Batalkan pembayaran ${formatCurrency(amount)}? Saldo akun akan dikembalikan.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Batalkan',
          style: 'destructive',
          onPress: async () => {
            try {
              // Delete transaction (will auto-reverse balance)
              await transactionRepo.deleteTransaction(transactionId);
              
              // Remove payment from debt
              await debtRepo.removePayment(debtId, amount);
              
              loadDebts();
              handleToggleExpand(debtId); // Refresh history
            } catch (error) {
              console.error('Failed to undo payment:', error);
              Alert.alert('Error', 'Gagal membatalkan pembayaran');
            }
          },
        },
      ]
    );
  };

  const handleDelete = async (id: string, personName: string) => {
    Alert.alert('Delete Debt', `Are you sure you want to delete debt with "${personName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await debtRepo.deleteDebt(id);
            loadDebts();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete debt');
          }
        },
      },
    ]);
  };

  const renderDebt = ({ item }: { item: Debt }) => {
    const remaining = item.amount - item.paidAmount;
    const isExpanded = expandedDebtId === item.id;

    return (
      <View
        className={`p-4 rounded-lg mb-3 ${
          item.isSettled 
            ? 'bg-gray-100 dark:bg-gray-800 opacity-60'
            : item.type === 'debt' 
              ? 'bg-red-50 dark:bg-red-900/20' 
              : 'bg-green-50 dark:bg-green-900/20'
        }`}
      >
        <TouchableOpacity onPress={() => handleToggleExpand(item.id)}>
          <View className="flex-row items-center mb-2">
            <TouchableOpacity onPress={() => handleToggleSettled(item)} className="mr-3">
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
              <View className="flex-row items-center mb-1 flex-wrap gap-2">
                <ThemedText variant="subtitle" className={item.isSettled ? 'line-through' : ''}>
                  {item.personName}
                </ThemedText>
                <View
                  className={`px-2 py-1 rounded ${
                    item.type === 'debt' ? 'bg-red-600' : 'bg-green-600'
                  }`}
                >
                  <ThemedText variant="caption" className="text-white text-xs">
                    {item.type === 'debt' ? 'Utang' : 'Piutang'}
                  </ThemedText>
                </View>
                {item.type === 'debt' && item.bucket && (
                  <View
                    className={`px-2 py-1 rounded ${
                      item.bucket === 'needs' ? 'bg-blue-600' : 'bg-amber-600'
                    }`}
                  >
                    <ThemedText variant="caption" className="text-white text-xs font-semibold">
                      {item.bucket === 'needs' ? 'Needs' : 'Wants'}
                    </ThemedText>
                  </View>
                )}
                {item.isSettled && (
                  <View className="px-2 py-1 rounded bg-green-600">
                    <ThemedText variant="caption" className="text-white text-xs">
                      Lunas
                    </ThemedText>
                  </View>
                )}
              </View>
              <ThemedText variant="caption">Due: {formatDate(item.dueDate)}</ThemedText>
              {item.notes && (
                <ThemedText variant="caption" className="italic mt-1">
                  {item.notes}
                </ThemedText>
              )}
            </View>

            <View className="items-end">
              <TouchableOpacity onPress={() => handleDelete(item.id, item.personName)} className="p-2">
                <Feather name="trash-2" size={18} color="#EF4444" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Amount Info */}
          <View className="mt-2 mb-2">
            <View className="flex-row justify-between">
              <ThemedText variant="caption">Total:</ThemedText>
              <ThemedText variant="caption">{formatCurrency(item.amount)}</ThemedText>
            </View>
            {item.paidAmount > 0 && (
              <>
                <View className="flex-row justify-between">
                  <ThemedText variant="caption">Sudah dibayar:</ThemedText>
                  <ThemedText variant="caption" className="text-green-600 dark:text-green-400">
                    {formatCurrency(item.paidAmount)}
                  </ThemedText>
                </View>
                {!item.isSettled && (
                  <View className="flex-row justify-between mt-1">
                    <ThemedText variant="body" className="font-bold">Sisa:</ThemedText>
                    <ThemedText variant="body" className="font-bold">
                      {formatCurrency(remaining)}
                    </ThemedText>
                  </View>
                )}
              </>
            )}
            {item.paidAmount === 0 && (
              <ThemedText variant="body" className="font-bold mt-1">
                {formatCurrency(item.amount)}
              </ThemedText>
            )}
          </View>

          {/* Progress Bar */}
          {item.paidAmount > 0 && (
            <View className="bg-gray-200 dark:bg-gray-700 h-2 rounded-full mb-2">
              <View
                className="bg-green-600 h-2 rounded-full"
                style={{ width: `${Math.min((item.paidAmount / item.amount) * 100, 100)}%` }}
              />
            </View>
          )}
        </TouchableOpacity>

        {/* Payment History (Expanded) */}
        {isExpanded && (
          <View className="mt-3 pt-3 border-t border-gray-300 dark:border-gray-600">
            <ThemedText variant="subtitle" className="mb-2">Riwayat Pembayaran</ThemedText>
            {paymentHistory.length === 0 ? (
              <ThemedText variant="caption" className="text-gray-500 dark:text-gray-400">Belum ada pembayaran</ThemedText>
            ) : (
              paymentHistory.map((tx) => (
                <View key={tx.id} className="flex-row justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <View className="flex-1">
                    <ThemedText variant="body">{formatCurrency(tx.amount)}</ThemedText>
                    <ThemedText variant="caption">{formatDate(tx.date)}</ThemedText>
                  </View>
                  <TouchableOpacity onPress={() => handleUndoPayment(tx.id, tx.amount, item.id)}>
                    <Feather name="x-circle" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}

        {/* Pay Button */}
        {!item.isSettled && (
          <Button
            title={item.paidAmount > 0 ? 'Bayar Lagi' : 'Bayar'}
            onPress={() => handlePayPress(item)}
            style={{ marginTop: 8 }}
          />
        )}
      </View>
    );
  };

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
        Utang & Piutang
      </ThemedText>

      {/* Summary */}
      <View className="flex-row gap-2 mb-4">
        <View className="flex-1 bg-red-100 dark:bg-red-900/30 p-3 rounded-lg">
          <ThemedText variant="caption">Total Utang</ThemedText>
          <ThemedText variant="body" className="font-bold text-red-600 dark:text-red-400">
            {formatCurrency(totalDebt)}
          </ThemedText>
        </View>
        <View className="flex-1 bg-green-100 dark:bg-green-900/30 p-3 rounded-lg">
          <ThemedText variant="caption">Total Piutang</ThemedText>
          <ThemedText variant="body" className="font-bold text-green-600 dark:text-green-400">
            {formatCurrency(totalReceivable)}
          </ThemedText>
        </View>
      </View>

      {/* Filter */}
      <View className="flex-row mb-4">
        <TouchableOpacity
          onPress={() => setFilter('all')}
          className={`flex-1 py-2 rounded-lg mr-2 ${
            filter === 'all' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
          }`}
        >
          <ThemedText
            variant="body"
            className={`text-center ${filter === 'all' ? 'text-white' : ''}`}
          >
            Semua
          </ThemedText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setFilter('debt')}
          className={`flex-1 py-2 rounded-lg mr-2 ${
            filter === 'debt' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
          }`}
        >
          <ThemedText
            variant="body"
            className={`text-center ${filter === 'debt' ? 'text-white' : ''}`}
          >
            Utang
          </ThemedText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setFilter('receivable')}
          className={`flex-1 py-2 rounded-lg ${
            filter === 'receivable' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
          }`}
        >
          <ThemedText
            variant="body"
            className={`text-center ${filter === 'receivable' ? 'text-white' : ''}`}
          >
            Piutang
          </ThemedText>
        </TouchableOpacity>
      </View>

      {/* Debts List */}
      {debts.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="file-text" size={48} color="#9CA3AF" />
          <ThemedText variant="body" className="text-gray-500 mt-4">
            Tidak ada {filter === 'debt' ? 'utang' : filter === 'receivable' ? 'piutang' : 'data'}
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={debts}
          renderItem={renderDebt}
          keyExtractor={item => item.id}
          contentContainerStyle={{ paddingBottom: 80 }}
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        onPress={() => router.push('/debts/create')}
        className="absolute bottom-6 right-6 bg-blue-600 w-14 h-14 rounded-full items-center justify-center shadow-lg"
        style={{ elevation: 5 }}
      >
        <Feather name="plus" size={24} color="white" />
      </TouchableOpacity>

      {/* Payment Modal */}
      <PayDebtModal
        visible={payModalVisible}
        debt={selectedDebt}
        onClose={() => {
          setPayModalVisible(false);
          setSelectedDebt(null);
        }}
        onSuccess={loadDebts}
      />
    </Screen>
  );
}
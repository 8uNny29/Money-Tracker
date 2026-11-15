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
import { DesignSystem } from '@/constants/designSystem';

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
    const progress = item.amount > 0 ? (item.paidAmount / item.amount) * 100 : 0;

    return (
      <View className="border-b border-stone-200 dark:border-stone-800 p-base">
        <TouchableOpacity onPress={() => handleToggleExpand(item.id)}>
          <View className="flex-row items-start mb-small">
            <TouchableOpacity onPress={() => handleToggleSettled(item)} className="mr-3 mt-1">
              <View
                className={`w-5 h-5 border-2 items-center justify-center ${
                  item.isSettled
                    ? 'bg-success border-success'
                    : item.type === 'debt'
                    ? 'border-critical'
                    : 'border-success'
                }`}
              >
                {item.isSettled && <Feather name="check" size={12} color="white" />}
              </View>
            </TouchableOpacity>

            <View className="flex-1">
              <View className="flex-row items-center flex-wrap gap-2 mb-1">
                <ThemedText variant="subtitle" className={item.isSettled ? 'line-through' : ''}>
                  {item.personName}
                </ThemedText>
                <View
                  className="px-2 py-0.5 rounded-pill"
                  style={{ backgroundColor: item.type === 'debt' ? DesignSystem.colors.data.critical : DesignSystem.colors.data.success }}
                >
                  <ThemedText variant="micro" className="text-white">
                    {item.type === 'debt' ? 'Utang' : 'Piutang'}
                  </ThemedText>
                </View>
                {item.type === 'debt' && item.bucket && (
                  <View
                    className="px-2 py-0.5 rounded-pill"
                    style={{ backgroundColor: item.bucket === 'needs' ? DesignSystem.colors.chart.needs : DesignSystem.colors.chart.wants }}
                  >
                    <ThemedText variant="micro" className="text-white">
                      {item.bucket === 'needs' ? 'Needs' : 'Wants'}
                    </ThemedText>
                  </View>
                )}
                {item.isSettled && (
                  <View className="px-2 py-0.5 rounded-pill bg-success">
                    <ThemedText variant="micro" className="text-white">
                      Lunas
                    </ThemedText>
                  </View>
                )}
              </View>
              <ThemedText variant="caption">Due: {formatDate(item.dueDate)}</ThemedText>
              {item.notes && (
                <ThemedText variant="caption" className="italic mt-0.5">
                  {item.notes}
                </ThemedText>
              )}
            </View>

            <TouchableOpacity onPress={() => handleDelete(item.id, item.personName)} className="p-2">
              <Feather name="trash-2" size={18} color={DesignSystem.colors.data.critical} />
            </TouchableOpacity>
          </View>

          {/* Amount Info */}
          <View className="mb-small">
            <View className="flex-row justify-between">
              <ThemedText variant="caption">Total:</ThemedText>
              <ThemedText variant="body" className="font-semibold">{formatCurrency(item.amount)}</ThemedText>
            </View>
            {item.paidAmount > 0 && (
              <>
                <View className="flex-row justify-between">
                  <ThemedText variant="caption">Sudah dibayar:</ThemedText>
                  <ThemedText variant="caption" style={{ color: DesignSystem.colors.data.success }}>
                    {formatCurrency(item.paidAmount)}
                  </ThemedText>
                </View>
                {!item.isSettled && (
                  <View className="flex-row justify-between mt-0.5">
                    <ThemedText variant="caption" className="font-semibold">Sisa:</ThemedText>
                    <ThemedText variant="body" className="font-semibold">
                      {formatCurrency(remaining)}
                    </ThemedText>
                  </View>
                )}
              </>
            )}
          </View>

          {/* Progress Bar - inline */}
          {item.paidAmount > 0 && (
            <View className="h-1.5 bg-stone-200 dark:bg-stone-800 rounded-pill overflow-hidden mb-small">
              <View
                className="h-full bg-success"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </View>
          )}
        </TouchableOpacity>

        {/* Payment History (Expanded) */}
        {isExpanded && (
          <View className="mt-small pt-small border-t border-stone-200 dark:border-stone-800">
            <ThemedText variant="subtitle" className="mb-small">Riwayat Pembayaran</ThemedText>
            {paymentHistory.length === 0 ? (
              <ThemedText variant="caption">Belum ada pembayaran</ThemedText>
            ) : (
              paymentHistory.map((tx) => (
                <View key={tx.id} className="flex-row justify-between items-center py-2 border-b border-stone-200 dark:border-stone-800">
                  <View className="flex-1">
                    <ThemedText variant="body">{formatCurrency(tx.amount)}</ThemedText>
                    <ThemedText variant="caption">{formatDate(tx.date)}</ThemedText>
                  </View>
                  <TouchableOpacity onPress={() => handleUndoPayment(tx.id, tx.amount, item.id)}>
                    <Feather name="x-circle" size={20} color={DesignSystem.colors.data.critical} />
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
    <Screen className="p-base">
      <ThemedText variant="title" className="mb-medium">
        Utang & Piutang
      </ThemedText>

      {/* Summary - 2 col inline */}
      <View className="flex-row border border-stone-200 dark:border-stone-800 mb-medium">
        <View className="flex-1 p-base border-r border-stone-200 dark:border-stone-800">
          <ThemedText variant="micro">Total Utang</ThemedText>
          <ThemedText variant="title" style={{ color: DesignSystem.colors.data.critical }}>
            {formatCurrency(totalDebt)}
          </ThemedText>
        </View>
        <View className="flex-1 p-base">
          <ThemedText variant="micro">Total Piutang</ThemedText>
          <ThemedText variant="title" style={{ color: DesignSystem.colors.data.success }}>
            {formatCurrency(totalReceivable)}
          </ThemedText>
        </View>
      </View>

      {/* Filter - border buttons */}
      <View className="flex-row gap-2 mb-medium">
        <TouchableOpacity
          onPress={() => setFilter('all')}
          className={`flex-1 py-2 border border-stone-200 dark:border-stone-800 ${
            filter === 'all' ? '' : ''
          }`}
          style={filter === 'all' ? { backgroundColor: DesignSystem.colors.accent.primary } : {}}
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
          className={`flex-1 py-2 border border-stone-200 dark:border-stone-800`}
          style={filter === 'debt' ? { backgroundColor: DesignSystem.colors.accent.primary } : {}}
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
          className={`flex-1 py-2 border border-stone-200 dark:border-stone-800`}
          style={filter === 'receivable' ? { backgroundColor: DesignSystem.colors.accent.primary } : {}}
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
          <Feather name="file-text" size={64} color={DesignSystem.colors.ui.light.textMuted} />
          <ThemedText variant="subtitle" className="mt-medium text-stone-500 dark:text-stone-400">
            Tidak ada {filter === 'debt' ? 'utang' : filter === 'receivable' ? 'piutang' : 'data'}
          </ThemedText>
        </View>
      ) : (
        <View className="border border-stone-200 dark:border-stone-800 mb-medium">
          <FlatList
            data={debts}
            renderItem={renderDebt}
            keyExtractor={item => item.id}
            scrollEnabled={false}
          />
        </View>
      )}

      {/* FAB - sharp */}
      <TouchableOpacity
        onPress={() => router.push('/debts/create')}
        className="absolute bottom-6 right-6 w-14 h-14 items-center justify-center"
        style={{
          backgroundColor: DesignSystem.colors.accent.primary,
          borderRadius: DesignSystem.borderRadius.subtle,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
        }}
      >
        <Feather name="plus" size={28} color="white" />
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
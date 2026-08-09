import { View, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { router } from 'expo-router';
import { useBillRepository } from '@/src/db/repositories/billRepository';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import type { Bill } from '@/src/db/schema';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Button } from '@/src/components/Button';
import { formatCurrency } from '@/src/utils/formatters';
import { Feather } from '@expo/vector-icons';
import { PayBillModal } from './components/PayBillModal';

export default function BillsScreen() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [filter, setFilter] = useState<'all' | 'unpaid'>('unpaid');
  const [loading, setLoading] = useState(true);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [payModalVisible, setPayModalVisible] = useState(false);

  const billRepo = useBillRepository();
  const transactionRepo = useTransactionRepository();

  const loadBills = async () => {
    try {
      // Auto-reset paid bills that should be unpaid for new cycle
      await billRepo.autoResetPaidBills();
      
      const data = filter === 'all' ? await billRepo.getAllBills() : await billRepo.getUnpaidBills();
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

  const handlePayPress = (bill: Bill) => {
    setSelectedBill(bill);
    setPayModalVisible(true);
  };

  const handleTogglePaid = async (bill: Bill) => {
    if (bill.isPaid) {
      // Unpay: delete linked transaction
      Alert.alert(
        'Batalkan Pembayaran',
        'Ini akan menghapus transaksi pembayaran dan mengembalikan saldo akun. Lanjutkan?',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Batalkan',
            style: 'destructive',
            onPress: async () => {
              try {
                // Find and delete linked transaction
                const transactions = await transactionRepo.getLinkedTransactions('bill');
                const linkedTx = transactions.find(tx => tx.billId === bill.id);
                
                if (linkedTx) {
                  await transactionRepo.deleteTransaction(linkedTx.id);
                }
                
                // Mark bill as unpaid
                await billRepo.markAsUnpaid(bill.id);
                loadBills();
              } catch (error) {
                console.error('Failed to unpay bill:', error);
                Alert.alert('Error', 'Gagal membatalkan pembayaran');
              }
            },
          },
        ]
      );
    } else {
      // Pay: show modal
      handlePayPress(bill);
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
            await billRepo.deleteBill(id);
            loadBills();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete bill');
          }
        },
      },
    ]);
  };

  const renderBill = ({ item }: { item: Bill }) => (
    <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3">
      <View className="flex-row items-center mb-2">
        <TouchableOpacity onPress={() => handleTogglePaid(item)} className="mr-3">
          <View
            className={`w-6 h-6 rounded border-2 items-center justify-center ${
              item.isPaid ? 'bg-green-600 border-green-600' : 'border-gray-400 dark:border-gray-600'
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
            Due: Day {item.dueDate} â€¢ {item.frequency === 'monthly' ? 'Bulanan' : 'Tahunan'}
          </ThemedText>
          {item.isPaid && item.lastPaidDate && (
            <ThemedText variant="caption" className="text-green-600 dark:text-green-400">
              Dibayar: {new Date(item.lastPaidDate).toLocaleDateString('id-ID')}
            </ThemedText>
          )}
        </View>

        <TouchableOpacity onPress={() => handleDelete(item.id, item.title)} className="p-2">
          <Feather name="trash-2" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <View className="flex-row justify-between items-center">
        <ThemedText variant="body" className="font-bold">
          {formatCurrency(item.amount)}
        </ThemedText>
        
        {!item.isPaid && (
          <Button
            title="Bayar"
            onPress={() => handlePayPress(item)}
            style={{ paddingHorizontal: 16, paddingVertical: 6 }}
          />
        )}
      </View>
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
            Belum Dibayar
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
            Semua
          </ThemedText>
        </TouchableOpacity>
      </View>

      {/* Bills List */}
      {bills.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="file-text" size={48} color="#9CA3AF" />
          <ThemedText variant="body" className="text-gray-500 mt-4">
            {filter === 'unpaid' ? 'Tidak ada tagihan yang belum dibayar' : 'Belum ada tagihan'}
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={bills}
          renderItem={renderBill}
          keyExtractor={item => item.id}
          contentContainerStyle={{ paddingBottom: 80 }}
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        onPress={() => router.push('/bills/create')}
        className="absolute bottom-6 right-6 bg-blue-600 w-14 h-14 rounded-full items-center justify-center shadow-lg"
        style={{ elevation: 5 }}
      >
        <Feather name="plus" size={24} color="white" />
      </TouchableOpacity>

      {/* Payment Modal */}
      <PayBillModal
        visible={payModalVisible}
        bill={selectedBill}
        onClose={() => {
          setPayModalVisible(false);
          setSelectedBill(null);
        }}
        onSuccess={loadBills}
      />
    </Screen>
  );
}
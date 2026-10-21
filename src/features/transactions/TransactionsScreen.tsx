import { View, FlatList, TouchableOpacity, Text, Alert, Modal, Keyboard } from 'react-native';
import { useState, useCallback, useEffect } from 'react';
import { useFocusEffect } from 'expo-router';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { useCategoryRepository } from '@/src/db/repositories/categoryRepository';
import type { Transaction, Account, ExpenseCategory } from '@/src/db/schema';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { formatCurrency, formatDate, groupTransactionsByDate, getMonthRangeISO, formatMonthYear } from '@/src/utils/formatters';
import { QuickAddModal } from './QuickAddModal';
import { isBungaTx, isPurifikasiTx } from '@/src/utils/purification';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type FilterType = 'all' | 'income' | 'expense';
type BucketFilterType = 'all' | 'needs' | 'wants';

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [bucketFilter, setBucketFilter] = useState<BucketFilterType>('all');
  const [selectedSubCat, setSelectedSubCat] = useState<string>('all');
  const [availableCategories, setAvailableCategories] = useState<ExpenseCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear());
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const insets = useSafeAreaInsets();

  const txRepo = useTransactionRepository();
  const accRepo = useAccountRepository();
  const catRepo = useCategoryRepository();

  const { start, end, year, month } = getMonthRangeISO(monthOffset);

  const loadData = useCallback(async () => {
    try {
      const txData = await txRepo.getTransactionsByDateRange(start, end);
      setTransactions(txData);

      const accData = await accRepo.getAllAccounts();
      setAccounts(accData);

      const catData = await catRepo.getAllCategories();
      setAvailableCategories(catData);

      const income = await txRepo.getTotalByType('income', start, end);
      const expense = await txRepo.getTotalByType('expense', start, end);
      setTotalIncome(income);
      setTotalExpense(expense);
    } catch {
      Alert.alert('Error', 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  }, [start, end, txRepo, accRepo, catRepo]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    const showListener = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });

    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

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
            } catch {
              Alert.alert('Error', 'Failed to delete transaction');
            }
          },
        },
      ]
    );
  };

  const filteredTransactions = transactions.filter((tx) => {
    // Basic type filter
    if (filter !== 'all' && tx.type !== filter) return false;

    // Bucket filter (only applies to expense)
    if (bucketFilter !== 'all') {
      if (tx.type !== 'expense') return false;
      if (tx.bucket !== bucketFilter) return false;
    }

    // Sub-category filter
    if (selectedSubCat !== 'all') {
      if (tx.categoryId !== selectedSubCat && tx.category !== selectedSubCat) return false;
    }

    return true;
  });

  // Categories to show in horizontal filter
  const displayedCategories = availableCategories.filter((c) => {
    if (bucketFilter === 'all') return true;
    return c.bucket === bucketFilter;
  });

  const groupedTransactions = groupTransactionsByDate(filteredTransactions);

  const getBadgeInfo = (tx: Transaction) => {
    if (tx.billId) {
      return { label: 'Tagihan', color: 'bg-blue-600' };
    } else if (tx.debtId) {
      return { label: tx.type === 'expense' ? 'Utang' : 'Piutang', color: tx.type === 'expense' ? 'bg-red-600' : 'bg-green-600' };
    } else if (isBungaTx(tx)) {
      return { label: 'Bunga', color: 'bg-gray-500' };
    } else if (isPurifikasiTx(tx)) {
      return { label: 'Purifikasi', color: 'bg-gray-500' };
    } else if (tx.type === 'transfer') {
      return { label: 'Transfer', color: 'bg-orange-600' };
    }
    return null;
  };

  const renderTransaction = ({ item }: { item: Transaction }) => {
    const account = accounts.find((a) => a.id === item.accountId);
    const badge = getBadgeInfo(item);
    
    // For transfer: get destination account name
    const toAccount = item.toAccountId ? accounts.find((a) => a.id === item.toAccountId) : null;
    
    let amountPrefix = '';
    let amountColor = 'text-gray-600 dark:text-gray-400';
    
    if (item.type === 'income') {
      amountPrefix = '+';
      amountColor = 'text-green-600 dark:text-green-400';
    } else if (item.type === 'expense') {
      amountPrefix = '-';
      amountColor = 'text-red-600 dark:text-red-400';
    } else if (item.type === 'transfer') {
      amountPrefix = '';
      amountColor = 'text-orange-600 dark:text-orange-400';
    } else if (isBungaTx(item)) {
      amountPrefix = '+';
      amountColor = 'text-gray-500 dark:text-gray-400';
    } else if (isPurifikasiTx(item)) {
      amountPrefix = '-';
      amountColor = 'text-gray-500 dark:text-gray-400';
    }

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
          {item.type === 'transfer' && toAccount ? (
            <ThemedText variant="caption">
              {account?.name} → {toAccount.name}
            </ThemedText>
          ) : (
            <ThemedText variant="caption">{account?.name}</ThemedText>
          )}
          {item.note && (
            <ThemedText variant="caption" className="italic">
              {item.note}
            </ThemedText>
          )}
        </View>
        <View className="items-end">
          <ThemedText variant="subtitle" className={amountColor}>
            {amountPrefix}{formatCurrency(item.amount)}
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
      {/* Month navigation */}
      <View className="flex-row items-center justify-between mb-4">
        <TouchableOpacity
          onPress={() => setMonthOffset((o) => o - 1)}
          className="p-2 bg-white dark:bg-gray-800 rounded-lg"
        >
          <Feather name="chevron-left" size={20} color="#6B7280" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            setPickerYear(year);
            setPickerVisible(true);
          }}
          className="flex-row items-center px-4 py-2 bg-white dark:bg-gray-800 rounded-lg"
        >
          <ThemedText variant="subtitle" className="font-semibold">
            {formatMonthYear(year, month)}
          </ThemedText>
          <Feather name="chevron-down" size={16} color="#6B7280" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setMonthOffset((o) => Math.min(0, o + 1))}
          disabled={monthOffset >= 0}
          className={`p-2 rounded-lg ${monthOffset >= 0 ? 'bg-gray-200 dark:bg-gray-700 opacity-50' : 'bg-white dark:bg-gray-800'}`}
        >
          <Feather name="chevron-right" size={20} color="#6B7280" />
        </TouchableOpacity>
      </View>

      {/* Summary */}
      <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-4">
        <ThemedText variant="caption" className="mb-2">{formatMonthYear(year, month)}</ThemedText>
        <View className="flex-row justify-between">
          <View>
            <ThemedText variant="caption">Income</ThemedText>
            <ThemedText variant="subtitle" className="text-green-600 dark:text-green-400">
              {formatCurrency(totalIncome)}
            </ThemedText>
          </View>
          <View>
            <ThemedText variant="caption">Expense</ThemedText>
            <ThemedText variant="subtitle" className="text-red-600 dark:text-red-400">
              {formatCurrency(totalExpense)}
            </ThemedText>
          </View>
          <View>
            <ThemedText variant="caption">Net</ThemedText>
            <ThemedText variant="subtitle" className={totalIncome - totalExpense >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
              {formatCurrency(totalIncome - totalExpense)}
            </ThemedText>
          </View>
        </View>
      </View>

      {/* Type Filter */}
      <View className="flex-row mb-4">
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

      {/* Bucket Filter */}
      <View className="flex-row mb-4">
        {(['all', 'needs', 'wants'] as const).map((b) => (
          <TouchableOpacity
            key={b}
            onPress={() => {
              setBucketFilter(b);
              setSelectedSubCat('all');
            }}
            className={`px-3 py-1 rounded-lg mr-2 ${
              bucketFilter === b ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
            }`}
          >
            <Text
              className={`${bucketFilter === b ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}
            >
              {b === 'all' ? 'Semua' : b === 'needs' ? 'Needs' : 'Wants'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Sub‑category Filter (only when bucket selected) */}
      {bucketFilter !== 'all' && (
        <View className="flex-row flex-wrap mb-4">
          <TouchableOpacity
            onPress={() => setSelectedSubCat('all')}
            className={`px-3 py-1 rounded-lg mr-2 mb-2 ${
              selectedSubCat === 'all' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
            }`}
          >
            <Text
              className={`${selectedSubCat === 'all' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}
            >
              Semua
            </Text>
          </TouchableOpacity>
          {displayedCategories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              onPress={() => setSelectedSubCat(cat.id)}
              className={`px-3 py-1 rounded-lg mr-2 mb-2 ${
                selectedSubCat === cat.id ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <Text
                className={`${selectedSubCat === cat.id ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Transactions List */}
      {filteredTransactions.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="file-text" size={64} color="#9CA3AF" />
          <ThemedText variant="subtitle" className="mt-4 text-gray-500 dark:text-gray-400">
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

      {/* Month picker */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View 
          className="flex-1 bg-black/50 justify-end" 
          style={{ paddingBottom: Math.max(insets.bottom, 32) + keyboardHeight }}>
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => setPickerVisible(false)}
            className="flex-1"
          />
          <View className="bg-white dark:bg-gray-800 rounded-t-2xl p-4" style={{ maxHeight: '70%' }}>
            <ThemedText variant="subtitle" className="mb-3 text-center font-semibold">
              Pilih Bulan
            </ThemedText>
            {/* Year navigation */}
            <View className="flex-row items-center justify-between mb-3">
              <TouchableOpacity
                onPress={() => setPickerYear((y) => y - 1)}
                className="p-2 bg-gray-200 dark:bg-gray-700 rounded-lg"
              >
                <Feather name="chevron-left" size={18} color="#6B7280" />
              </TouchableOpacity>
              <ThemedText variant="subtitle" className="font-bold">
                {pickerYear}
              </ThemedText>
              <TouchableOpacity
                onPress={() => setPickerYear((y) => y + 1)}
                className="p-2 bg-gray-200 dark:bg-gray-700 rounded-lg"
              >
                <Feather name="chevron-right" size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {/* Month grid */}
            <View className="flex-row flex-wrap justify-between">
              {Array.from({ length: 12 }, (_, m) => {
                const now = new Date();
                const offset = (pickerYear - now.getFullYear()) * 12 + (m - now.getMonth());
                const selected = offset === monthOffset;
                const isFuture = offset > 0;
                return (
                  <TouchableOpacity
                    key={m}
                    disabled={isFuture}
                    onPress={() => {
                      setMonthOffset(offset);
                      setPickerVisible(false);
                    }}
                    className={`w-[31%] py-3 rounded-lg mb-2 items-center ${
                      selected ? 'bg-blue-600' : isFuture ? 'bg-gray-100 dark:bg-gray-800 opacity-40' : 'bg-gray-200 dark:bg-gray-700'
                    }`}
                  >
                    <ThemedText
                      variant="caption"
                      className={selected ? 'text-white font-semibold' : ''}
                    >
                      {formatMonthYear(pickerYear, m).split(' ')[0]}
                    </ThemedText>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              onPress={() => {
                setPickerYear(new Date().getFullYear());
                setMonthOffset(0);
                setPickerVisible(false);
              }}
              className="py-3 items-center mt-1"
            >
              <ThemedText className="text-blue-600 font-semibold">Bulan Ini</ThemedText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
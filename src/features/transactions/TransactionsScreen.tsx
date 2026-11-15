import { View, FlatList, TouchableOpacity, Text, Alert, Modal, Keyboard, TextInput } from 'react-native';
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
import {
  FilterBottomSheet,
  type FilterState,
} from './FilterBottomSheet';
import { isBungaTx, isPurifikasiTx } from '@/src/utils/purification';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DesignSystem } from '@/constants/designSystem';

const EMPTY_FILTER: FilterState = { type: 'all', bucket: 'all', subCategory: 'all' };

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [filterState, setFilterState] = useState<FilterState>(EMPTY_FILTER);
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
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
    if (tx.debtId) {
      Alert.alert(
        'Tidak Bisa Dihapus',
        'Transaksi ini terhubung dengan utang/piutang. Batalkan pembayaran dari halaman Debts.',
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
    // Search query filter (category + note)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchesCategory = tx.category?.toLowerCase().includes(query);
      const matchesNote = tx.note?.toLowerCase().includes(query);
      if (!matchesCategory && !matchesNote) return false;
    }

    // Bucket filter (Needs/Wants) takes priority and implies expense
    if (filterState.bucket === 'needs' || filterState.bucket === 'wants') {
      if (tx.type !== 'expense') return false;
      if (tx.bucket !== filterState.bucket) return false;
    } else if (filterState.type !== 'all' && tx.type !== filterState.type) {
      // Type filter
      return false;
    }

    // Sub-category filter
    if (filterState.subCategory !== 'all') {
      if (tx.categoryId !== filterState.subCategory && tx.category !== filterState.subCategory) return false;
    }

    return true;
  });

  // Calculate active filter count (excluding 'all' defaults)
  const activeFilterCount = [
    filterState.type !== 'all',
    filterState.bucket !== 'all',
    filterState.subCategory !== 'all',
  ].filter(Boolean).length;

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
    let amountColor: string = DesignSystem.colors.ui.light.textMuted;

    if (item.type === 'income') {
      amountPrefix = '+';
      amountColor = DesignSystem.colors.data.income;
    } else if (item.type === 'expense') {
      amountPrefix = '-';
      amountColor = DesignSystem.colors.data.expense;
    } else if (item.type === 'transfer') {
      amountPrefix = '';
      amountColor = DesignSystem.colors.data.transfer;
    } else if (isBungaTx(item)) {
      amountPrefix = '+';
      amountColor = DesignSystem.colors.data.neutral;
    } else if (isPurifikasiTx(item)) {
      amountPrefix = '-';
      amountColor = DesignSystem.colors.data.neutral;
    }

    return (
      <View className="flex-row items-center p-base border-b border-stone-200 dark:border-stone-800">
        <View
          className="w-1 h-12 mr-3"
          style={{ backgroundColor: account?.color || DesignSystem.colors.data.neutral }}
        />
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <ThemedText variant="subtitle">{item.category}</ThemedText>
            {badge && (
              <View className={`px-2 py-0.5 rounded-pill ${badge.color}`}>
                <ThemedText variant="micro" className="text-white">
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
          <ThemedText variant="subtitle" style={{ color: amountColor }}>
            {amountPrefix}{formatCurrency(item.amount)}
          </ThemedText>
        </View>
        <TouchableOpacity onPress={() => handleDelete(item.id, item)} className="ml-3 p-2">
          <Feather name="trash-2" size={18} color={DesignSystem.colors.data.critical} />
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
    <Screen className="p-base">
      {/* Month navigation */}
      <View className="flex-row items-center justify-between mb-medium">
        <TouchableOpacity
          onPress={() => setMonthOffset((o) => o - 1)}
          className="p-2 border border-stone-200 dark:border-stone-800"
        >
          <Feather name="chevron-left" size={20} color={DesignSystem.colors.ui.light.text} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            setPickerYear(year);
            setPickerVisible(true);
          }}
          className="flex-row items-center px-4 py-2 border border-stone-200 dark:border-stone-800"
        >
          <ThemedText variant="subtitle" className="font-semibold">
            {formatMonthYear(year, month)}
          </ThemedText>
          <Feather name="chevron-down" size={16} color={DesignSystem.colors.ui.light.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setMonthOffset((o) => Math.min(0, o + 1))}
          disabled={monthOffset >= 0}
          className={`p-2 border ${monthOffset >= 0 ? 'border-stone-100 dark:border-stone-900 opacity-50' : 'border-stone-200 dark:border-stone-800'}`}
        >
          <Feather name="chevron-right" size={20} color={DesignSystem.colors.ui.light.text} />
        </TouchableOpacity>
      </View>

      {/* Summary - inline 3-col */}
      <View className="flex-row border border-stone-200 dark:border-stone-800 mb-medium">
        <View className="flex-1 p-base border-r border-stone-200 dark:border-stone-800">
          <ThemedText variant="micro">Income</ThemedText>
          <ThemedText variant="title" style={{ color: DesignSystem.colors.data.income }}>
            {formatCurrency(totalIncome)}
          </ThemedText>
        </View>
        <View className="flex-1 p-base border-r border-stone-200 dark:border-stone-800">
          <ThemedText variant="micro">Expense</ThemedText>
          <ThemedText variant="title" style={{ color: DesignSystem.colors.data.expense }}>
            {formatCurrency(totalExpense)}
          </ThemedText>
        </View>
        <View className="flex-1 p-base">
          <ThemedText variant="micro">Net</ThemedText>
          <ThemedText variant="title" style={{ color: totalIncome - totalExpense >= 0 ? DesignSystem.colors.data.success : DesignSystem.colors.data.critical }}>
            {formatCurrency(totalIncome - totalExpense)}
          </ThemedText>
        </View>
      </View>

      {/* Search bar + Filter button */}
      <View className="flex-row items-center gap-2 mb-medium">
        <View className="flex-1 flex-row items-center border border-stone-200 dark:border-stone-800 px-3 h-10">
          <Feather name="search" size={16} color={DesignSystem.colors.ui.light.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari transaksi..."
            placeholderTextColor={DesignSystem.colors.ui.light.textMuted}
            className="flex-1 ml-2 text-stone-900 dark:text-stone-50 py-0"
            style={{ height: 40 }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Feather name="x" size={16} color={DesignSystem.colors.ui.light.textMuted} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          onPress={() => setFilterSheetVisible(true)}
          className="flex-row items-center border border-stone-200 dark:border-stone-800 px-3 h-10"
        >
          <Feather name="sliders" size={16} color={DesignSystem.colors.accent.primary} />
          <Text className="font-medium ml-1" style={{ color: DesignSystem.colors.accent.primary }}>Filter</Text>
          {activeFilterCount > 0 && (
            <View className="rounded-full w-5 h-5 items-center justify-center ml-1" style={{ backgroundColor: DesignSystem.colors.accent.primary }}>
              <Text className="text-white text-xs font-bold">{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>


      {/* Transactions List */}
      {filteredTransactions.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="file-text" size={64} color={DesignSystem.colors.ui.light.textMuted} />
          <ThemedText variant="subtitle" className="mt-medium text-stone-500 dark:text-stone-400">
            No transactions yet
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={Object.keys(groupedTransactions).sort().reverse()}
          renderItem={({ item: date }) => (
            <View className="mb-medium">
              <ThemedText variant="caption" className="mb-small px-base">
                {formatDate(date)}
              </ThemedText>
              <View className="border border-stone-200 dark:border-stone-800">
                {groupedTransactions[date].map((tx, index) => (
                  <View key={tx.id}>{renderTransaction({ item: tx })}</View>
                ))}
              </View>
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

      {/* FAB - sharp corners */}
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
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

      <QuickAddModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSuccess={() => {
          setModalVisible(false);
          loadData();
        }}
        accounts={accounts}
      />

      <FilterBottomSheet
        visible={filterSheetVisible}
        filterState={filterState}
        categories={availableCategories}
        onApply={(next) => setFilterState(next)}
        onReset={() => setFilterState(EMPTY_FILTER)}
        onClose={() => setFilterSheetVisible(false)}
      />
    </Screen>
  );
}
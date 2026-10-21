import { View, Modal, ScrollView, TouchableOpacity, Text, Alert, Pressable, Keyboard } from 'react-native';
import { useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import { useCategoryRepository } from '@/src/db/repositories/categoryRepository';
import type { Account, ExpenseCategory } from '@/src/db/schema';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { Button } from '@/src/components/Button';
import { getTodayISO } from '@/src/utils/formatters';
import { BUNGA_BANK_CATEGORY, PURIFIKASI_CATEGORY } from '@/src/utils/purification';
import { Feather } from '@expo/vector-icons';

const INCOME_CATEGORIES = ['Gaji', 'Freelance', 'Bonus', 'Investasi', 'Lainnya'];

type QuickAddModalProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  accounts: Account[];
};

export function QuickAddModal({ visible, onClose, onSuccess, accounts }: QuickAddModalProps) {
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [accountId, setAccountId] = useState('');
  const [note, setNote] = useState('');
  const [isNonHalal, setIsNonHalal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // New: bucket + sub-category
  const [bucket, setBucket] = useState<'needs' | 'wants'>('needs');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);

  const insets = useSafeAreaInsets();
  const txRepo = useTransactionRepository();
  const catRepo = useCategoryRepository();

  // Load categories when bucket changes (expense only)
  useEffect(() => {
    if (type === 'expense' && visible) {
      catRepo.getCategoriesByBucket(bucket).then(setCategories);
    }
  }, [bucket, type, visible, catRepo]);

  // Reset category when bucket changes
  useEffect(() => {
    setCategoryId('');
    setCategory('');
  }, [bucket]);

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

  const handleSave = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter valid amount');
      return;
    }
    if (!isNonHalal && !category) {
      Alert.alert('Error', 'Please select category');
      return;
    }
    if (type === 'expense' && !isNonHalal && !categoryId) {
      Alert.alert('Error', 'Please select sub-category');
      return;
    }
    if (!accountId) {
      Alert.alert('Error', 'Please select account');
      return;
    }

    setLoading(true);
    try {
      // Type tetap income/expense agar lolos CHECK constraint di DB lama
      // (tanpa adjustment). Exclusion metrik via kategori di getTotalByType.
      const finalType = type;
      const finalCategory = isNonHalal
        ? (type === 'income' ? BUNGA_BANK_CATEGORY : PURIFIKASI_CATEGORY)
        : category;
      await txRepo.createTransaction({
        accountId,
        amount: parseFloat(amount),
        type: finalType,
        category: finalCategory,
        date: getTodayISO(),
        note: note.trim(),
        categoryId: type === 'expense' && !isNonHalal && categoryId ? categoryId : undefined,
        bucket: type === 'expense' && !isNonHalal ? bucket : undefined,
      });
      Alert.alert('Success', isNonHalal ? 'Transaksi non-halal dicatat' : 'Transaction added');
      onSuccess();
      setAmount('');
      setCategory('');
      setCategoryId('');
      setNote('');
      setIsNonHalal(false);
      setBucket('needs');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to add transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <Pressable className="flex-1 bg-black/50" onPress={onClose} />
      <View
        className="mt-auto rounded-t-3xl bg-white px-6 pb-8 pt-6 dark:bg-gray-800"
        style={{ paddingBottom: Math.max(insets.bottom, 32) + keyboardHeight }}
      >
        <View className="flex-row justify-between items-center mb-4">
          <ThemedText variant="title">Add Transaction</ThemedText>
          <TouchableOpacity onPress={onClose}>
            <Feather name="x" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* Type Toggle */}
          <View className="flex-row mb-4">
            <TouchableOpacity
              onPress={() => setType('income')}
              className={`flex-1 py-3 rounded-lg mr-2 ${
                type === 'income' ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <Text className={`text-center font-semibold ${type === 'income' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                {isNonHalal ? 'Masuk (Bunga)' : 'Income'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setType('expense')}
              className={`flex-1 py-3 rounded-lg ${
                type === 'expense' ? 'bg-red-600' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <Text className={`text-center font-semibold ${type === 'expense' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                {isNonHalal ? 'Keluar (Buang)' : 'Expense'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Non-halal toggle: bunga bank / dana riba — saldo update, metrik tidak */}
          <TouchableOpacity
            onPress={() => setIsNonHalal(!isNonHalal)}
            className="flex-row items-center mb-4"
          >
            <View
              className={`w-6 h-6 rounded border-2 mr-3 items-center justify-center ${
                isNonHalal ? 'bg-gray-600 border-gray-600' : 'border-gray-400 dark:border-gray-600'
              }`}
            >
              {isNonHalal && (
                <Text className="text-white text-xs">✓</Text>
              )}
            </View>
            <View className="flex-1">
              <ThemedText variant="body">Bunga / dana non-halal</ThemedText>
              <ThemedText variant="caption" className="text-gray-500">
                Tidak dihitung income/expense. Saldo akun tetap update.
              </ThemedText>
            </View>
          </TouchableOpacity>

          <Input label="Amount" value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="0" />

          {/* Categories */}
          <ThemedText variant="body" className="mb-2 font-medium">
            {isNonHalal
              ? `Category: ${type === 'income' ? BUNGA_BANK_CATEGORY : PURIFIKASI_CATEGORY} (otomatis)`
              : type === 'expense'
              ? 'Kategori Utama (Bucket)'
              : 'Category'}
          </ThemedText>

          {/* Bucket selection for Expense */}
          {!isNonHalal && type === 'expense' && (
            <View className="mb-4">
              <View className="flex-row mb-3">
                <TouchableOpacity
                  onPress={() => setBucket('needs')}
                  className={`flex-1 py-2.5 rounded-lg mr-2 ${
                    bucket === 'needs' ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                >
                  <Text
                    className={`text-center font-bold ${
                      bucket === 'needs' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    Needs
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setBucket('wants')}
                  className={`flex-1 py-2.5 rounded-lg ${
                    bucket === 'wants' ? 'bg-amber-600' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                >
                  <Text
                    className={`text-center font-bold ${
                      bucket === 'wants' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    Wants
                  </Text>
                </TouchableOpacity>
              </View>

              <ThemedText variant="body" className="mb-2 font-medium">
                Sub-Kategori
              </ThemedText>
              <View className="flex-row flex-wrap">
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => {
                      setCategoryId(cat.id);
                      setCategory(cat.name);
                    }}
                    className={`px-4 py-2 rounded-lg mr-2 mb-2 ${
                      categoryId === cat.id ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
                    }`}
                  >
                    <Text
                      className={`${
                        categoryId === cat.id ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Income Categories */}
          {!isNonHalal && type === 'income' && (
            <View className="flex-row flex-wrap mb-4">
              {INCOME_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-lg mr-2 mb-2 ${
                    category === cat ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                >
                  <Text className={`${category === cat ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Account Selection */}
          <ThemedText variant="body" className="mb-2 font-medium">
            Account
          </ThemedText>
          <View className="flex-row flex-wrap mb-4">
            {accounts.map((acc) => (
              <TouchableOpacity
                key={acc.id}
                onPress={() => setAccountId(acc.id)}
                className={`px-4 py-2 rounded-lg mr-2 mb-2 flex-row items-center ${
                  accountId === acc.id ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
                }`}
              >
                <View className="w-4 h-4 rounded-full mr-2" style={{ backgroundColor: acc.color }} />
                <Text className={`${accountId === acc.id ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                  {acc.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input
            label="Note (Optional)"
            value={note}
            onChangeText={setNote}
            placeholder="Add note..."
            multiline
            numberOfLines={3}
          />

          <Button title="Save Transaction" onPress={handleSave} disabled={loading} />
        </ScrollView>
      </View>
    </Modal>
  );
}
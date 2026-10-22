import { View, TouchableOpacity, Text, Modal, ScrollView } from 'react-native';
import { useState, useEffect } from 'react';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/src/components/ThemedText';
import { Button } from '@/src/components/Button';
import type { ExpenseCategory } from '@/src/db/schema';

export type FilterType = 'all' | 'income' | 'expense';
export type BucketFilterType = 'all' | 'needs' | 'wants';

export interface FilterState {
  type: FilterType;
  bucket: BucketFilterType;
  subCategory: string; // 'all' or category id / name
}

interface FilterBottomSheetProps {
  visible: boolean;
  filterState: FilterState;
  categories: ExpenseCategory[];
  onApply: (nextState: FilterState) => void;
  onReset: () => void;
  onClose: () => void;
}

export function FilterBottomSheet({
  visible,
  filterState,
  categories,
  onApply,
  onReset,
  onClose,
}: FilterBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<FilterState>(filterState);

  // Sync draft when sheet opens with new external filterState
  useEffect(() => {
    if (visible) {
      setDraft(filterState);
    }
  }, [visible, filterState]);

  const handleTypeChange = (type: FilterType) => {
    if (type === 'income') {
      setDraft({ type: 'income', bucket: 'all', subCategory: 'all' });
    } else {
      setDraft((prev) => ({ ...prev, type }));
    }
  };

  const handleBucketChange = (bucket: BucketFilterType) => {
    if (bucket === 'needs' || bucket === 'wants') {
      // Bucket implies expense
      setDraft((prev) => ({
        ...prev,
        type: 'expense',
        bucket,
        subCategory: 'all',
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        bucket: 'all',
        subCategory: 'all',
      }));
    }
  };

  const handleSubCatChange = (subCategory: string) => {
    setDraft((prev) => ({ ...prev, subCategory }));
  };

  const displayedCategories = categories.filter((c) => {
    if (draft.bucket === 'all') return true;
    return c.bucket === draft.bucket;
  });

  const isFiltered =
    draft.type !== 'all' || draft.bucket !== 'all' || draft.subCategory !== 'all';

  const handleReset = () => {
    const emptyState: FilterState = { type: 'all', bucket: 'all', subCategory: 'all' };
    setDraft(emptyState);
    onReset();
  };

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        className="flex-1 bg-black/50 justify-end"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={onClose}
          className="flex-1"
        />

        <View
          className="bg-white dark:bg-gray-900 rounded-t-3xl p-5"
          style={{ maxHeight: '80%' }}
        >
          {/* Drag handle */}
          <View className="items-center mb-3">
            <View className="w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full" />
          </View>

          {/* Header */}
          <View className="flex-row items-center justify-between mb-4">
            <ThemedText variant="title">Filter Transaksi</ThemedText>
            <TouchableOpacity onPress={onClose} className="p-1">
              <Feather name="x" size={22} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Section 1: Tipe Transaksi */}
            <View className="mb-4">
              <ThemedText variant="caption" className="font-semibold text-gray-500 mb-2">
                TIPE TRANSAKSI
              </ThemedText>
              <View className="flex-row gap-2">
                {(
                  [
                    { key: 'all', label: 'Semua' },
                    { key: 'income', label: 'Income' },
                    { key: 'expense', label: 'Expense' },
                  ] as const
                ).map(({ key, label }) => {
                  const active = draft.type === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => handleTypeChange(key)}
                      className={`flex-1 py-2.5 rounded-lg items-center ${
                        active
                          ? 'bg-blue-600'
                          : 'bg-gray-200 dark:bg-gray-800'
                      }`}
                    >
                      <Text
                        className={`font-semibold ${
                          active
                            ? 'text-white'
                            : 'text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Section 2: Kategori Pengeluaran (hidden for income) */}
            {draft.type !== 'income' && (
              <View className="mb-4">
                <ThemedText variant="caption" className="font-semibold text-gray-500 mb-2">
                  KATEGORI PENGELUARAN (BUCKET)
                </ThemedText>
                <View className="flex-row gap-2">
                  {(
                    [
                      { key: 'all', label: 'Semua' },
                      { key: 'needs', label: 'Needs' },
                      { key: 'wants', label: 'Wants' },
                    ] as const
                  ).map(({ key, label }) => {
                    const active = draft.bucket === key;
                    const activeBg =
                      key === 'needs'
                        ? 'bg-blue-600'
                        : key === 'wants'
                        ? 'bg-amber-600'
                        : 'bg-blue-600';
                    return (
                      <TouchableOpacity
                        key={key}
                        onPress={() => handleBucketChange(key)}
                        className={`flex-1 py-2.5 rounded-lg items-center ${
                          active
                            ? activeBg
                            : 'bg-gray-200 dark:bg-gray-800'
                        }`}
                      >
                        <Text
                          className={`font-semibold ${
                            active
                              ? 'text-white'
                              : 'text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Section 3: Sub-Kategori (shown when bucket is needs or wants) */}
            {draft.type !== 'income' &&
              (draft.bucket === 'needs' || draft.bucket === 'wants') && (
                <View className="mb-4">
                  <ThemedText variant="caption" className="font-semibold text-gray-500 mb-2">
                    SUB-KATEGORI ({draft.bucket.toUpperCase()})
                  </ThemedText>
                  {displayedCategories.length === 0 ? (
                    <ThemedText variant="caption" className="text-gray-400 italic">
                      Tidak ada sub-kategori
                    </ThemedText>
                  ) : (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      className="py-1"
                    >
                      <TouchableOpacity
                        onPress={() => handleSubCatChange('all')}
                        className={`px-3 py-1.5 rounded-lg mr-2 ${
                          draft.subCategory === 'all'
                            ? 'bg-blue-600'
                            : 'bg-gray-200 dark:bg-gray-800'
                        }`}
                      >
                        <Text
                          className={`${
                            draft.subCategory === 'all'
                              ? 'text-white font-semibold'
                              : 'text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          Semua
                        </Text>
                      </TouchableOpacity>
                      {displayedCategories.map((cat) => {
                        const active = draft.subCategory === cat.id;
                        return (
                          <TouchableOpacity
                            key={cat.id}
                            onPress={() => handleSubCatChange(cat.id)}
                            className={`px-3 py-1.5 rounded-lg mr-2 ${
                              active
                                ? 'bg-blue-600'
                                : 'bg-gray-200 dark:bg-gray-800'
                            }`}
                          >
                            <Text
                              className={`${
                                active
                                  ? 'text-white font-semibold'
                                  : 'text-gray-700 dark:text-gray-300'
                              }`}
                            >
                              {cat.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  )}
                </View>
              )}
          </ScrollView>

          {/* Footer Actions */}
          <View className="flex-row gap-3 pt-3 border-t border-gray-100 dark:border-gray-800 mt-2">
            <Button
              title="Reset"
              variant="secondary"
              disabled={!isFiltered}
              onPress={handleReset}
              style={{ flex: 1 }}
            />
            <Button
              title="Terapkan"
              onPress={handleApply}
              style={{ flex: 2 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

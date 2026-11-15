import { View, FlatList, TouchableOpacity, Text, Alert, Modal } from 'react-native';
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Button } from '@/src/components/Button';
import { Input } from '@/src/components/Input';
import { useCategoryRepository } from '@/src/db/repositories/categoryRepository';
import type { ExpenseCategory } from '@/src/db/schema';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DesignSystem } from '@/constants/designSystem';

export default function ManageCategoriesScreen() {
  const [activeBucket, setActiveBucket] = useState<'needs' | 'wants'>('needs');
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(null);
  const [name, setName] = useState('');
  const [bucket, setBucket] = useState<'needs' | 'wants'>('needs');
  const [submitting, setSubmitting] = useState(false);

  const insets = useSafeAreaInsets();
  const catRepo = useCategoryRepository();

  const loadCategories = useCallback(async () => {
    try {
      const data = await catRepo.getAllCategories();
      setCategories(data);
    } catch (error) {
      console.error('Failed to load categories:', error);
      Alert.alert('Error', 'Gagal memuat kategori');
    } finally {
      // Done loading
    }
  }, [catRepo]);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [loadCategories])
  );

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setName('');
    setBucket(activeBucket);
    setModalVisible(true);
  };

  const handleOpenEdit = (cat: ExpenseCategory) => {
    setEditingCategory(cat);
    setName(cat.name);
    setBucket(cat.bucket);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Nama kategori tidak boleh kosong');
      return;
    }

    setSubmitting(true);
    try {
      if (editingCategory) {
        await catRepo.updateCategory(editingCategory.id, {
          name: name.trim(),
          bucket,
        });
        Alert.alert('Sukses', 'Kategori diperbarui');
      } else {
        await catRepo.createCategory({
          name: name.trim(),
          bucket,
          sortOrder: categories.filter((c) => c.bucket === bucket).length + 1,
        });
        Alert.alert('Sukses', 'Kategori ditambahkan');
      }
      setModalVisible(false);
      loadCategories();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Gagal menyimpan kategori');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (cat: ExpenseCategory) => {
    Alert.alert(
      'Hapus Kategori',
      `Apakah Anda yakin ingin menghapus kategori "${cat.name}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await catRepo.deleteCategory(cat.id);
              loadCategories();
            } catch (error) {
              Alert.alert('Gagal', error instanceof Error ? error.message : 'Gagal menghapus kategori');
            }
          },
        },
      ]
    );
  };

  const filteredCategories = categories.filter((c) => c.bucket === activeBucket);

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { padding: 16 } }} edges={['bottom']} keyboardAvoiding>
      {/* Header Tabs */}
      <View className="flex-row mb-4">
        <TouchableOpacity
          onPress={() => setActiveBucket('needs')}
          className={`flex-1 py-3 rounded-lg mr-2 ${
            activeBucket === 'needs' ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-800'
          }`}
        >
          <Text
            className={`text-center font-bold ${
              activeBucket === 'needs' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
            }`}
          >
            Needs (Kebutuhan)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setActiveBucket('wants')}
          className={`flex-1 py-3 rounded-lg ${
            activeBucket === 'wants' ? 'bg-amber-600' : 'bg-gray-200 dark:bg-gray-800'
          }`}
        >
          <Text
            className={`text-center font-bold ${
              activeBucket === 'wants' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
            }`}
          >
            Wants (Keinginan)
          </Text>
        </TouchableOpacity>
      </View>

      {/* Info Notice */}
      <View className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg mb-4">
        <ThemedText variant="caption" className="text-gray-600 dark:text-gray-400">
          {activeBucket === 'needs'
            ? 'Kategori kebutuhan primer & mendesak untuk kelangsungan hidup.'
            : 'Kategori pengeluaran gaya hidup, hiburan, atau kenyamanan tambahan.'}
        </ThemedText>
      </View>

      {/* Category List */}
      {filteredCategories.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Feather name="folder" size={48} color="#9CA3AF" />
          <ThemedText variant="subtitle" className="mt-2 text-gray-500">
            Belum ada sub-kategori
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={filteredCategories}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-2 flex-row items-center justify-between">
              <View className="flex-1 mr-2">
                <ThemedText variant="subtitle">{item.name}</ThemedText>
              </View>
              <View className="flex-row items-center">
                <TouchableOpacity
                  onPress={() => handleOpenEdit(item)}
                  className="p-2 mr-1"
                >
                  <Feather name="edit-2" size={18} color="#3B82F6" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleDelete(item)}
                  className="p-2"
                >
                  <Feather name="trash-2" size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>
          )}
          contentContainerStyle={{ paddingBottom: 80 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* FAB Add */}
      <TouchableOpacity
        onPress={handleOpenAdd}
        className="absolute bottom-6 right-6 bg-blue-600 w-14 h-14 rounded-full items-center justify-center shadow-lg"
        style={{ elevation: 6 }}
      >
        <Feather name="plus" size={24} color="white" />
      </TouchableOpacity>

      {/* Add / Edit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View
            className="bg-white dark:bg-gray-900 rounded-t-3xl p-6"
            style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          >
            <View className="flex-row justify-between items-center mb-4">
              <ThemedText variant="title">
                {editingCategory ? 'Edit Kategori' : 'Tambah Sub-Kategori'}
              </ThemedText>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Feather name="x" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* Bucket Choice */}
            <View className="flex-row mb-4">
              <TouchableOpacity
                onPress={() => setBucket('needs')}
                className={`flex-1 py-2 rounded-lg mr-2 ${
                  bucket === 'needs' ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-800'
                }`}
              >
                <Text
                  className={`text-center font-semibold ${
                    bucket === 'needs' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  Needs
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setBucket('wants')}
                className={`flex-1 py-2 rounded-lg ${
                  bucket === 'wants' ? 'bg-amber-600' : 'bg-gray-200 dark:bg-gray-800'
                }`}
              >
                <Text
                  className={`text-center font-semibold ${
                    bucket === 'wants' ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  Wants
                </Text>
              </TouchableOpacity>
            </View>

            <Input
              label="Nama Sub-Kategori"
              value={name}
              onChangeText={setName}
              placeholder="Contoh: Makan Siang, Skincare, Bensin"
            />

            <View className="flex-row gap-3 mt-4">
              <Button
                title="Batal"
                variant="secondary"
                onPress={() => setModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title={submitting ? 'Menyimpan...' : 'Simpan'}
                onPress={handleSave}
                disabled={submitting}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

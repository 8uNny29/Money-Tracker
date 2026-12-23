import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { errorMessage } from '@/src/data/services/errors';
import type { Category } from '@/src/db/types';
import { isAutoCategory } from '@/src/db/schema';
import {
  AppText,
  Button,
  DataState,
  Fab,
  Input,
  ListGroup,
  Screen,
  SegmentedControl,
  Sheet,
  confirmAction,
  notify,
  useThemeColors,
} from '@/src/ui';

export default function CategoriesScreen() {
  const services = useServices();
  const colors = useThemeColors();
  const [bucket, setBucket] = useState<'needs' | 'wants'>('needs');
  const [editing, setEditing] = useState<Category | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, loading, error, reload } = useAsyncData<Category[]>(
    () => services.categories.list('expense'),
    [],
    [services]
  );

  useReloadOnFocus(reload);

  const visible = data.filter(
    (category) =>
      category.bucket === bucket && !category.systemKey && !isAutoCategory(category.id)
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSheetVisible(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setName(category.name);
    if (category.bucket) setBucket(category.bucket);
    setSheetVisible(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      notify('Nama belum diisi', 'Isi nama sub-kategori.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await services.categories.update(editing.id, {
          name,
          kind: 'expense',
          bucket,
          sortOrder: editing.sortOrder,
        });
      } else {
        await services.categories.insert({
          name,
          kind: 'expense',
          bucket,
          sortOrder: visible.length + 1,
        });
      }
      setSheetVisible(false);
      reload();
    } catch (cause) {
      notify('Gagal menyimpan', errorMessage(cause, 'Kategori tidak tersimpan.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category: Category) => {
    if (await services.categories.isUsed(category.id)) {
      notify('Tidak bisa dihapus', 'Kategori ini dipakai transaksi lama.');
      return;
    }

    const confirmed = await confirmAction({
      title: 'Hapus kategori',
      message: `Hapus "${category.name}" dari daftar?`,
      confirmLabel: 'Hapus',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await services.categories.remove(category.id);
      reload();
    } catch (cause) {
      notify('Gagal menghapus', errorMessage(cause, 'Kategori tidak terhapus.'));
    }
  };

  return (
    <Screen
      edges={['bottom']}
      scroll
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 104 } }}
      fab={<Fab onPress={openCreate} label="Tambah sub-kategori" />}
    >
      <SegmentedControl
        options={[
          { value: 'needs', label: 'Kebutuhan' },
          { value: 'wants', label: 'Keinginan' },
        ]}
        value={bucket}
        onChange={setBucket}
        className="mb-4"
      />

      <DataState
        loading={loading}
        error={error}
        empty={visible.length === 0}
        onRetry={reload}
        emptyTitle="Belum ada sub-kategori"
        emptyHint="Tambahkan sub-kategori agar pencatatan lebih rapi."
        emptyActionLabel="Tambah sub-kategori"
        onEmptyAction={openCreate}
      >
        <ListGroup>
          {visible.map((category, index) => (
            <View
              key={category.id}
              className={`flex-row items-center pl-4 ${
                index > 0 ? 'border-t border-hairline-light dark:border-hairline-dark' : ''
              }`}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ubah ${category.name}`}
                onPress={() => openEdit(category)}
                className="flex-1 flex-row items-center min-h-[56px] pr-2 active:opacity-70"
              >
                <AppText variant="body" className="flex-1 font-medium">
                  {category.name}
                </AppText>
                <Feather name="edit-2" size={16} color={colors.muted} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Hapus ${category.name}`}
                onPress={() => handleDelete(category)}
                className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
              >
                <Feather name="trash-2" size={16} color={colors.danger} />
              </Pressable>
            </View>
          ))}
        </ListGroup>
      </DataState>

      <Sheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        title={editing ? 'Ubah sub-kategori' : 'Sub-kategori baru'}
      >
        <SegmentedControl
          options={[
            { value: 'needs', label: 'Kebutuhan' },
            { value: 'wants', label: 'Keinginan' },
          ]}
          value={bucket}
          onChange={setBucket}
          className="mb-4"
        />
        <Input
          label="Nama"
          value={name}
          onChangeText={setName}
          placeholder="Contoh: Makan siang"
          autoFocus
        />
        <Button title="Simpan" onPress={handleSave} loading={saving} />
      </Sheet>
    </Screen>
  );
}

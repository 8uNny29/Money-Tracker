import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import type { Category } from '@/src/db/types';
import { AppText, Button, CategoryPicker, SegmentedControl, Sheet } from '@/src/ui';

export type TransactionFilter = {
  kind: 'all' | 'income' | 'expense' | 'transfer';
  bucket: 'all' | 'needs' | 'wants';
  categoryId: string | null;
};

export const EMPTY_FILTER: TransactionFilter = {
  kind: 'all',
  bucket: 'all',
  categoryId: null,
};

export function isFilterActive(filter: TransactionFilter): boolean {
  return filter.kind !== 'all' || filter.bucket !== 'all' || filter.categoryId !== null;
}

type FilterSheetProps = {
  visible: boolean;
  filter: TransactionFilter;
  categories: Category[];
  onApply: (filter: TransactionFilter) => void;
  onClose: () => void;
};

export function FilterSheet({ visible, filter, categories, onApply, onClose }: FilterSheetProps) {
  const [draft, setDraft] = useState<TransactionFilter>(filter);

  useEffect(() => {
    if (visible) setDraft(filter);
  }, [visible, filter]);

  const visibleCategories = useMemo(
    () =>
      categories.filter(
        (category) =>
          category.kind === 'expense' &&
          !category.systemKey &&
          (draft.bucket === 'all' || category.bucket === draft.bucket)
      ),
    [categories, draft.bucket]
  );

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Filter transaksi"
      footer={
        <View className="flex-row gap-3">
          <Button
            title="Reset"
            variant="secondary"
            onPress={() => setDraft(EMPTY_FILTER)}
            className="flex-1"
          />
          <Button
            title="Terapkan"
            onPress={() => {
              onApply(draft);
              onClose();
            }}
            className="flex-[2]"
          />
        </View>
      }
    >
      <AppText variant="caption" className="mb-2 font-medium">
        Jenis
      </AppText>
      <SegmentedControl
        options={[
          { value: 'all', label: 'Semua' },
          { value: 'income', label: 'Masuk' },
          { value: 'expense', label: 'Keluar' },
          { value: 'transfer', label: 'Transfer' },
        ]}
        value={draft.kind}
        onChange={(kind) => setDraft({ ...draft, kind })}
        className="mb-4"
      />

      <AppText variant="caption" className="mb-2 font-medium">
        Kelompok pengeluaran
      </AppText>
      <SegmentedControl
        options={[
          { value: 'all', label: 'Semua' },
          { value: 'needs', label: 'Kebutuhan' },
          { value: 'wants', label: 'Keinginan' },
        ]}
        value={draft.bucket}
        onChange={(bucket) => setDraft({ ...draft, bucket, categoryId: null })}
        className="mb-4"
      />

      {draft.bucket !== 'all' && (
        <CategoryPicker
          categories={visibleCategories}
          value={draft.categoryId}
          onChange={(categoryId) =>
            setDraft({
              ...draft,
              categoryId: draft.categoryId === categoryId ? null : categoryId,
            })
          }
          label="Sub-kategori"
        />
      )}
    </Sheet>
  );
}

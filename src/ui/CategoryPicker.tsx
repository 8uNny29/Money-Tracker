import { View } from 'react-native';
import { AppText } from './AppText';
import { FilterChip } from './Badge';
import type { Category } from '../db/types';

type CategoryPickerProps = {
  categories: Category[];
  value: string | null;
  onChange: (categoryId: string) => void;
  label?: string;
  emptyLabel?: string;
};

export function CategoryPicker({
  categories,
  value,
  onChange,
  label = 'Kategori',
  emptyLabel = 'Belum ada kategori.',
}: CategoryPickerProps) {
  return (
    <View className="mb-4">
      <AppText variant="caption" className="mb-2 font-medium">
        {label}
      </AppText>
      {categories.length === 0 ? (
        <AppText variant="caption" tone="muted">
          {emptyLabel}
        </AppText>
      ) : (
        <View className="flex-row flex-wrap gap-2">
          {categories.map((category) => (
            <FilterChip
              key={category.id}
              label={category.name}
              active={category.id === value}
              onPress={() => onChange(category.id)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

import { Pressable, View } from 'react-native';
import { AppText } from './AppText';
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
          {categories.map((category) => {
            const active = category.id === value;
            return (
              <Pressable
                key={category.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={category.name}
                onPress={() => onChange(category.id)}
                className={`min-h-[44px] px-4 py-2 rounded-chip border ${
                  active
                    ? 'border-accent-light dark:border-accent-dark bg-accent-light dark:bg-accent-dark'
                    : 'border-hairline-light dark:border-hairline-dark bg-surface-light dark:bg-surface-dark'
                }`}
              >
                <AppText
                  variant="caption"
                  tone={active ? 'inverse' : 'default'}
                  className={active ? 'font-semibold' : ''}
                >
                  {category.name}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

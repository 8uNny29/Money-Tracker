import { Pressable, View } from 'react-native';
import { AppText } from './AppText';

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: SegmentedControlProps<T>) {
  return (
    <View
      className={`flex-row p-1 rounded-chip bg-surfaceAlt-light dark:bg-surfaceAlt-dark border border-hairline-light dark:border-hairline-dark ${className}`}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            className={`flex-1 min-h-[40px] items-center justify-center rounded-chip ${
              active ? 'bg-accent-light dark:bg-accent-dark' : ''
            }`}
          >
            <AppText
              variant="caption"
              tone={active ? 'inverse' : 'muted'}
              className={active ? 'font-semibold' : ''}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

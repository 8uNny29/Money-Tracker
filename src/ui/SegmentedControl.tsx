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
      className={`flex-row p-1 rounded-control bg-canvas-light dark:bg-canvas-dark border border-hairline-light dark:border-hairline-dark ${className}`}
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
            className={`flex-1 min-h-[44px] items-center justify-center rounded-[6px] ${
              active ? 'bg-surface-light dark:bg-surface-dark border border-hairline-light dark:border-hairline-dark' : ''
            }`}
          >
            <AppText
              variant="caption"
              tone={active ? 'default' : 'muted'}
              className={active ? 'font-semibold' : ''}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

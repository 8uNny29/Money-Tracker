import { View } from 'react-native';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type BadgeTone = 'neutral' | 'accent' | 'success' | 'danger' | 'warning';

const toneClass: Record<BadgeTone, string> = {
  neutral: 'bg-surfaceAlt-light dark:bg-surfaceAlt-dark',
  accent: 'bg-accent-soft-light dark:bg-accent-soft-dark',
  success: 'bg-success-soft-light dark:bg-success-soft-dark',
  danger: 'bg-danger-soft-light dark:bg-danger-soft-dark',
  warning: 'bg-warning-soft-light dark:bg-warning-soft-dark',
};

const textTone: Record<BadgeTone, 'muted' | 'accent' | 'success' | 'danger' | 'warning'> = {
  neutral: 'muted',
  accent: 'accent',
  success: 'success',
  danger: 'danger',
  warning: 'warning',
};

export function Badge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: BadgeTone;
}) {
  return (
    <View className={`px-2 py-0.5 rounded-chip ${toneClass[tone]}`}>
      <AppText variant="label" tone={textTone[tone]}>
        {label}
      </AppText>
    </View>
  );
}

type FilterChipProps = {
  label: string;
  active?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
};

/** Tappable filter/selection chip with press feedback. */
export function FilterChip({ label, active = false, onPress, accessibilityLabel }: FilterChipProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active }}
      haptic="selection"
      scaleTo={0.96}
      onPress={onPress}
      className={`min-h-[44px] px-4 py-2 rounded-chip border items-center justify-center ${
        active
          ? 'border-accent-light dark:border-accent-dark bg-accent-light dark:bg-accent-dark'
          : 'border-hairline-light dark:border-hairline-dark bg-surface-light dark:bg-surface-dark'
      }`}
    >
      <AppText variant="caption" tone={active ? 'inverse' : 'default'} className={active ? 'font-semibold' : ''}>
        {label}
      </AppText>
    </PressableScale>
  );
}

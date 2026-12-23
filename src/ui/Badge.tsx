import { View } from 'react-native';
import { AppText } from './AppText';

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
    <View className={`px-2.5 py-1 rounded-chip ${toneClass[tone]}`}>
      <AppText variant="label" tone={textTone[tone]}>
        {label}
      </AppText>
    </View>
  );
}

import { View } from 'react-native';
import { AppText } from './AppText';

type BadgeTone = 'neutral' | 'accent' | 'danger' | 'warning';

const toneClass: Record<BadgeTone, string> = {
  neutral: 'bg-canvas-light dark:bg-canvas-dark',
  accent: 'bg-accent-soft-light dark:bg-accent-soft-dark',
  danger: 'bg-danger-soft-light dark:bg-danger-soft-dark',
  warning: 'bg-warning-soft-light dark:bg-warning-soft-dark',
};

const textTone: Record<BadgeTone, 'muted' | 'accent' | 'danger' | 'warning'> = {
  neutral: 'muted',
  accent: 'accent',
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
    <View className={`px-2 py-1 rounded-[6px] ${toneClass[tone]}`}>
      <AppText variant="label" tone={textTone[tone]}>
        {label}
      </AppText>
    </View>
  );
}

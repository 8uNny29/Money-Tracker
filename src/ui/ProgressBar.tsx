import { View } from 'react-native';

type ProgressBarProps = {
  progress: number;
  tone?: 'accent' | 'success' | 'danger' | 'warning';
  className?: string;
};

export function ProgressBar({ progress, tone = 'accent', className = '' }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(progress, 100));
  const fillClass =
    tone === 'danger'
      ? 'bg-danger-light dark:bg-danger-dark'
      : tone === 'warning'
        ? 'bg-warning-light dark:bg-warning-dark'
        : tone === 'success'
          ? 'bg-success-light dark:bg-success-dark'
          : 'bg-accent-light dark:bg-accent-dark';

  return (
    <View
      className={`h-2.5 rounded-full overflow-hidden bg-surfaceAlt-light dark:bg-surfaceAlt-dark ${className}`}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
    >
      <View className={`h-full rounded-full ${fillClass}`} style={{ width: `${clamped}%` }} />
    </View>
  );
}

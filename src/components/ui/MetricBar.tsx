import { View } from 'react-native';
import { ThemedText } from '../ThemedText';

type MetricBarProps = {
  label: string;
  value: number;
  unit?: string;
  maxValue?: number;
  status: 'good' | 'warning' | 'poor';
  className?: string;
};

/**
 * MetricBar with anti-slop inline design
 * Pattern: ▓▓▓▓▓▓░░░░ 65% Label (status)
 * Compact, scannable, less vertical space than traditional bar
 */
export function MetricBar({
  label,
  value,
  unit = '%',
  maxValue = 100,
  status,
  className = '',
}: MetricBarProps) {
  const percentage = Math.min((value / maxValue) * 100, 100);

  const statusColors = {
    good: 'bg-success',
    warning: 'bg-warning',
    poor: 'bg-critical',
  };

  const statusTextColors = {
    good: 'text-success',
    warning: 'text-warning',
    poor: 'text-critical',
  };

  return (
    <View className={`flex-row items-center ${className}`}>
      {/* Inline bar (left) */}
      <View className="w-24 h-2 bg-stone-200 dark:bg-stone-800 rounded-pill overflow-hidden mr-3">
        <View
          className={`h-full ${statusColors[status]}`}
          style={{ width: `${percentage}%` }}
        />
      </View>

      {/* Value + Label (right) */}
      <View className="flex-1 flex-row items-baseline">
        <ThemedText variant="body" className={`font-semibold ${statusTextColors[status]}`}>
          {value.toFixed(1)}{unit}
        </ThemedText>
        <ThemedText variant="caption" className="ml-2">
          {label}
        </ThemedText>
      </View>
    </View>
  );
}

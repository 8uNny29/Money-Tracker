import { View, type ViewProps } from 'react-native';
import { ThemedText } from '../ThemedText';

type StatCardProps = ViewProps & {
  label: string;
  value: string;
  accentColor?: string;
  className?: string;
};

/**
 * StatCard with anti-slop design
 * Layout: 3px border-top accent, large number, tiny label bottom
 * Sharp corners, no shadow, minimal chrome
 *
 * ┌─────────────────┐  ← 3px border-t (semantic color)
 * │                 │
 * │ Rp 1.234.567    │  ← 32px bold (display)
 * │ Net Worth       │  ← 11px uppercase (micro)
 * │                 │
 * └─────────────────┘
 */
export function StatCard({
  label,
  value,
  accentColor = '#1E40AF', // default: primary blue
  className = '',
  style,
  ...props
}: StatCardProps) {
  return (
    <View
      className={`border border-stone-200 dark:border-stone-800 p-base ${className}`}
      style={[
        {
          borderTopWidth: 3,
          borderTopColor: accentColor,
        },
        style,
      ]}
      {...props}
    >
      <ThemedText variant="display" className="mb-1">
        {value}
      </ThemedText>
      <ThemedText variant="micro">
        {label}
      </ThemedText>
    </View>
  );
}

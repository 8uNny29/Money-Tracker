import { View, type ViewProps } from 'react-native';
import { ThemedText } from '../ThemedText';
import { Card } from './Card';

type StatCardProps = ViewProps & {
  label: string;
  value: string;
  icon?: React.ReactNode;
  valueColor?: string;
  subtitle?: string;
  className?: string;
};

export function StatCard({
  label,
  value,
  icon,
  valueColor,
  subtitle,
  className = '',
  ...props
}: StatCardProps) {
  return (
    <Card className={className} {...props}>
      <View className="flex-row items-center justify-between mb-2">
        <ThemedText variant="caption" className="uppercase tracking-wide">
          {label}
        </ThemedText>
        {icon}
      </View>
      <ThemedText
        variant="title"
        className={valueColor ? '' : 'text-gray-900 dark:text-white'}
        style={valueColor ? { color: valueColor } : undefined}
      >
        {value}
      </ThemedText>
      {subtitle && (
        <ThemedText variant="caption" className="mt-1">
          {subtitle}
        </ThemedText>
      )}
    </Card>
  );
}

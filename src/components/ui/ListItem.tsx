import { TouchableOpacity, View, type TouchableOpacityProps } from 'react-native';
import { ThemedText } from '../ThemedText';

type ListItemProps = TouchableOpacityProps & {
  title: string;
  subtitle?: string;
  value?: string;
  valueColor?: 'success' | 'danger' | 'neutral';
  icon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  className?: string;
};

export function ListItem({
  title,
  subtitle,
  value,
  valueColor = 'neutral',
  icon,
  rightIcon,
  className = '',
  ...props
}: ListItemProps) {
  const valueColorClass = {
    success: 'text-success-light',
    danger: 'text-danger-light',
    neutral: 'text-gray-900 dark:text-white',
  }[valueColor];

  return (
    <TouchableOpacity
      className={`flex-row items-center py-3 px-4 border-b border-gray-200 dark:border-gray-700 active:bg-gray-50 dark:active:bg-gray-800 ${className}`}
      {...props}
    >
      {icon && <View className="mr-3">{icon}</View>}

      <View className="flex-1">
        <ThemedText variant="body" className="font-medium">
          {title}
        </ThemedText>
        {subtitle && (
          <ThemedText variant="caption" className="mt-0.5">
            {subtitle}
          </ThemedText>
        )}
      </View>

      {value && (
        <ThemedText variant="body" className={`font-semibold ml-2 ${valueColorClass}`}>
          {value}
        </ThemedText>
      )}

      {rightIcon && <View className="ml-2">{rightIcon}</View>}
    </TouchableOpacity>
  );
}

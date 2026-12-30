import type { PropsWithChildren, ReactNode } from 'react';
import { View, type PressableProps } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';
import { useThemeColors } from './useThemeColors';

type ListGroupProps = PropsWithChildren<{
  className?: string;
}>;

export function ListGroup({ children, className = '' }: ListGroupProps) {
  return (
    <View
      className={`bg-surface-light dark:bg-surface-dark rounded-card overflow-hidden border border-hairline-light dark:border-hairline-dark ${className}`}
    >
      {children}
    </View>
  );
}

type ListRowProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  subtitle?: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
  iconColor?: string;
  trailing?: ReactNode;
  divider?: boolean;
  destructive?: boolean;
  className?: string;
};

export function ListRow({
  title,
  subtitle,
  icon,
  iconColor,
  trailing,
  divider = false,
  destructive = false,
  className = '',
  ...props
}: ListRowProps) {
  const colors = useThemeColors();
  const pressable = Boolean(props.onPress);
  const content = (
    <View
      className={`flex-row items-center px-card py-3 min-h-row ${
        divider
          ? 'border-b border-hairline-light dark:border-hairline-dark'
          : ''
      } ${className}`}
    >
      {icon && (
        <View
          className={`w-9 h-9 rounded-control items-center justify-center mr-3 ${
            destructive
              ? 'bg-danger-soft-light dark:bg-danger-soft-dark'
              : 'bg-accent-soft-light dark:bg-accent-soft-dark'
          }`}
        >
          <Feather
            name={icon}
            size={18}
            color={destructive ? colors.danger : iconColor ?? colors.accent}
          />
        </View>
      )}
      <View className="flex-1 pr-3">
        <AppText variant="body" className="font-medium" tone={destructive ? 'danger' : 'default'}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted" className="mt-0.5">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
      {pressable && !trailing ? (
        <Feather name="chevron-right" size={18} color={colors.muted} />
      ) : null}
    </View>
  );

  if (!pressable) return content;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      haptic="light"
      scaleTo={0.985}
      {...props}
    >
      {content}
    </PressableScale>
  );
}

import { ActivityIndicator } from 'react-native';
import type { ComponentProps } from 'react';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';
import { useThemeColors } from './useThemeColors';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

type ButtonProps = Omit<ComponentProps<typeof PressableScale>, 'children' | 'style'> & {
  title: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  className?: string;
  /** Overrides the label color, e.g. `danger` for a destructive ghost button. */
  textTone?: 'default' | 'danger';
};

const containerClass: Record<Variant, string> = {
  primary: 'bg-accent-light dark:bg-accent-dark',
  secondary:
    'bg-surface-light dark:bg-surface-dark border border-hairline-light dark:border-hairline-dark',
  ghost: 'bg-surfaceAlt-light dark:bg-surfaceAlt-dark',
  danger: 'bg-danger-light dark:bg-danger-dark',
};

const labelTone: Record<Variant, 'inverse' | 'default' | 'danger'> = {
  primary: 'inverse',
  secondary: 'default',
  ghost: 'default',
  danger: 'inverse',
};

const sizeClass: Record<Size, string> = {
  sm: 'px-4 min-h-[40px]',
  md: 'px-5 min-h-[44px]',
  lg: 'px-6 min-h-[52px]',
};

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  textTone,
  ...props
}: ButtonProps) {
  const colors = useThemeColors();
  const isDisabled = disabled || loading;
  const solid = variant === 'primary' || variant === 'danger';
  const spinnerColor = solid ? colors.inverse : colors.muted;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      haptic={solid ? 'light' : 'none'}
      className={`rounded-control items-center justify-center flex-row ${sizeClass[size]} ${containerClass[variant]} ${
        isDisabled ? 'opacity-50' : ''
      } ${className}`}
      {...props}
    >
      {loading && (
        <ActivityIndicator size="small" color={spinnerColor} style={{ marginRight: 8 }} />
      )}
      <AppText
        variant="body"
        tone={textTone ?? (variant === 'ghost' ? 'accent' : labelTone[variant])}
        className="font-semibold"
        numberOfLines={1}
      >
        {title}
      </AppText>
    </PressableScale>
  );
}

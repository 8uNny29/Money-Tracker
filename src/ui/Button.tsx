import { ActivityIndicator, Pressable, useColorScheme, type PressableProps } from 'react-native';
import { AppText } from './AppText';
import { darkPalette, palette } from './tokens';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

type ButtonProps = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  className?: string;
  /** Overrides the label color, e.g. `danger` for a destructive ghost button. */
  textTone?: 'default' | 'danger';
};

const containerClass: Record<Variant, string> = {
  primary: 'bg-accent-light dark:bg-accent-dark active:opacity-80',
  secondary:
    'bg-surface-light dark:bg-surface-dark border border-hairline-light dark:border-hairline-dark active:opacity-80',
  ghost: 'bg-transparent active:opacity-60',
  danger: 'bg-danger-light dark:bg-danger-dark active:opacity-80',
};

const labelTone: Record<Variant, 'inverse' | 'default' | 'danger'> = {
  primary: 'inverse',
  secondary: 'default',
  ghost: 'default',
  danger: 'inverse',
};

const sizeClass: Record<Size, string> = {
  sm: 'px-4',
  md: 'px-5',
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
  const colorScheme = useColorScheme();
  const isDisabled = disabled || loading;
  const solid = variant === 'primary' || variant === 'danger';
  const spinnerColor = solid
    ? colorScheme === 'dark'
      ? darkPalette.inverse
      : palette.inverse
    : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={`min-h-[44px] rounded-control items-center justify-center flex-row ${sizeClass[size]} ${containerClass[variant]} ${
        isDisabled ? 'opacity-50' : ''
      } ${className}`}
      {...props}
    >
      {loading && (
        <ActivityIndicator size="small" color={spinnerColor} className="mr-2" />
      )}
      <AppText
        variant="body"
        tone={textTone ?? labelTone[variant]}
        className="font-semibold"
        numberOfLines={1}
      >
        {title}
      </AppText>
    </Pressable>
  );
}

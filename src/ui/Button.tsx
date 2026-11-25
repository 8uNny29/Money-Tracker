import { ActivityIndicator, Pressable, useColorScheme, type PressableProps } from 'react-native';
import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type ButtonProps = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: Variant;
  loading?: boolean;
  className?: string;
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

export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  const colorScheme = useColorScheme();
  const isDisabled = disabled || loading;
  const solid = variant === 'primary' || variant === 'danger';
  const spinnerColor = solid ? (colorScheme === 'dark' ? '#121312' : '#FFFFFF') : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={`min-h-[44px] px-5 rounded-control items-center justify-center flex-row ${containerClass[variant]} ${
        isDisabled ? 'opacity-50' : ''
      } ${className}`}
      {...props}
    >
      {loading && (
        <ActivityIndicator size="small" color={spinnerColor} className="mr-2" />
      )}
      <AppText
        variant="body"
        tone={labelTone[variant]}
        className="font-semibold"
        numberOfLines={1}
      >
        {title}
      </AppText>
    </Pressable>
  );
}

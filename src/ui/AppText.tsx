import { Text, type TextProps } from 'react-native';

type Variant = 'display' | 'title' | 'subtitle' | 'body' | 'caption' | 'label';

type AppTextProps = TextProps & {
  variant?: Variant;
  tone?: 'default' | 'muted' | 'accent' | 'danger' | 'warning' | 'inverse';
  money?: boolean;
  className?: string;
};

const variantClass: Record<Variant, string> = {
  display: 'text-3xl font-bold',
  title: 'text-2xl font-bold',
  subtitle: 'text-lg font-semibold',
  body: 'text-base',
  caption: 'text-sm',
  label: 'text-xs font-semibold',
};

const toneClass: Record<NonNullable<AppTextProps['tone']>, string> = {
  default: 'text-ink-light dark:text-ink-dark',
  muted: 'text-muted-light dark:text-muted-dark',
  accent: 'text-accent-light dark:text-accent-dark',
  danger: 'text-danger-light dark:text-danger-dark',
  warning: 'text-warning-light dark:text-warning-dark',
  inverse: 'text-white dark:text-canvas-dark',
};

export function AppText({
  variant = 'body',
  tone = 'default',
  money = false,
  className = '',
  style,
  ...props
}: AppTextProps) {
  return (
    <Text
      className={`${variantClass[variant]} ${toneClass[tone]} ${className}`}
      style={[money ? { fontVariant: ['tabular-nums'] } : undefined, style]}
      {...props}
    />
  );
}

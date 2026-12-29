import { Text, type TextProps } from 'react-native';

type Variant = 'display' | 'title' | 'subtitle' | 'body' | 'caption' | 'label';

type Tone =
  | 'default'
  | 'muted'
  | 'accent'
  | 'success'
  | 'danger'
  | 'warning'
  | 'inverse'
  | 'hero'
  | 'heroMuted'
  | 'heroAccent'
  | 'heroSuccess'
  | 'heroDanger';

type AppTextProps = TextProps & {
  variant?: Variant;
  tone?: Tone;
  money?: boolean;
  className?: string;
};

const variantClass: Record<Variant, string> = {
  display: 'text-[34px] leading-[40px] font-extrabold',
  title: 'text-2xl leading-8 font-bold',
  subtitle: 'text-[17px] leading-6 font-semibold',
  body: 'text-[15px] leading-[22px]',
  caption: 'text-[13px] leading-[18px]',
  label: 'text-xs leading-4 font-semibold',
};

const toneClass: Record<Tone, string> = {
  default: 'text-ink-light dark:text-ink-dark',
  muted: 'text-muted-light dark:text-muted-dark',
  accent: 'text-accent-light dark:text-accent-dark',
  success: 'text-success-light dark:text-success-dark',
  danger: 'text-danger-light dark:text-danger-dark',
  warning: 'text-warning-light dark:text-warning-dark',
  inverse: 'text-inverse-light dark:text-inverse-dark',
  hero: 'text-hero-ink-light dark:text-hero-ink-dark',
  heroMuted: 'text-hero-muted-light dark:text-hero-muted-dark',
  heroAccent: 'text-hero-accent-light dark:text-hero-accent-dark',
  heroSuccess: 'text-hero-success-light dark:text-hero-success-dark',
  heroDanger: 'text-hero-danger-light dark:text-hero-danger-dark',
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

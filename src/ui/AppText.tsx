import { Text, type TextProps } from 'react-native';
import { useThemeColors } from './useThemeColors';

type Variant =
  | 'display'
  | 'title'
  | 'headline'
  | 'subtitle'
  | 'body'
  | 'caption'
  | 'label'
  | 'overline';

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
  display: 'text-display font-extrabold',
  title: 'text-title font-bold',
  headline: 'text-headline font-bold',
  subtitle: 'text-subtitle font-semibold',
  body: 'text-body',
  caption: 'text-caption',
  label: 'text-label font-semibold',
  overline: 'text-overline font-semibold uppercase',
};

const toneKey: Record<Tone, keyof ReturnType<typeof useThemeColors>> = {
  default: 'ink',
  muted: 'muted',
  accent: 'accent',
  success: 'success',
  danger: 'danger',
  warning: 'warning',
  inverse: 'inverse',
  hero: 'heroInk',
  heroMuted: 'heroMuted',
  heroAccent: 'heroAccent',
  heroSuccess: 'heroSuccess',
  heroDanger: 'heroDanger',
};

export function AppText({
  variant = 'body',
  tone = 'default',
  money = false,
  className = '',
  style,
  ...props
}: AppTextProps) {
  const colors = useThemeColors();

  return (
    <Text
      className={`${variantClass[variant]} ${className}`}
      style={[
        { color: colors[toneKey[tone]] },
        money ? { fontVariant: ['tabular-nums'] } : undefined,
        style,
      ]}
      {...props}
    />
  );
}

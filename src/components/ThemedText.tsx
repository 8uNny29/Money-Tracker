import { Text, type TextProps } from 'react-native';

type ThemedTextProps = TextProps & {
  variant?: 'display' | 'title' | 'subtitle' | 'body' | 'caption' | 'micro';
  className?: string;
};

/**
 * ThemedText with anti-slop typography scale
 * Bigger jumps for clear hierarchy: 11, 13, 15, 16, 20, 32
 * Not AI incremental pattern (14, 16, 18)
 */
export function ThemedText({ variant = 'body', className = '', style, ...props }: ThemedTextProps) {
  // Check if className contains explicit text color
  const hasExplicitTextColor = /text-(white|black|transparent|success|warning|critical|income|expense|primary|gray|red|green|yellow|blue|indigo|violet|purple|pink|rose|fuchsia|orange|amber|teal|emerald|cyan|sky|slate|zinc|neutral|stone)-(\d{2,3}|50)\b|text-(white|black|transparent)\b/.test(className);

  const variantClasses = {
    // Display: 32px bold - for major titles (Financial Health)
    display: hasExplicitTextColor
      ? 'text-display'
      : 'text-display text-stone-900 dark:text-stone-50',

    // Title: 20px bold - for section headers
    title: hasExplicitTextColor
      ? 'text-title'
      : 'text-title text-stone-900 dark:text-stone-50',

    // Subtitle: 16px semibold - for card labels, list item titles
    subtitle: hasExplicitTextColor
      ? 'text-subtitle'
      : 'text-subtitle text-stone-900 dark:text-stone-50',

    // Body: 15px regular - default text
    body: hasExplicitTextColor
      ? 'text-body'
      : 'text-body text-stone-900 dark:text-stone-50',

    // Caption: 13px regular - metadata, helper text
    caption: hasExplicitTextColor
      ? 'text-caption'
      : 'text-caption text-stone-600 dark:text-stone-400',

    // Micro: 11px medium uppercase - tiny labels
    micro: hasExplicitTextColor
      ? 'text-micro uppercase'
      : 'text-micro uppercase text-stone-600 dark:text-stone-400',
  };

  return <Text className={`${variantClasses[variant]} ${className}`} style={style} {...props} />;
}
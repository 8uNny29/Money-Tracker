import { Text, type TextProps } from 'react-native';

type ThemedTextProps = TextProps & {
  variant?: 'title' | 'subtitle' | 'body' | 'caption';
  className?: string;
};

export function ThemedText({ variant = 'body', className = '', style, ...props }: ThemedTextProps) {
  // Check if className contains explicit text color (e.g., text-white, text-green-600, text-red-400)
  const hasExplicitTextColor = /text-(white|black|transparent|gray|red|green|yellow|blue|indigo|violet|purple|pink|rose|fuchsia|orange|amber|teal|emerald|cyan|sky|slate|zinc|neutral|stone)-(\d{2,3}|50)\b|text-(white|black|transparent)\b/.test(className);

  const variantClasses = {
    // If explicit color exists, only apply size/weight (no color)
    title: hasExplicitTextColor 
      ? 'text-2xl font-bold' 
      : 'text-2xl font-bold text-gray-900 dark:text-white',
    subtitle: hasExplicitTextColor 
      ? 'text-lg font-semibold' 
      : 'text-lg font-semibold text-gray-800 dark:text-gray-200',
    body: hasExplicitTextColor 
      ? 'text-base' 
      : 'text-base text-gray-700 dark:text-gray-300',
    caption: hasExplicitTextColor 
      ? 'text-sm' 
      : 'text-sm text-gray-500 dark:text-gray-400',
  };

  return <Text className={`${variantClasses[variant]} ${className}`} style={style} {...props} />;
}
import { Text, type TextProps } from 'react-native';

type ThemedTextProps = TextProps & {
  variant?: 'title' | 'subtitle' | 'body' | 'caption';
  className?: string;
};

export function ThemedText({ variant = 'body', className = '', style, ...props }: ThemedTextProps) {
  const variantClasses = {
    title: 'text-2xl font-bold text-gray-900 dark:text-white',
    subtitle: 'text-lg font-semibold text-gray-800 dark:text-gray-200',
    body: 'text-base text-gray-700 dark:text-gray-300',
    caption: 'text-sm text-gray-500 dark:text-gray-400',
  };

  return <Text className={`${variantClasses[variant]} ${className}`} style={style} {...props} />;
}

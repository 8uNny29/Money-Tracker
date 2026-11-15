import { View, type ViewProps } from 'react-native';

type CardProps = ViewProps & {
  variant?: 'flat' | 'section' | 'none';
  className?: string;
};

/**
 * Card component with anti-slop variants
 * - flat: border only, no shadow (default)
 * - section: border + padding
 * - none: no container, just children
 *
 * GOV.UK style: borders > shadows
 */
export function Card({ variant = 'flat', children, className = '', style, ...props }: CardProps) {
  const variantClasses = {
    // Flat: border only, no padding, no shadow
    flat: 'border border-stone-200 dark:border-stone-800',

    // Section: border + internal padding
    section: 'border border-stone-200 dark:border-stone-800 p-base',

    // None: no container styling
    none: '',
  };

  if (variant === 'none') {
    return <View className={className} style={style} {...props}>{children}</View>;
  }

  return (
    <View
      className={`${variantClasses[variant]} ${className}`}
      style={style}
      {...props}
    >
      {children}
    </View>
  );
}

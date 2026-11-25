import { View, type ViewProps } from 'react-native';

type CardProps = ViewProps & { className?: string };

export function Card({ children, className = '', ...props }: CardProps) {
  return (
    <View
      className={`bg-surface-light dark:bg-surface-dark border border-hairline-light dark:border-hairline-dark rounded-card p-4 ${className}`}
      {...props}
    >
      {children}
    </View>
  );
}

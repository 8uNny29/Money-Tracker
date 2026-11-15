import { View, type ViewProps } from 'react-native';

type CardProps = ViewProps & {
  className?: string;
};

export function Card({ children, className = '', style, ...props }: CardProps) {
  return (
    <View
      className={`bg-card-light dark:bg-card-dark rounded-card p-card shadow-sm ${className}`}
      style={[{ shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 }, style]}
      {...props}
    >
      {children}
    </View>
  );
}

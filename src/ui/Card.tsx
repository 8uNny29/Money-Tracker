import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

type CardProps = ViewProps & { className?: string };

export function Card({ children, className = '', ...props }: CardProps) {
  return (
    <View
      className={`bg-surface-light dark:bg-surface-dark rounded-card p-4 border border-hairline-light dark:border-hairline-dark ${className}`}
      {...props}
    >
      {children}
    </View>
  );
}

type HeroCardProps = {
  children: ReactNode;
  className?: string;
};

export function HeroCard({ children, className = '' }: HeroCardProps) {
  return (
    <View
      className={`bg-hero-bg-light dark:bg-hero-bg-dark rounded-card px-5 py-5 ${className}`}
    >
      {children}
    </View>
  );
}

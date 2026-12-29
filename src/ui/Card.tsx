import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeColors } from './useThemeColors';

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

/**
 * Primary headline card: cobalt gradient with a soft glass highlight overlay.
 * Use at most once per screen.
 */
export function HeroCard({ children, className = '' }: HeroCardProps) {
  const colors = useThemeColors();

  return (
    <View
      className={`rounded-card overflow-hidden ${className}`}
      style={{ backgroundColor: colors.heroStart }}
    >
      <LinearGradient
        colors={[colors.heroStart, colors.heroEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -70,
          right: -50,
          width: 190,
          height: 190,
          borderRadius: 95,
          backgroundColor: 'rgba(255, 255, 255, 0.14)',
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: -80,
          left: -60,
          width: 180,
          height: 180,
          borderRadius: 90,
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
        }}
      />
      <View className="px-5 py-5">{children}</View>
    </View>
  );
}

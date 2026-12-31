import type { PropsWithChildren } from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { useThemeColors } from './useThemeColors';

type GlassSurfaceProps = PropsWithChildren<
  ViewProps & {
    /** Blur strength; keep low (20-30) for performance. */
    intensity?: number;
    className?: string;
    /** Use a rounded container with the given radius class, e.g. `rounded-card`. */
    radiusClass?: string;
    /** Border classes; defaults to a full hairline border. */
    borderClass?: string;
  }
>;

/**
 * Lightweight glassmorphism surface. Uses native blur on iOS/Android and a
 * translucent fallback on web (where backdrop blur is unreliable) so the
 * visual stays consistent without hurting scroll performance.
 */
export function GlassSurface({
  children,
  intensity = 24,
  className = '',
  radiusClass = 'rounded-card',
  borderClass = 'border',
  style,
  ...props
}: GlassSurfaceProps) {
  const colors = useThemeColors();
  const useBlur = Platform.OS !== 'web';

  return (
    <View
      className={`overflow-hidden ${borderClass} border-glassBorder-light dark:border-glassBorder-dark ${radiusClass} ${className}`}
      style={[{ backgroundColor: colors.glass }, style]}
      {...props}
    >
      {useBlur && (
        <BlurView
          intensity={intensity}
          tint="default"
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      )}
      {children}
    </View>
  );
}

import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassSurface } from './GlassSurface';

type BottomActionBarProps = PropsWithChildren<{
  className?: string;
}>;

/**
 * Sticky glass footer for the screen's primary action, placed in the thumb
 * zone. Pads for the bottom safe area so controls never sit under the gesture bar.
 */
export function BottomActionBar({ children, className = '' }: BottomActionBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <GlassSurface
      radiusClass="rounded-t-sheet"
      className={`px-5 pt-3 ${className}`}
      style={{ paddingBottom: Math.max(insets.bottom, 16) }}
    >
      <View className="flex-row items-center gap-3">{children}</View>
    </GlassSurface>
  );
}

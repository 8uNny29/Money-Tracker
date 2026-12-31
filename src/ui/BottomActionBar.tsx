import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { KeyboardStickyView, useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassSurface } from './GlassSurface';

type BottomActionBarProps = PropsWithChildren<{
  className?: string;
}>;

/**
 * Sticky glass footer for the screen's primary action, placed in the thumb
 * zone. Tracks the keyboard so the action stays visible, and owns the bottom
 * safe area (Screen drops its own bottom edge when a footer is present).
 */
export function BottomActionBar({ children, className = '' }: BottomActionBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardState((state) => state.isVisible);

  return (
    <KeyboardStickyView>
      <GlassSurface
        radiusClass="rounded-t-sheet"
        borderClass="border-t"
        className={`px-5 pt-3 ${className}`}
        style={{ paddingBottom: keyboardVisible ? 12 : Math.max(insets.bottom, 16) }}
      >
        <View className="flex-row items-center gap-3">{children}</View>
      </GlassSurface>
    </KeyboardStickyView>
  );
}

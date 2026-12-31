import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { hapticLight, hapticSelection } from '../lib/haptics';
import { motion, useMotionReduced } from './motion';

type HapticKind = 'none' | 'light' | 'selection';

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  /** Scale applied while pressed. Defaults to the shared press token. */
  scaleTo?: number;
  /** Haptic fired on press-in. */
  haptic?: HapticKind;
  style?: StyleProp<ViewStyle>;
  className?: string;
  children?: ReactNode;
};

/**
 * Static NativeWind press classes so Tailwind can see every value at build
 * time. `className` stays on the RN `Pressable` (registered with NativeWind);
 * Reanimated components must never receive `className`.
 */
const pressScaleClass: Record<string, string> = {
  '0.9': 'active:scale-[0.9]',
  '0.92': 'active:scale-[0.92]',
  '0.94': 'active:scale-[0.94]',
  '0.96': 'active:scale-[0.96]',
  '0.97': 'active:scale-[0.97]',
  '0.985': 'active:scale-[0.985]',
  '0.99': 'active:scale-[0.99]',
};

/**
 * Pressable with active press feedback (scale + opacity) and optional haptic.
 * Respects reduced motion; disabled pressables skip the haptic.
 */
export function PressableScale({
  scaleTo = motion.pressScale,
  haptic = 'none',
  disabled,
  onPressIn,
  onPress,
  style,
  className = '',
  children,
  ...props
}: PressableScaleProps) {
  const reduced = useMotionReduced();
  const scaleClass = pressScaleClass[String(scaleTo)] ?? pressScaleClass['0.97'];
  const feedbackClass = reduced ? 'active:opacity-80' : `active:opacity-80 ${scaleClass}`;

  const handlePressIn: NonNullable<PressableProps['onPressIn']> = (event) => {
    if (!disabled) {
      if (haptic === 'light') hapticLight();
      else if (haptic === 'selection') hapticSelection();
    }
    onPressIn?.(event);
  };

  return (
    <Pressable
      {...props}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPress={onPress}
      style={style}
      className={`${feedbackClass} ${className}`}
    >
      {children}
    </Pressable>
  );
}

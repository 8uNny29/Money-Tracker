import { type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { hapticLight, hapticSelection } from '../lib/haptics';
import { motion, useMotionReduced } from './motion';
import { AnimatedPressable } from './animated';

type HapticKind = 'none' | 'light' | 'selection';

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  /** Scale applied while pressed. Defaults to the shared press token. */
  scaleTo?: number;
  /** Haptic fired on press-in. */
  haptic?: HapticKind;
  style?: StyleProp<ViewStyle>;
  className?: string;
  children?: React.ReactNode;
};

/**
 * Pressable with a subtle spring press-scale and optional haptic.
 * Respects reduced-motion; disabled pressables skip the animation.
 */
export function PressableScale({
  scaleTo = motion.pressScale,
  haptic = 'none',
  disabled,
  onPressIn,
  onPressOut,
  onPress,
  style,
  children,
  ...props
}: PressableScaleProps) {
  const reduced = useMotionReduced();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePressIn: NonNullable<PressableProps['onPressIn']> = (event) => {
    if (!disabled && !reduced) {
      scale.value = withSpring(scaleTo, motion.spring);
    }
    if (!disabled) {
      if (haptic === 'light') hapticLight();
      else if (haptic === 'selection') hapticSelection();
    }
    onPressIn?.(event);
  };

  const handlePressOut: NonNullable<PressableProps['onPressOut']> = (event) => {
    if (!reduced) {
      scale.value = withSpring(1, motion.spring);
    }
    onPressOut?.(event);
  };

  return (
    <AnimatedPressable
      {...props}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';
import { cssInterop } from 'nativewind';

/**
 * Reanimated components are not part of NativeWind's built-in component map,
 * so `className` must be registered explicitly. Without this the className is
 * ignored and animated elements fall back to unstyled layout.
 */
export const AnimatedView = cssInterop(Animated.View, { className: 'style' });

export const AnimatedPressable = cssInterop(Animated.createAnimatedComponent(Pressable), {
  className: 'style',
});

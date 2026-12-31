import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion, useMotionReduced } from './motion';
import { useThemeColors } from './useThemeColors';

type ProgressBarProps = {
  progress: number;
  tone?: 'accent' | 'success' | 'danger' | 'warning';
  className?: string;
};

export function ProgressBar({ progress, tone = 'accent', className = '' }: ProgressBarProps) {
  const colors = useThemeColors();
  const reduced = useMotionReduced();
  const clamped = Math.max(0, Math.min(progress, 100));
  const width = useSharedValue(clamped);
  const animatedStyle = useAnimatedStyle(() => ({ width: `${width.value}%` }));

  useEffect(() => {
    if (reduced) {
      width.value = clamped;
      return;
    }
    width.value = withTiming(clamped, { duration: motion.duration.slow, easing: motion.easing });
  }, [clamped, reduced, width]);

  const fillColor =
    tone === 'danger'
      ? colors.danger
      : tone === 'warning'
        ? colors.warning
        : tone === 'success'
          ? colors.success
          : colors.accent;

  return (
    <View
      className={`h-1.5 rounded-full overflow-hidden bg-track-light dark:bg-track-dark ${className}`}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
    >
      <Animated.View
        style={[{ height: '100%', borderRadius: 999, backgroundColor: fillColor }, animatedStyle]}
      />
    </View>
  );
}

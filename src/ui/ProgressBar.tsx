import { useEffect } from 'react';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion, useMotionReduced } from './motion';
import { AnimatedView } from './animated';

type ProgressBarProps = {
  progress: number;
  tone?: 'accent' | 'success' | 'danger' | 'warning';
  className?: string;
};

export function ProgressBar({ progress, tone = 'accent', className = '' }: ProgressBarProps) {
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

  const fillClass =
    tone === 'danger'
      ? 'bg-danger-light dark:bg-danger-dark'
      : tone === 'warning'
        ? 'bg-warning-light dark:bg-warning-dark'
        : tone === 'success'
          ? 'bg-success-light dark:bg-success-dark'
          : 'bg-accent-light dark:bg-accent-dark';

  return (
    <AnimatedView
      className={`h-1.5 rounded-full overflow-hidden bg-track-light dark:bg-track-dark ${className}`}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
    >
      <AnimatedView className={`h-full rounded-full ${fillClass}`} style={animatedStyle} />
    </AnimatedView>
  );
}

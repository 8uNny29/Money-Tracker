import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion, useMotionReduced } from './motion';
import { AnimatedView } from './animated';
import { LoadingState, ErrorState, EmptyState } from './states';

type DataStateProps = {
  loading: boolean;
  error: string | null;
  empty: boolean;
  onRetry: () => void;
  emptyTitle: string;
  emptyHint?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  children: ReactNode;
};

export function DataState({
  loading,
  error,
  empty,
  onRetry,
  emptyTitle,
  emptyHint,
  emptyActionLabel,
  onEmptyAction,
  children,
}: DataStateProps) {
  const reduced = useMotionReduced();
  const ready = !loading && !error && !empty;
  const opacity = useSharedValue(reduced ? 1 : 0);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    if (!ready) return;
    if (reduced) {
      opacity.value = 1;
      return;
    }
    opacity.value = withTiming(1, { duration: motion.duration.base, easing: motion.easing });
  }, [ready, reduced, opacity]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (empty) {
    return (
      <EmptyState
        title={emptyTitle}
        hint={emptyHint}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }
  return (
    <AnimatedView className="flex-1" style={animatedStyle}>
      {children}
    </AnimatedView>
  );
}

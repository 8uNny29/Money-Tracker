import { Easing, useReducedMotion } from 'react-native-reanimated';

/** Motion tokens shared by press feedback, progress and selection transitions. */
export const motion = {
  duration: {
    fast: 120,
    base: 180,
    slow: 260,
  },
  easing: Easing.out(Easing.cubic),
  spring: {
    damping: 18,
    stiffness: 220,
    mass: 0.8,
  },
  pressScale: 0.97,
} as const;

/** True when the OS asks for reduced motion; callers skip or shorten animations. */
export function useMotionReduced(): boolean {
  return useReducedMotion();
}

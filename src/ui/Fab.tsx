import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hapticLight } from '../lib/haptics';
import { useThemeColors } from './useThemeColors';
import { motion, useMotionReduced } from './motion';
import { AnimatedPressable } from './animated';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

type FabProps = {
  onPress: () => void;
  label: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
};

export function Fab({ onPress, label, icon = 'plus' }: FabProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const reduced = useMotionReduced();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        hapticLight();
        onPress();
      }}
      onPressIn={() => {
        if (!reduced) scale.value = withSpring(motion.pressScale, motion.spring);
      }}
      onPressOut={() => {
        if (!reduced) scale.value = withSpring(1, motion.spring);
      }}
      className="absolute right-5 h-14 w-14 rounded-full items-center justify-center bg-accent-light dark:bg-accent-dark"
      style={[{ bottom: Math.max(insets.bottom, 16) + 8, elevation: 6 }, animatedStyle]}
    >
      <Feather name={icon} size={24} color={colors.inverse} />
    </AnimatedPressable>
  );
}

import { Feather } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hapticLight } from '../lib/haptics';
import { useThemeColors } from './useThemeColors';

type FabProps = {
  onPress: () => void;
  label: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
};

export function Fab({ onPress, label, icon = 'plus' }: FabProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        hapticLight();
        onPress();
      }}
      className="absolute right-5 h-14 w-14 rounded-full items-center justify-center bg-accent-light dark:bg-accent-dark active:opacity-80"
      style={{ bottom: Math.max(insets.bottom, 16) + 8, elevation: 6 }}
    >
      <Feather name={icon} size={24} color={colors.inverse} />
    </Pressable>
  );
}

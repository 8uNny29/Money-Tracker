import { Feather } from '@expo/vector-icons';
import { Pressable, useColorScheme } from 'react-native';
import { darkPalette, palette } from './tokens';

type FabProps = {
  onPress: () => void;
  label: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
};

export function Fab({ onPress, label, icon = 'plus' }: FabProps) {
  const colorScheme = useColorScheme();
  const iconColor = colorScheme === 'dark' ? darkPalette.inverse : palette.inverse;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="absolute bottom-6 right-5 h-16 w-16 rounded-full items-center justify-center bg-accent-light dark:bg-accent-dark active:opacity-80"
      style={{ elevation: 6 }}
    >
      <Feather name={icon} size={26} color={iconColor} />
    </Pressable>
  );
}

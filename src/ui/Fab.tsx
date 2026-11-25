import { Feather } from '@expo/vector-icons';
import { Pressable, useColorScheme } from 'react-native';

type FabProps = {
  onPress: () => void;
  label: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
};

export function Fab({ onPress, label, icon = 'plus' }: FabProps) {
  const colorScheme = useColorScheme();
  const iconColor = colorScheme === 'dark' ? '#121312' : '#FFFFFF';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="absolute bottom-6 right-6 w-14 h-14 rounded-full items-center justify-center bg-accent-light dark:bg-accent-dark active:opacity-80"
      style={{ elevation: 4 }}
    >
      <Feather name={icon} size={24} color={iconColor} />
    </Pressable>
  );
}

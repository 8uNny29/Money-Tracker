import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppText } from './AppText';
import { GlassSurface } from './GlassSurface';
import { PressableScale } from './PressableScale';

type QuickActionProps = {
  label: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  tileClass: string;
  iconColor: string;
  accessibilityLabel: string;
  onPress: () => void;
};

/** Compact glass shortcut used on the dashboard for one-tap recording. */
export function QuickAction({
  label,
  icon,
  tileClass,
  iconColor,
  accessibilityLabel,
  onPress,
}: QuickActionProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      haptic="light"
      onPress={onPress}
      className="flex-1"
    >
      <GlassSurface className="items-center justify-center py-3">
        <View className={`w-9 h-9 rounded-full items-center justify-center ${tileClass}`}>
          <Feather name={icon} size={17} color={iconColor} />
        </View>
        <AppText variant="caption" className="font-medium mt-2">
          {label}
        </AppText>
      </GlassSurface>
    </PressableScale>
  );
}

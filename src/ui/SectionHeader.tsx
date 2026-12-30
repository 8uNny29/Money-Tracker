import { View } from 'react-native';
import { AppText } from './AppText';

type SectionHeaderProps = {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  className?: string;
};

export function SectionHeader({ title, hint, action, className = '' }: SectionHeaderProps) {
  return (
    <View className={`mb-2 mt-1 px-1 ${className}`}>
      <View className="flex-row items-center justify-between">
        <AppText variant="overline" tone="muted" className="flex-1">
          {title}
        </AppText>
        {action}
      </View>
      {hint && (
        <AppText variant="caption" tone="muted" className="mt-0.5">
          {hint}
        </AppText>
      )}
    </View>
  );
}

import { View } from 'react-native';
import { AppText } from './AppText';

type SectionHeaderProps = {
  title: string;
  hint?: string;
  className?: string;
};

export function SectionHeader({ title, hint, className = '' }: SectionHeaderProps) {
  return (
    <View className={`mb-3 ${className}`}>
      <AppText variant="subtitle">{title}</AppText>
      <View className="h-px bg-hairline-light dark:bg-hairline-dark mt-2" />
      {hint && (
        <AppText variant="caption" tone="muted" className="mt-2">
          {hint}
        </AppText>
      )}
    </View>
  );
}

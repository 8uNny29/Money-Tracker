import { View } from 'react-native';
import { AppText } from './AppText';

type PageHeaderProps = {
  title: string;
  overline?: string;
  right?: React.ReactNode;
  className?: string;
};

export function PageHeader({ title, overline, right, className = '' }: PageHeaderProps) {
  return (
    <View className={`flex-row items-end justify-between mb-4 ${className}`}>
      <View className="flex-1 pr-3">
        {overline ? (
          <AppText variant="label" tone="muted" className="mb-1 uppercase tracking-wide">
            {overline}
          </AppText>
        ) : null}
        <AppText variant="title">{title}</AppText>
      </View>
      {right}
    </View>
  );
}

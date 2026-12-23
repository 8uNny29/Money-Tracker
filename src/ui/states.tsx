import { ActivityIndicator, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppText } from './AppText';
import { Button } from './Button';
import { useThemeColors } from './useThemeColors';

type EmptyStateProps = {
  title: string;
  hint?: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  title,
  hint,
  icon = 'plus',
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const colors = useThemeColors();

  return (
    <View className="flex-1 items-center justify-center px-8 py-12">
      <View className="w-16 h-16 rounded-full bg-accent-soft-light dark:bg-accent-soft-dark items-center justify-center mb-4">
        <Feather name={icon} size={26} color={colors.accent} />
      </View>
      <AppText variant="subtitle" className="text-center">
        {title}
      </AppText>
      {hint && (
        <AppText variant="caption" tone="muted" className="text-center mt-2">
          {hint}
        </AppText>
      )}
      {actionLabel && onAction && (
        <Button title={actionLabel} onPress={onAction} className="mt-6" />
      )}
    </View>
  );
}

export function LoadingState({ label = 'Memuat data...' }: { label?: string }) {
  const colors = useThemeColors();

  return (
    <View className="flex-1 items-center justify-center py-12" accessibilityRole="progressbar">
      <ActivityIndicator color={colors.accent} />
      <AppText variant="caption" tone="muted" className="mt-3">
        {label}
      </AppText>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View className="flex-1 items-center justify-center px-8 py-12">
      <AppText variant="subtitle" tone="danger" className="text-center">
        Terjadi kesalahan
      </AppText>
      <AppText variant="caption" tone="muted" className="text-center mt-2">
        {message}
      </AppText>
      <Button title="Coba lagi" variant="secondary" onPress={onRetry} className="mt-6" />
    </View>
  );
}

import { ActivityIndicator, View } from 'react-native';
import { AppText } from './AppText';
import { Button } from './Button';

type EmptyStateProps = {
  title: string;
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ title, hint, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-8 py-12">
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
  return (
    <View className="flex-1 items-center justify-center py-12" accessibilityRole="progressbar">
      <ActivityIndicator />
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

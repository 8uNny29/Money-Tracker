import { View } from 'react-native';
import { AppText, Button } from '@/src/ui';

type DialogProps = {
  title: string;
  message: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

export function UpdateErrorScreen({
  error,
  onRetry,
  onContinue,
}: {
  error: string;
  onRetry: () => void;
  onContinue: () => void;
}) {
  return (
    <View className="flex-1 bg-canvas-light dark:bg-canvas-dark items-center justify-center px-8">
      <AppText variant="title" className="text-center">
        Pembaruan gagal
      </AppText>
      <AppText variant="caption" tone="muted" className="mt-3 text-center">
        {error}
      </AppText>
      <Button title="Coba lagi" onPress={onRetry} className="mt-8 w-full" />
      <Button
        title="Lanjut tanpa pembaruan"
        variant="secondary"
        onPress={onContinue}
        className="mt-3 w-full"
      />
    </View>
  );
}

export function UpdateDialog({
  title,
  message,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}: DialogProps) {
  return (
    <View className="flex-1 bg-black/50 items-center justify-center px-6">
      <View className="w-full bg-surface-light dark:bg-surface-dark rounded-card p-6">
        <AppText variant="subtitle">{title}</AppText>
        <AppText variant="caption" tone="muted" className="mt-2">
          {message}
        </AppText>
        <View className="flex-row gap-3 mt-6">
          {secondaryLabel && onSecondary && (
            <Button
              title={secondaryLabel}
              variant="secondary"
              onPress={onSecondary}
              className="flex-1"
            />
          )}
          <Button title={primaryLabel} onPress={onPrimary} className="flex-1" />
        </View>
      </View>
    </View>
  );
}

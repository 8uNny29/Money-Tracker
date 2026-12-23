import { ActivityIndicator, Image, View } from 'react-native';
import { AppText } from '@/src/ui';
import type { UpdateStage } from './useOTAUpdate';

const STAGE_LABEL: Record<Exclude<UpdateStage, 'ready' | 'error'>, string> = {
  checking: 'Memeriksa pembaruan',
  downloading: 'Mengunduh pembaruan',
  applying: 'Menerapkan pembaruan',
};

export function UpdateSplash({
  progress,
  stage,
}: {
  progress: number;
  stage: Exclude<UpdateStage, 'ready' | 'error'>;
}) {
  return (
    <View className="flex-1 bg-canvas-light dark:bg-canvas-dark items-center justify-center px-8">
      <Image
        source={require('@/assets/images/splash-icon.png')}
        style={{ width: 160, height: 160 }}
        resizeMode="contain"
        accessibilityRole="image"
        accessibilityLabel="Ikon Money Tracker"
      />
      <AppText variant="title" className="mt-6">
        Money Tracker
      </AppText>
      <AppText variant="caption" tone="muted" className="mt-2 text-center">
        Catat uangmu, bangun masa depanmu.
      </AppText>

      <View className="w-full mt-10">
        <View
          className="h-1.5 rounded-full overflow-hidden bg-surfaceAlt-light dark:bg-surfaceAlt-dark"
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progress) }}
        >
          <View
            className="h-full rounded-full bg-accent-light dark:bg-accent-dark"
            style={{ width: `${Math.min(Math.max(progress, 0), 100)}%` }}
          />
        </View>
        <View className="flex-row justify-between mt-3">
          <AppText variant="caption" tone="muted">
            {STAGE_LABEL[stage]}
          </AppText>
          <AppText variant="caption" tone="muted" money>
            {Math.round(progress)}%
          </AppText>
        </View>
      </View>

      <ActivityIndicator className="mt-6" />
    </View>
  );
}

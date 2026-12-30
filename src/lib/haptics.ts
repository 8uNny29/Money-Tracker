import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

function canVibrate(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

function run(action: () => Promise<void>): void {
  if (!canVibrate()) return;
  try {
    void action().catch(() => {});
  } catch {
    // Haptics are best-effort and must never break an interaction.
  }
}

export function hapticLight(): void {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

export function hapticSelection(): void {
  run(() => Haptics.selectionAsync());
}

export function hapticSuccess(): void {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

export function hapticWarning(): void {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}

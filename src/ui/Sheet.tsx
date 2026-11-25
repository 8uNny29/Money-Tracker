import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';

type SheetProps = PropsWithChildren<{
  visible: boolean;
  onClose: () => void;
  title: string;
  className?: string;
}>;

export function Sheet({ visible, onClose, title, children, className = '' }: SheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <View className="flex-1 justify-end bg-black/40">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup"
            className="flex-1"
            onPress={onClose}
          />
          <View
            className={`bg-surface-light dark:bg-surface-dark rounded-t-sheet px-5 pt-5 ${className}`}
            style={{ paddingBottom: Math.max(insets.bottom, 24), maxHeight: '88%' }}
          >
            <View className="flex-row items-center justify-between mb-4">
              <AppText variant="title">{title}</AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup"
                onPress={onClose}
                className="min-h-[44px] min-w-[44px] items-center justify-center"
              >
                <AppText variant="subtitle" tone="muted">
                  ×
                </AppText>
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

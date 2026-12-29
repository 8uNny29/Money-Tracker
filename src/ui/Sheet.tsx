import type { PropsWithChildren } from 'react';
import {
  KeyboardAvoidingView as RNKeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { KeyboardAvoidingView as KCKeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { AppText } from './AppText';
import { useThemeColors } from './useThemeColors';

type SheetProps = PropsWithChildren<{
  visible: boolean;
  onClose: () => void;
  title: string;
  className?: string;
}>;

export function Sheet({ visible, onClose, title, children, className = '' }: SheetProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {Platform.OS === 'web' ? (
        <RNKeyboardAvoidingView behavior="padding" className="flex-1">
          <SheetBody
            title={title}
            className={className}
            insetsBottom={insets.bottom}
            onClose={onClose}
            colors={colors}
          >
            {children}
          </SheetBody>
        </RNKeyboardAvoidingView>
      ) : (
        <KCKeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <SheetBody
            title={title}
            className={className}
            insetsBottom={insets.bottom}
            onClose={onClose}
            colors={colors}
          >
            {children}
          </SheetBody>
        </KCKeyboardAvoidingView>
      )}
    </Modal>
  );
}

function SheetBody({
  title,
  className,
  insetsBottom,
  onClose,
  colors,
  children,
}: PropsWithChildren<{
  title: string;
  className: string;
  insetsBottom: number;
  onClose: () => void;
  colors: { muted: string };
}>) {
  return (
    <View className="flex-1 justify-end bg-black/50">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tutup"
        className="flex-1"
        onPress={onClose}
      />
      <View
        className={`bg-surface-light dark:bg-surface-dark rounded-t-sheet px-5 pt-3 border-t border-hairline-light dark:border-hairline-dark ${className}`}
        style={{ paddingBottom: Math.max(insetsBottom, 24), maxHeight: '92%' }}
      >
        <View className="items-center mb-3">
          <View className="w-10 h-1 rounded-full bg-hairline-light dark:bg-hairline-dark" />
        </View>
        <View className="flex-row items-center justify-between mb-4">
          <AppText variant="title">{title}</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup"
            onPress={onClose}
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-surfaceAlt-light dark:bg-surfaceAlt-dark"
          >
            <Feather name="x" size={20} color={colors.muted} />
          </Pressable>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 8 }}
        >
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

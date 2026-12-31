import type { PropsWithChildren, ReactNode } from 'react';
import {
  KeyboardAvoidingView as RNKeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import {
  KeyboardAvoidingView as KCKeyboardAvoidingView,
  useKeyboardState,
} from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';
import { useThemeColors } from './useThemeColors';

type SheetProps = PropsWithChildren<{
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Sticky footer rendered below the scroll area, in the thumb zone. */
  footer?: ReactNode;
  className?: string;
}>;

export function Sheet({ visible, onClose, title, footer, className = '', children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const keyboardVisible = useKeyboardState((state) => state.isVisible);
  // While the keyboard is open it covers the navigation bar, so the bottom
  // safe-area inset should not be added on top of the keyboard.
  const bottomPad = keyboardVisible ? 12 : Math.max(insets.bottom, 16);
  const bodyBottomPad = keyboardVisible ? 12 : Math.max(insets.bottom, 24);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {Platform.OS === 'web' ? (
        <RNKeyboardAvoidingView behavior="padding" className="flex-1">
          <SheetBody
            title={title}
            className={className}
            bottomPad={bottomPad}
            bodyBottomPad={bodyBottomPad}
            onClose={onClose}
            colors={colors}
            footer={footer}
          >
            {children}
          </SheetBody>
        </RNKeyboardAvoidingView>
      ) : (
        <KCKeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <SheetBody
            title={title}
            className={className}
            bottomPad={bottomPad}
            bodyBottomPad={bodyBottomPad}
            onClose={onClose}
            colors={colors}
            footer={footer}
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
  bottomPad,
  bodyBottomPad,
  onClose,
  colors,
  footer,
  children,
}: PropsWithChildren<{
  title: string;
  className: string;
  bottomPad: number;
  bodyBottomPad: number;
  onClose: () => void;
  colors: { muted: string };
  footer?: ReactNode;
}>) {
  return (
    <View className="flex-1 justify-end bg-scrim-light dark:bg-scrim-dark">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tutup"
        className="flex-1"
        onPress={onClose}
      />
      <View
        className={`bg-surface-light dark:bg-surface-dark rounded-t-sheet px-5 pt-3 border-t border-hairline-light dark:border-hairline-dark ${className}`}
        style={{ paddingBottom: footer ? 0 : bodyBottomPad, maxHeight: '92%' }}
      >
        <View className="items-center mb-3">
          <View className="w-10 h-1 rounded-full bg-hairline-light dark:bg-hairline-dark" />
        </View>
        <View className="flex-row items-center justify-between mb-4">
          <AppText variant="title">{title}</AppText>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Tutup"
            haptic="light"
            scaleTo={0.94}
            onPress={onClose}
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-surfaceAlt-light dark:bg-surfaceAlt-dark"
          >
            <Feather name="x" size={20} color={colors.muted} />
          </PressableScale>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: footer ? 16 : 8 }}
        >
          {children}
        </ScrollView>
        {footer ? (
          <View
            className="pt-3 -mx-5 px-5 border-t border-hairline-light dark:border-hairline-dark"
            style={{ paddingBottom: bottomPad }}
          >
            {footer}
          </View>
        ) : null}
      </View>
    </View>
  );
}

import { useContext, type PropsWithChildren, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type ScrollViewProps,
  type ViewProps,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { HeaderHeightContext } from '@react-navigation/elements';

type ScreenProps = PropsWithChildren<ViewProps> & {
  scroll?: boolean;
  scrollProps?: ScrollViewProps;
  edges?: Edge[];
  keyboardAvoiding?: boolean;
  fab?: ReactNode;
  className?: string;
};

function KeyboardWrapper({ children }: PropsWithChildren) {
  // Header height only exists inside a stack screen with a visible header;
  // on tab screens it is undefined so the offset falls back to 0.
  const headerHeight = useContext(HeaderHeightContext) ?? 0;

  // With Android edge-to-edge enabled the window does not always resize for
  // the keyboard, so KeyboardAvoidingView is required on both platforms.
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={headerHeight}
      className="flex-1"
    >
      {children}
    </KeyboardAvoidingView>
  );
}

export function Screen({
  children,
  scroll = false,
  scrollProps,
  edges = ['top'],
  keyboardAvoiding = false,
  fab,
  className = '',
  ...props
}: ScreenProps) {
  const containerClass = `flex-1 bg-canvas-light dark:bg-canvas-dark ${className}`;

  const content = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      automaticallyAdjustKeyboardInsets={keyboardAvoiding && Platform.OS === 'ios'}
      {...scrollProps}
      contentContainerStyle={[
        { flexGrow: 1, padding: 20 },
        scrollProps?.contentContainerStyle,
      ]}
    >
      {children}
    </ScrollView>
  ) : (
    <View className="flex-1">{children}</View>
  );

  const body = (
    <SafeAreaView edges={edges} className={containerClass} {...props}>
      {content}
      {fab}
    </SafeAreaView>
  );

  if (keyboardAvoiding) {
    return <KeyboardWrapper>{body}</KeyboardWrapper>;
  }

  return body;
}

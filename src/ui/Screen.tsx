import type { PropsWithChildren, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type ScrollViewProps,
  type ViewProps,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

type ScreenProps = PropsWithChildren<ViewProps> & {
  scroll?: boolean;
  scrollProps?: ScrollViewProps;
  edges?: Edge[];
  keyboardAvoiding?: boolean;
  fab?: ReactNode;
  className?: string;
};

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
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        {body}
      </KeyboardAvoidingView>
    );
  }

  return body;
}

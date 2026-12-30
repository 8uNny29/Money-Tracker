import { useContext, type PropsWithChildren, type ReactNode } from 'react';
import {
  KeyboardAvoidingView as RNKeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type ScrollViewProps,
  type ViewProps,
} from 'react-native';
import {
  KeyboardAwareScrollView,
  KeyboardAvoidingView as KCKeyboardAvoidingView,
} from 'react-native-keyboard-controller';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { HeaderHeightContext } from '@react-navigation/elements';
import { layout } from './tokens';

type ScreenProps = PropsWithChildren<ViewProps> & {
  scroll?: boolean;
  scrollProps?: ScrollViewProps;
  edges?: Edge[];
  keyboardAvoiding?: boolean;
  fab?: ReactNode;
  /** Sticky bottom bar (e.g. BottomActionBar) in the thumb zone. */
  footer?: ReactNode;
  className?: string;
};

function KeyboardWrapper({ children }: PropsWithChildren) {
  // Header height only exists inside a stack screen with a visible header;
  // on tab screens it is undefined so the offset falls back to 0.
  const headerHeight = useContext(HeaderHeightContext) ?? 0;

  if (Platform.OS === 'web') {
    return (
      <RNKeyboardAvoidingView behavior="padding" className="flex-1">
        {children}
      </RNKeyboardAvoidingView>
    );
  }

  // react-native-keyboard-controller tracks real keyboard frames on both iOS
  // and Android (including edge-to-edge), so the content is pushed up instead
  // of relying on window resize heuristics.
  return (
    <KCKeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={{ flex: 1 }}
    >
      {children}
    </KCKeyboardAvoidingView>
  );
}

export function Screen({
  children,
  scroll = false,
  scrollProps,
  edges = ['top'],
  keyboardAvoiding = false,
  fab,
  footer,
  className = '',
  ...props
}: ScreenProps) {
  const containerClass = `flex-1 bg-canvas-light dark:bg-canvas-dark ${className}`;
  const scrollContentStyle = [
    { flexGrow: 1, padding: layout.gutter },
    scrollProps?.contentContainerStyle,
  ];

  const content = scroll ? (
    keyboardAvoiding && Platform.OS !== 'web' && !footer ? (
      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bottomOffset={24}
        {...scrollProps}
        contentContainerStyle={scrollContentStyle}
      >
        {children}
      </KeyboardAwareScrollView>
    ) : (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        {...scrollProps}
        contentContainerStyle={scrollContentStyle}
      >
        {children}
      </ScrollView>
    )
  ) : (
    <View className="flex-1">{children}</View>
  );

  const body = (
    <SafeAreaView edges={edges} className={containerClass} {...props}>
      {content}
      {footer}
      {fab}
    </SafeAreaView>
  );

  // Scrollable screens without a footer get keyboard avoidance from
  // KeyboardAwareScrollView. With a sticky footer the whole body (content +
  // footer) is pushed above the keyboard so the primary action stays visible.
  if (keyboardAvoiding && (!scroll || footer)) {
    return <KeyboardWrapper>{body}</KeyboardWrapper>;
  }

  return body;
}

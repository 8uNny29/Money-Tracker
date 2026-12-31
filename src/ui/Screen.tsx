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
  /**
   * Sticky bottom bar (e.g. BottomActionBar) in the thumb zone. Must be
   * keyboard-aware itself; it owns the bottom safe area.
   */
  footer?: ReactNode;
  className?: string;
};

/** Height of the sticky footer plus breathing room, used to keep focused
 * inputs and the last content item scrollable above it. */
const FOOTER_SCROLL_SPACE = 88;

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
  // The footer owns the bottom safe area; keeping the edge here would add the
  // inset twice (and leave a gap under the footer).
  const safeEdges = footer ? edges.filter((edge) => edge !== 'bottom') : edges;

  const content = scroll ? (
    keyboardAvoiding && Platform.OS !== 'web' ? (
      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bottomOffset={footer ? FOOTER_SCROLL_SPACE : 24}
        extraKeyboardSpace={footer ? FOOTER_SCROLL_SPACE : 0}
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
    <SafeAreaView edges={safeEdges} className={containerClass} {...props}>
      {content}
      {footer}
      {fab}
    </SafeAreaView>
  );

  // Non-scrollable screens still need a keyboard wrapper; scrollable ones get
  // avoidance from KeyboardAwareScrollView and the footer tracks the keyboard
  // itself (wrapping the whole body would double the keyboard padding).
  if (keyboardAvoiding && !scroll) {
    return <KeyboardWrapper>{body}</KeyboardWrapper>;
  }

  return body;
}

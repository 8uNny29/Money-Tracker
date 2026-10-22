import type { PropsWithChildren } from 'react';
import { ScrollView, View, KeyboardAvoidingView, Platform, type ScrollViewProps, type ViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

type ScreenProps = PropsWithChildren<ViewProps> & {
  scroll?: boolean;
  scrollProps?: ScrollViewProps;
  edges?: Edge[];
  keyboardAvoiding?: boolean;
};

export function Screen({ children, scroll = false, scrollProps, edges = ['top'], keyboardAvoiding = false, className = '', style, ...props }: ScreenProps) {
  const container = `flex-1 bg-background-light dark:bg-background-dark ${className}`;
  
  if (scroll) {
    const content = (
      <SafeAreaView edges={edges} className={container} style={style} {...props}>
        <ScrollView 
          contentContainerStyle={{ flexGrow: 1 }} 
          keyboardShouldPersistTaps="handled"
          {...scrollProps}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );

    if (keyboardAvoiding) {
      return (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          {content}
        </KeyboardAvoidingView>
      );
    }

    return content;
  }
  
  return (
    <SafeAreaView edges={edges} className={container} style={style} {...props}>
      {children}
    </SafeAreaView>
  );
}
import type { PropsWithChildren } from 'react';
import { ScrollView, View, type ScrollViewProps, type ViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

type ScreenProps = PropsWithChildren<ViewProps> & {
  scroll?: boolean;
  scrollProps?: ScrollViewProps;
  edges?: Edge[];
};

export function Screen({ children, scroll = false, scrollProps, edges = ['top'], className = '', style, ...props }: ScreenProps) {
  const container = `flex-1 bg-gray-50 dark:bg-gray-900 ${className}`;
  if (scroll) {
    return (
      <SafeAreaView edges={edges} className={container} style={style} {...props}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} {...scrollProps}>
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView edges={edges} className={container} style={style} {...props}>
      {children}
    </SafeAreaView>
  );
}
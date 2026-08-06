import type { PropsWithChildren } from 'react';
import { ScrollView, View, type ScrollViewProps, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ScreenProps = PropsWithChildren<ViewProps> & {
  scroll?: boolean;
  scrollProps?: ScrollViewProps;
};

export function Screen({ children, scroll = false, scrollProps, className = '', style, ...props }: ScreenProps) {
  const container = `flex-1 bg-gray-50 dark:bg-gray-900 ${className}`;
  if (scroll) {
    return (
      <SafeAreaView edges={['top']} className={container} style={style} {...props}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} {...scrollProps}>
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView edges={['top']} className={container} style={style} {...props}>
      {children}
    </SafeAreaView>
  );
}
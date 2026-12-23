import { useState } from 'react';
import { TextInput, useColorScheme, View, type TextInputProps } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppText } from './AppText';
import { darkPalette, palette } from './tokens';

type InputProps = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
  className?: string;
};

export function Input({
  label,
  hint,
  error,
  icon,
  className = '',
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const [focused, setFocused] = useState(false);
  const colorScheme = useColorScheme();
  const colors = colorScheme === 'dark' ? darkPalette : palette;

  return (
    <View className={`mb-4 ${className}`}>
      {label && (
        <AppText variant="caption" className="mb-2 font-medium">
          {label}
        </AppText>
      )}
      <View
        className={`min-h-[48px] flex-row items-center border-2 rounded-control px-4 bg-surfaceAlt-light dark:bg-surfaceAlt-dark ${
          error
            ? 'border-danger-light dark:border-danger-dark'
            : focused
              ? 'border-accent-light dark:border-accent-dark'
              : 'border-transparent'
        }`}
      >
        {icon && (
          <Feather name={icon} size={18} color={colors.muted} style={{ marginRight: 10 }} />
        )}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          className="flex-1 min-h-[44px] py-3 text-ink-light dark:text-ink-dark text-base"
          {...props}
        />
      </View>
      {hint && !error && (
        <AppText variant="caption" tone="muted" className="mt-1">
          {hint}
        </AppText>
      )}
      {error && (
        <AppText variant="caption" tone="danger" className="mt-1">
          {error}
        </AppText>
      )}
    </View>
  );
}

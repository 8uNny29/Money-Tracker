import { useState } from 'react';
import {
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
} from 'react-native';
import { AppText } from './AppText';
import { useThemeColors } from './useThemeColors';
import { formatAmountInput, toAmountDigits } from '../lib/money';

type AmountInputProps = Omit<TextInputProps, 'value' | 'onChangeText' | 'onChange'> & {
  value: string;
  onChange: (digits: string) => void;
  label?: string;
  hint?: string;
  error?: string;
  variant?: 'field' | 'hero';
  className?: string;
};

const HERO_TEXT_STYLE: StyleProp<TextStyle> = {
  fontSize: 36,
  lineHeight: 44,
  fontWeight: '800',
  fontVariant: ['tabular-nums'],
};

/**
 * Nominal input that groups thousands as the user types: '10000' -> '10.000'.
 * `value` is always raw digits; display is derived.
 */
export function AmountInput({
  value,
  onChange,
  label,
  hint,
  error,
  variant = 'field',
  className = '',
  onFocus,
  onBlur,
  ...props
}: AmountInputProps) {
  const [focused, setFocused] = useState(false);
  const colors = useThemeColors();
  const display = formatAmountInput(toAmountDigits(value));

  const handleChange = (text: string) => {
    onChange(toAmountDigits(text));
  };

  if (variant === 'hero') {
    return (
      <View className={className}>
        {label && (
          <AppText variant="caption" tone="heroMuted">
            {label}
          </AppText>
        )}
        <View className="flex-row items-center mt-1 min-w-0">
          <AppText tone="heroMuted" className="text-2xl font-bold mr-2">
            Rp
          </AppText>
          <TextInput
            accessibilityLabel={label}
            value={display}
            onChangeText={handleChange}
            keyboardType="numeric"
            inputMode="numeric"
            placeholder="0"
            placeholderTextColor={colors.heroMuted}
            selectionColor={colors.heroAccent}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            style={[HERO_TEXT_STYLE, { minWidth: 0 }]}
            className="flex-1 min-w-0 py-1 text-hero-ink-light dark:text-hero-ink-dark"
            {...props}
          />
        </View>
        {error ? (
          <AppText variant="caption" tone="heroDanger" className="mt-1">
            {error}
          </AppText>
        ) : hint ? (
          <AppText variant="caption" tone="heroMuted" className="mt-1">
            {hint}
          </AppText>
        ) : null}
      </View>
    );
  }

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
        <AppText variant="body" tone="muted" className="mr-2">
          Rp
        </AppText>
        <TextInput
          accessibilityLabel={label}
          value={display}
          onChangeText={handleChange}
          keyboardType="numeric"
          inputMode="numeric"
          placeholder="0"
          placeholderTextColor={colors.muted}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          className="flex-1 min-w-0 min-h-[44px] py-3 text-ink-light dark:text-ink-dark text-base"
          style={{ fontVariant: ['tabular-nums'], minWidth: 0 }}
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

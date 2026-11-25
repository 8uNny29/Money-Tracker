import { TextInput, View, type TextInputProps } from 'react-native';
import { AppText } from './AppText';

type InputProps = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
};

export function Input({ label, hint, error, className = '', ...props }: InputProps) {
  return (
    <View className={`mb-4 ${className}`}>
      {label && (
        <AppText variant="caption" className="mb-2 font-medium">
          {label}
        </AppText>
      )}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#9CA3AF"
        className={`min-h-[44px] border rounded-control px-4 py-3 bg-surface-light dark:bg-surface-dark text-ink-light dark:text-ink-dark ${
          error
            ? 'border-danger-light dark:border-danger-dark'
            : 'border-hairline-light dark:border-hairline-dark'
        }`}
        {...props}
      />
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

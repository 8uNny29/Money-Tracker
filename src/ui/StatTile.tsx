import { View } from 'react-native';
import { AppText } from './AppText';

type StatTileProps = {
  label: string;
  value: string;
  hint?: string;
  delta?: string;
  deltaTone?: 'success' | 'danger' | 'muted';
  tone?: 'default' | 'success' | 'danger';
  money?: boolean;
  className?: string;
};

export function StatTile({
  label,
  value,
  hint,
  delta,
  deltaTone = 'muted',
  tone = 'default',
  money = false,
  className = '',
}: StatTileProps) {
  return (
    <View
      className={`flex-1 rounded-card bg-surface-light dark:bg-surface-dark border border-hairline-light dark:border-hairline-dark px-card py-3 ${className}`}
    >
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText
        variant="headline"
        tone={tone}
        money={money}
        className="mt-0.5"
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </AppText>
      {delta ? (
        <AppText variant="caption" tone={deltaTone} money className="mt-1">
          {delta}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="muted" className="mt-1" numberOfLines={1}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

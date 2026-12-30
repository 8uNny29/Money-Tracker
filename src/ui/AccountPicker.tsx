import { View } from 'react-native';
import { formatMoney } from '../lib/money';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';
import type { Account } from '../db/types';

type AccountPickerProps = {
  accounts: Account[];
  value: string | null;
  onChange: (accountId: string) => void;
  excludeId?: string | null;
  label?: string;
  layout?: 'list' | 'chips';
};

export function AccountPicker({
  accounts,
  value,
  onChange,
  excludeId,
  label = 'Akun',
  layout = 'list',
}: AccountPickerProps) {
  const options = accounts.filter((account) => account.id !== excludeId);

  if (layout === 'chips') {
    return (
      <View className="mb-4">
        <AppText variant="caption" className="mb-2 font-medium">
          {label}
        </AppText>
        {options.length === 0 ? (
          <AppText variant="caption" tone="muted">
            Belum ada akun yang bisa dipilih.
          </AppText>
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {options.map((account) => {
              const active = account.id === value;
              return (
                <PressableScale
                  key={account.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${account.name}, saldo ${formatMoney(account.balance)}`}
                  haptic="selection"
                  scaleTo={0.96}
                  onPress={() => onChange(account.id)}
                  className={`min-h-[44px] flex-row items-center rounded-chip border px-3 py-2 ${
                    active
                      ? 'border-accent-light dark:border-accent-dark bg-accent-light dark:bg-accent-dark'
                      : 'border-hairline-light dark:border-hairline-dark bg-surface-light dark:bg-surface-dark'
                  }`}
                >
                  <View
                    className="w-5 h-5 rounded-full mr-2"
                    style={{ backgroundColor: account.color }}
                  />
                  <AppText
                    variant="caption"
                    tone={active ? 'inverse' : 'default'}
                    className={active ? 'font-semibold' : ''}
                    numberOfLines={1}
                  >
                    {account.name}
                  </AppText>
                </PressableScale>
              );
            })}
          </View>
        )}
      </View>
    );
  }

  return (
    <View className="mb-4">
      <AppText variant="caption" className="mb-2 font-medium">
        {label}
      </AppText>
      {options.length === 0 ? (
        <AppText variant="caption" tone="muted">
          Belum ada akun yang bisa dipilih.
        </AppText>
      ) : (
        <View className="gap-2">
          {options.map((account) => {
            const active = account.id === value;
            return (
              <PressableScale
                key={account.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${account.name}, saldo ${formatMoney(account.balance)}`}
                haptic="selection"
                scaleTo={0.98}
                onPress={() => onChange(account.id)}
                className={`min-h-[52px] flex-row items-center justify-between rounded-control border-2 px-3 py-2 ${
                  active
                    ? 'border-accent-light dark:border-accent-dark bg-accent-soft-light dark:bg-accent-soft-dark'
                    : 'border-hairline-light dark:border-hairline-dark bg-surface-light dark:bg-surface-dark'
                }`}
              >
                <View className="flex-row items-center flex-1">
                  <View
                    className="w-8 h-8 rounded-full mr-3"
                    style={{ backgroundColor: account.color }}
                  />
                  <AppText variant="body" numberOfLines={1} className="flex-1 font-medium">
                    {account.name}
                  </AppText>
                </View>
                <AppText variant="caption" tone="muted" money>
                  {formatMoney(account.balance)}
                </AppText>
              </PressableScale>
            );
          })}
        </View>
      )}
    </View>
  );
}

import { Pressable, View } from 'react-native';
import { AppText } from './AppText';
import type { Account } from '../db/types';
import { formatMoney } from '../lib/money';

type AccountPickerProps = {
  accounts: Account[];
  value: string | null;
  onChange: (accountId: string) => void;
  excludeId?: string | null;
  label?: string;
};

export function AccountPicker({
  accounts,
  value,
  onChange,
  excludeId,
  label = 'Akun',
}: AccountPickerProps) {
  const options = accounts.filter((account) => account.id !== excludeId);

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
              <Pressable
                key={account.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${account.name}, saldo ${formatMoney(account.balance)}`}
                onPress={() => onChange(account.id)}
                className={`min-h-[44px] flex-row items-center justify-between rounded-control border px-3 py-2 ${
                  active
                    ? 'border-accent-light dark:border-accent-dark bg-accent-soft-light dark:bg-accent-soft-dark'
                    : 'border-hairline-light dark:border-hairline-dark'
                }`}
              >
                <View className="flex-row items-center flex-1">
                  <View
                    className="w-3 h-3 rounded-full mr-3"
                    style={{ backgroundColor: account.color }}
                  />
                  <AppText variant="body" numberOfLines={1} className="flex-1">
                    {account.name}
                  </AppText>
                </View>
                <AppText variant="caption" tone="muted" money>
                  {formatMoney(account.balance)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

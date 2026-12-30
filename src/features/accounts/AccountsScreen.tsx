import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useServices } from '@/src/data/services-context';
import { useAsyncData, useReloadOnFocus } from '@/src/data/hooks';
import { formatMoney } from '@/src/lib/money';
import type { Account } from '@/src/db/types';
import {
  AppText,
  Badge,
  BottomActionBar,
  Button,
  DataState,
  HeroCard,
  ListGroup,
  PressableScale,
  Screen,
  SectionHeader,
  layout,
  onColor,
  useThemeColors,
} from '@/src/ui';
import { ACCOUNT_TYPE_LABEL } from './constants';

export default function AccountsScreen() {
  const services = useServices();
  const router = useRouter();
  const colors = useThemeColors();

  const { data, loading, error, reload } = useAsyncData<Account[]>(
    () => services.accounts.list(),
    [],
    [services]
  );

  useReloadOnFocus(reload);

  const total = data.reduce((sum, account) => sum + account.balance, 0);

  return (
    <Screen
      scroll
      edges={[]}
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: layout.bottomInset.form } }}
      footer={
        <BottomActionBar>
          <Button
            title="Transfer"
            variant="secondary"
            onPress={() => router.push({ pathname: '/record', params: { mode: 'transfer' } })}
            disabled={data.length < 2}
            className="flex-1"
          />
          <Button
            title="Tambah akun"
            onPress={() => router.push('/accounts/create')}
            className="flex-1"
          />
        </BottomActionBar>
      }
    >
      <View className="mb-4">
        <HeroCard>
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-3">
              <AppText variant="caption" tone="heroMuted">
                Total saldo
              </AppText>
              <AppText variant="display" tone="hero" money className="mt-1" numberOfLines={1}>
                {formatMoney(total)}
              </AppText>
              <AppText variant="caption" tone="heroMuted" className="mt-2">
                {data.length} akun terdaftar
              </AppText>
            </View>
            <View className="w-10 h-10 rounded-full items-center justify-center bg-hero-line-light dark:bg-hero-line-dark">
              <Feather name="credit-card" size={18} color={colors.heroInk} />
            </View>
          </View>
        </HeroCard>
      </View>

      <DataState
        loading={loading}
        error={error}
        empty={data.length === 0}
        onRetry={reload}
        emptyTitle="Belum ada akun"
        emptyHint="Tambahkan dompet, rekening bank, atau e-wallet untuk mulai mencatat."
        emptyActionLabel="Tambah akun"
        onEmptyAction={() => router.push('/accounts/create')}
      >
        <SectionHeader title="Daftar akun" hint="Ketuk akun untuk mengubah atau menghapus." />
        <ListGroup>
          {data.map((account, index) => (
            <PressableScale
              key={account.id}
              accessibilityRole="button"
              accessibilityLabel={`Ubah akun ${account.name}`}
              haptic="light"
              scaleTo={0.985}
              onPress={() =>
                router.push({ pathname: '/accounts/edit', params: { id: account.id } })
              }
              className={`flex-row items-center px-card py-3 min-h-[64px] ${
                index > 0 ? 'border-t border-hairline-light dark:border-hairline-dark' : ''
              }`}
            >
              <View
                className="w-10 h-10 rounded-full mr-3 items-center justify-center"
                style={{ backgroundColor: account.color }}
              >
                <Feather name="briefcase" size={16} color={onColor} />
              </View>
              <View className="flex-1 pr-2">
                <View className="flex-row items-center gap-2 flex-wrap">
                  <AppText variant="body" className="font-medium" numberOfLines={1}>
                    {account.name}
                  </AppText>
                  {!account.includeInNetWorth && (
                    <Badge label="Di luar net worth" tone="neutral" />
                  )}
                </View>
                <AppText variant="caption" tone="muted" className="mt-0.5">
                  {ACCOUNT_TYPE_LABEL[account.type]}
                </AppText>
              </View>
              <AppText
                variant="body"
                money
                className="font-semibold shrink-0 text-right"
                numberOfLines={1}
              >
                {formatMoney(account.balance)}
              </AppText>
              <Feather
                name="chevron-right"
                size={18}
                color={colors.muted}
                style={{ marginLeft: 6 }}
              />
            </PressableScale>
          ))}
        </ListGroup>
      </DataState>
    </Screen>
  );
}

import { useRouter, type Href } from 'expo-router';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppText, ListGroup, ListRow, PageHeader, Screen, SectionHeader, useThemeColors } from '@/src/ui';

type HubItem = {
  key: string;
  title: string;
  hint: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  route: Href;
};

const FINANCE: HubItem[] = [
  {
    key: 'debts',
    title: 'Utang & Piutang',
    hint: 'Catat pinjaman, cicilan, dan piutang',
    icon: 'repeat',
    route: '/debts',
  },
  {
    key: 'targets',
    title: 'Target tabungan',
    hint: 'Dana darurat, pembelian, investasi',
    icon: 'target',
    route: '/targets',
  },
  {
    key: 'categories',
    title: 'Kategori',
    hint: 'Atur sub-kategori kebutuhan dan keinginan',
    icon: 'list',
    route: '/categories',
  },
];

const DATA: HubItem[] = [
  {
    key: 'export',
    title: 'Ekspor & cadangan',
    hint: 'CSV, laporan PDF, backup JSON',
    icon: 'download',
    route: '/export',
  },
];

function HubGroup({ items }: { items: HubItem[] }) {
  const router = useRouter();
  const colors = useThemeColors();

  return (
    <ListGroup>
      {items.map((item, index) => (
        <ListRow
          key={item.key}
          title={item.title}
          subtitle={item.hint}
          icon={item.icon}
          divider={index < items.length - 1}
          onPress={() => router.push(item.route)}
          trailing={<Feather name="chevron-right" size={20} color={colors.muted} />}
        />
      ))}
    </ListGroup>
  );
}

export default function MoreScreen() {
  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 32 } }}>
      <PageHeader title="Lainnya" />

      <SectionHeader title="Keuangan" />
      <View className="mb-5">
        <HubGroup items={FINANCE} />
      </View>

      <SectionHeader title="Data" />
      <HubGroup items={DATA} />

      <AppText variant="caption" tone="muted" className="mt-4 px-1">
        Semua data tersimpan lokal di perangkat ini.
      </AppText>
    </Screen>
  );
}

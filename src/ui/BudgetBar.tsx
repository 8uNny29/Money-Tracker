import { View } from 'react-native';
import type { BudgetStatus } from '../db/types';
import { formatMoney } from '../lib/money';
import { AppText } from './AppText';
import { Badge } from './Badge';
import { ProgressBar } from './ProgressBar';

const STATUS_LABEL: Record<BudgetStatus, string> = {
  safe: 'Aman',
  warning: 'Waspada',
  over: 'Over-budget',
};

const STATUS_TONE: Record<BudgetStatus, 'success' | 'warning' | 'danger'> = {
  safe: 'success',
  warning: 'warning',
  over: 'danger',
};

type BudgetBarProps = {
  label: string;
  actual: number;
  limit: number;
  percent: number;
  status: BudgetStatus;
  compact?: boolean;
};

export function BudgetBar({ label, actual, limit, percent, status, compact = false }: BudgetBarProps) {
  const remaining = limit - actual;
  const progress = Math.min(Math.max(percent, 0), 100);

  return (
    <View>
      <View className="flex-row items-center justify-between mb-1.5">
        <AppText variant="body" className="font-medium flex-1 pr-2" numberOfLines={1}>
          {label}
        </AppText>
        <View className="flex-row items-center gap-2">
          <AppText variant="caption" tone="muted" money>
            {Math.round(percent)}%
          </AppText>
          <Badge label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} />
        </View>
      </View>
      <ProgressBar progress={progress} tone={STATUS_TONE[status]} />
      {!compact && (
        <View className="flex-row justify-between mt-1.5">
          <AppText variant="caption" tone="muted" money>
            {formatMoney(actual)} / {formatMoney(limit)}
          </AppText>
          <AppText
            variant="caption"
            tone={remaining >= 0 ? 'muted' : 'danger'}
            money
          >
            {remaining >= 0 ? `Sisa ${formatMoney(remaining)}` : `Defisit ${formatMoney(Math.abs(remaining))}`}
          </AppText>
        </View>
      )}
    </View>
  );
}

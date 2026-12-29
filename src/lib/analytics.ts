export type MonthlyPoint = {
  /** First day of the month, ISO `YYYY-MM-DD`. */
  start: string;
  year: number;
  month: number;
  income: number;
  expense: number;
  debtPayment: number;
};

export type MonthlyTrendPoint = MonthlyPoint & {
  net: number;
  savingsRate: number;
};

export type MomDelta = {
  current: number;
  previous: number;
  diff: number;
  percent: number | null;
  direction: 'up' | 'down' | 'flat';
};

export function calculateMomDelta(current: number, previous: number): MomDelta {
  const diff = current - previous;
  const percent = previous === 0 ? null : (diff / Math.abs(previous)) * 100;
  let direction: MomDelta['direction'] = 'flat';
  if (diff > 0.0001) direction = 'up';
  else if (diff < -0.0001) direction = 'down';
  return { current, previous, diff, percent, direction };
}

export function buildMonthlyTrend(series: MonthlyPoint[]): MonthlyTrendPoint[] {
  return series.map((point) => ({
    ...point,
    net: point.income - point.expense,
    savingsRate: point.income > 0 ? ((point.income - point.expense) / point.income) * 100 : 0,
  }));
}

export type ForecastInput = {
  liquidBalance: number;
  avgDailyExpense: number;
  daysRemaining: number;
  remainingIncome: number;
  remainingExpense: number;
};

export type ForecastResult = {
  currentLiquid: number;
  projectedExpense: number;
  projectedIncome: number;
  projectedBalance: number;
  netChange: number;
};

/**
 * Simple end-of-month liquid balance projection:
 * current liquid + remaining recurring income - (average daily expense * remaining days)
 * - remaining recurring expense.
 */
export function calculateForecast(input: ForecastInput): ForecastResult {
  const currentLiquid = Number.isFinite(input.liquidBalance) ? input.liquidBalance : 0;
  const daily = Number.isFinite(input.avgDailyExpense) ? Math.max(input.avgDailyExpense, 0) : 0;
  const days = Math.max(0, Math.round(input.daysRemaining));
  const remainingIncome = Math.max(input.remainingIncome ?? 0, 0);
  const remainingExpense = Math.max(input.remainingExpense ?? 0, 0);

  const projectedExpense = daily * days + remainingExpense;
  const projectedIncome = remainingIncome;
  const netChange = projectedIncome - projectedExpense;

  return {
    currentLiquid,
    projectedExpense,
    projectedIncome,
    projectedBalance: currentLiquid + netChange,
    netChange,
  };
}

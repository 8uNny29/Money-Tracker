export type MetricStatus = 'good' | 'warning' | 'critical';
export type HealthStatus = 'healthy' | 'warning' | 'critical';

export function calculateSavingsRate(totalIncome: number, totalExpense: number): number {
  if (totalIncome <= 0) return 0;
  return ((totalIncome - totalExpense) / totalIncome) * 100;
}

export function savingsRateStatus(rate: number): MetricStatus {
  if (rate >= 20) return 'good';
  if (rate >= 10) return 'warning';
  return 'critical';
}

export function calculateEmergencyRunway(liquidBalance: number, monthlyExpense: number): number {
  if (monthlyExpense <= 0) return 0;
  return liquidBalance / monthlyExpense;
}

export function emergencyRunwayStatus(months: number): MetricStatus {
  if (months >= 6) return 'good';
  if (months >= 3) return 'warning';
  return 'critical';
}

export function calculateDebtServiceRatio(monthlyDebtPayment: number, totalIncome: number): number {
  if (totalIncome <= 0) return 0;
  return (monthlyDebtPayment / totalIncome) * 100;
}

export function debtServiceRatioStatus(ratio: number): MetricStatus {
  if (ratio <= 30) return 'good';
  if (ratio <= 40) return 'warning';
  return 'critical';
}

export function calculateOverallHealthStatus(
  savings: MetricStatus,
  runway: MetricStatus,
  debtRatio: MetricStatus,
  runwayMonths: number,
  debtRatioPercent: number
): HealthStatus {
  if (debtRatioPercent > 40 || runwayMonths < 1) return 'critical';

  const metrics = [savings, runway, debtRatio];
  const goodCount = metrics.filter((status) => status === 'good').length;
  const warningCount = metrics.filter((status) => status === 'warning').length;

  if (goodCount >= 2) return 'healthy';
  if (warningCount >= 2) return 'warning';
  return 'critical';
}

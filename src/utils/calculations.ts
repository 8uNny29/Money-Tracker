// Financial Health Calculation Utilities

interface MonthlyMetrics {
  totalIncome: number;
  totalExpense: number;
  savingsRate: number;
}

export function calculateSavingsRate(totalIncome: number, totalExpense: number): number {
  if (totalIncome === 0) return 0;
  return ((totalIncome - totalExpense) / totalIncome) * 100;
}

export function getSavingsRateStatus(rate: number): 'good' | 'warning' | 'critical' {
  if (rate >= 20) return 'good';
  if (rate >= 10) return 'warning';
  return 'critical';
}

export function calculateEmergencyRunway(liquidBalance: number, avgMonthlyExpense: number): number {
  if (avgMonthlyExpense === 0) return 0;
  return liquidBalance / avgMonthlyExpense;
}

export function getEmergencyRunwayStatus(months: number): 'good' | 'warning' | 'critical' {
  if (months >= 6) return 'good';
  if (months >= 3) return 'warning';
  return 'critical';
}

export function calculateDebtServiceRatio(monthlyDebtPayment: number, totalIncome: number): number {
  if (totalIncome === 0) return 0;
  return (monthlyDebtPayment / totalIncome) * 100;
}

export function getDebtServiceRatioStatus(ratio: number): 'good' | 'warning' | 'critical' {
  if (ratio <= 30) return 'good';
  if (ratio <= 40) return 'warning';
  return 'critical';
}

export type HealthStatus = 'healthy' | 'warning' | 'critical';

export function calculateOverallHealthStatus(
  savingsRateStatus: 'good' | 'warning' | 'critical',
  emergencyRunwayStatus: 'good' | 'warning' | 'critical',
  debtRatioStatus: 'good' | 'warning' | 'critical',
  emergencyRunwayMonths: number,
  debtRatio: number
): HealthStatus {
  // Critical conditions
  if (debtRatio > 40 || emergencyRunwayMonths < 1) {
    return 'critical';
  }
  
  // Count good metrics
  const goodCount = [savingsRateStatus, emergencyRunwayStatus, debtRatioStatus]
    .filter(s => s === 'good').length;
  
  const warningCount = [savingsRateStatus, emergencyRunwayStatus, debtRatioStatus]
    .filter(s => s === 'warning').length;
  
  if (goodCount >= 2) return 'healthy';
  if (warningCount >= 2) return 'warning';
  
  return 'critical';
}

// Budget Allocation Calculator (50/30/20 Rule)
export interface BudgetAllocation {
  needs: number;      // 50%
  wants: number;      // 30%
  savings: number;    // 20%
}

export function calculateBudgetAllocation(
  totalIncome: number,
  needsPercent: number = 50,
  wantsPercent: number = 30,
  savingsPercent: number = 20
): BudgetAllocation {
  return {
    needs: (totalIncome * needsPercent) / 100,
    wants: (totalIncome * wantsPercent) / 100,
    savings: (totalIncome * savingsPercent) / 100,
  };
}

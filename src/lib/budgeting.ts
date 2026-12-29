import type { Bucket, BudgetStatus } from '../db/types';

export type BudgetVariance = {
  limit: number;
  actual: number;
  remaining: number;
  percent: number;
  status: BudgetStatus;
};

/** Waspada at >= 80%, over-budget above 100%. */
export function calculateBudgetStatus(limitAmount: number, actualAmount: number): BudgetVariance {
  const limit = Number.isFinite(limitAmount) ? Math.max(limitAmount, 0) : 0;
  const actual = Number.isFinite(actualAmount) ? Math.max(actualAmount, 0) : 0;
  const remaining = limit - actual;
  const percent = limit > 0 ? (actual / limit) * 100 : actual > 0 ? 100 : 0;

  let status: BudgetStatus = 'safe';
  if (percent > 100) status = 'over';
  else if (percent >= 80) status = 'warning';

  return { limit, actual, remaining, percent, status };
}

export type BudgetWithActual = {
  id: string;
  label: string;
  categoryId: string | null;
  bucket: Bucket | null;
  limitAmount: number;
  actualAmount: number;
  variance: BudgetVariance;
};

export type BudgetVarianceInput = {
  id: string;
  categoryId: string | null;
  bucket: Bucket | null;
  limitAmount: number;
};

export type ActualByCategory = Map<string, number> | Record<string, number>;

function lookup(source: ActualByCategory, key: string): number {
  if (source instanceof Map) return source.get(key) ?? 0;
  return source[key] ?? 0;
}

/**
 * Joins budget limits with actual spending. Category budgets use the
 * category's real spend; group budgets use the bucket total.
 */
export function buildBudgetVariance(
  budgets: BudgetVarianceInput[],
  actualByCategory: ActualByCategory,
  actualByBucket: Record<Bucket, number>,
  categoryNames: Map<string, string>
): BudgetWithActual[] {
  return budgets
    .map((budget) => {
      const isCategory = budget.categoryId !== null;
      const actualAmount = isCategory
        ? lookup(actualByCategory, budget.categoryId as string)
        : actualByBucket[budget.bucket ?? 'needs'] ?? 0;
      const label = isCategory
        ? categoryNames.get(budget.categoryId as string) ?? 'Kategori'
        : budget.bucket === 'wants'
          ? 'Keinginan'
          : 'Kebutuhan';
      return {
        id: budget.id,
        label,
        categoryId: budget.categoryId,
        bucket: budget.bucket,
        limitAmount: budget.limitAmount,
        actualAmount,
        variance: calculateBudgetStatus(budget.limitAmount, actualAmount),
      };
    })
    .sort((a, b) => b.variance.percent - a.variance.percent);
}

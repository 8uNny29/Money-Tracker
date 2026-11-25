import type { Bucket } from '../db/types';

export type SubCategoryTotal = {
  id: string;
  name: string;
  bucket: Bucket;
  total: number;
};

export type BucketBreakdown = {
  needs: SubCategoryTotal[];
  wants: SubCategoryTotal[];
  needsTotal: number;
  wantsTotal: number;
  savings: number;
  uncategorized: number;
  grandTotal: number;
};

export type BreakdownExpense = {
  amount: number;
  categoryId: string | null;
  bucket: Bucket | null;
  categoryName: string | null;
};

export type BreakdownCategory = {
  id: string;
  name: string;
  bucket: Bucket | null;
};

export function buildBreakdown(
  expenses: BreakdownExpense[],
  categories: BreakdownCategory[],
  income: number
): BucketBreakdown {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const byName = new Map(
    categories.map((category) => [category.name.trim().toLowerCase(), category])
  );

  const needs: SubCategoryTotal[] = [];
  const wants: SubCategoryTotal[] = [];
  const index = new Map<string, SubCategoryTotal>();
  let uncategorized = 0;

  const addTo = (category: BreakdownCategory, bucket: Bucket, amount: number) => {
    const key = `${bucket}:${category.id}`;
    let entry = index.get(key);
    if (!entry) {
      entry = {
        id: category.id,
        name: category.name,
        bucket,
        total: 0,
      };
      index.set(key, entry);
      (bucket === 'needs' ? needs : wants).push(entry);
    }
    entry.total += amount;
  };

  for (const expense of expenses) {
    const category = expense.categoryId
      ? byId.get(expense.categoryId)
      : expense.categoryName
        ? byName.get(expense.categoryName.trim().toLowerCase())
        : undefined;

    if (category) {
      // The transaction bucket wins: a debt payment can override the
      // category default (for example a "wants" debt paid from a "needs" label).
      const bucket = expense.bucket ?? category.bucket;
      if (bucket) {
        addTo(category, bucket, expense.amount);
      } else {
        uncategorized += expense.amount;
      }
      continue;
    }

    if (expense.bucket) {
      addTo(
        {
          id: `debt-${expense.bucket}`,
          name: expense.categoryName || 'Bayar Utang',
          bucket: expense.bucket,
        },
        expense.bucket,
        expense.amount
      );
      continue;
    }

    uncategorized += expense.amount;
  }

  needs.sort((a, b) => b.total - a.total);
  wants.sort((a, b) => b.total - a.total);

  const needsTotal = needs.reduce((total, item) => total + item.total, 0);
  const wantsTotal = wants.reduce((total, item) => total + item.total, 0);
  const grandTotal = needsTotal + wantsTotal + uncategorized;

  return {
    needs,
    wants,
    needsTotal,
    wantsTotal,
    savings: income - grandTotal,
    uncategorized,
    grandTotal,
  };
}

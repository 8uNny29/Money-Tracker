// Perhitungan breakdown expense berdasarkan bucket Needs/Wants.
// Savings tidak punya bucket: diambil dari sisa income - expense bulan berjalan.

export type Bucket = 'needs' | 'wants';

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

type ExpenseLike = {
  amount: number;
  categoryId?: string | null;
  bucket?: string | null;
  category: string;
};

type CategoryLike = {
  id: string;
  name: string;
  bucket: Bucket;
};

export function buildBreakdown(
  expenses: ExpenseLike[],
  categories: CategoryLike[],
  income: number
): BucketBreakdown {
  const catById = new Map(categories.map((c) => [c.id, c]));
  const catByName = new Map(categories.map((c) => [c.name.trim().toLowerCase(), c]));

  const needs: SubCategoryTotal[] = [];
  const wants: SubCategoryTotal[] = [];
  const index = new Map<string, SubCategoryTotal>();
  let uncategorized = 0;

  const addTo = (cat: CategoryLike, amount: number) => {
    const key = `${cat.bucket}:${cat.id}`;
    let entry = index.get(key);
    if (!entry) {
      entry = { id: cat.id, name: cat.name, bucket: cat.bucket, total: 0 };
      index.set(key, entry);
      (cat.bucket === 'needs' ? needs : wants).push(entry);
    }
    entry.total += amount;
  };

  for (const tx of expenses) {
    // Prefer explicit categoryId
    if (tx.categoryId) {
      const cat = catById.get(tx.categoryId);
      if (cat) {
        addTo(cat, tx.amount);
        continue;
      }
    }

    // Fallback for legacy transactions: match by category name
    const matched = catByName.get(tx.category.trim().toLowerCase());
    if (matched) {
      addTo(matched, tx.amount);
      continue;
    }

    // Direct bucket match (e.g. debt payments with bucket 'needs' or 'wants')
    if (tx.bucket === 'needs' || tx.bucket === 'wants') {
      addTo({ id: `debt-${tx.bucket}`, name: tx.category || 'Bayar Utang', bucket: tx.bucket }, tx.amount);
      continue;
    }

    uncategorized += tx.amount;
  }

  needs.sort((a, b) => b.total - a.total);
  wants.sort((a, b) => b.total - a.total);

  const needsTotal = needs.reduce((s, c) => s + c.total, 0);
  const wantsTotal = wants.reduce((s, c) => s + c.total, 0);
  const expenseTotal = needsTotal + wantsTotal + uncategorized;
  const savings = income - expenseTotal;

  return {
    needs,
    wants,
    needsTotal,
    wantsTotal,
    savings,
    uncategorized,
    grandTotal: expenseTotal,
  };
}

import type { SQLiteDatabase } from 'expo-sqlite';
import { isPositiveMoney, roundMoney } from '../../lib/money';
import { buildBudgetVariance, type BudgetWithActual } from '../../lib/budgeting';
import { monthRangeFor } from '../../lib/date';
import type { Bucket, BudgetInput } from '../../db/types';
import { createBudgetRepository } from '../repositories/budgets';
import { createCategoryRepository } from '../repositories/categories';
import { DomainError } from './errors';

export interface BudgetStatusResult {
  budgets: BudgetWithActual[];
  totalLimit: number;
  totalActual: number;
  totalPercent: number;
}

export function createBudgetService(db: SQLiteDatabase) {
  const budgets = createBudgetRepository(db);
  const categories = createCategoryRepository(db);

  const validate = async (input: BudgetInput): Promise<BudgetInput> => {
    if (!isPositiveMoney(input.limitAmount)) {
      throw new DomainError('Pagu anggaran harus lebih dari nol.');
    }
    if (input.categoryId && input.bucket) {
      throw new DomainError('Pilih kategori atau kelompok, bukan keduanya.');
    }
    if (!input.categoryId && !input.bucket) {
      throw new DomainError('Pilih kategori atau kelompok anggaran.');
    }
    if (input.categoryId) {
      const all = await categories.list('expense');
      const exists = all.some((category) => category.id === input.categoryId);
      if (!exists) throw new DomainError('Kategori tidak ditemukan.');
    }
    return { ...input, limitAmount: roundMoney(input.limitAmount) };
  };

  const create = async (input: BudgetInput): Promise<string> => {
    const clean = await validate(input);
    const existing = await budgets.listByPeriod(clean.periodYear, clean.periodMonth);
    const duplicate = existing.find((budget) =>
      clean.categoryId
        ? budget.categoryId === clean.categoryId
        : budget.bucket === clean.bucket
    );
    if (duplicate) {
      throw new DomainError('Anggaran untuk kategori atau kelompok ini sudah ada di bulan tersebut.');
    }
    return budgets.insert(clean);
  };

  const update = async (id: string, input: BudgetInput): Promise<void> => {
    const clean = await validate(input);
    const existing = await budgets.listByPeriod(clean.periodYear, clean.periodMonth);
    const duplicate = existing.find(
      (budget) =>
        budget.id !== id &&
        (clean.categoryId
          ? budget.categoryId === clean.categoryId
          : budget.bucket === clean.bucket)
    );
    if (duplicate) {
      throw new DomainError('Anggaran untuk kategori atau kelompok ini sudah ada di bulan tersebut.');
    }
    await budgets.update(id, clean);
  };

  const remove = async (id: string): Promise<void> => {
    await budgets.remove(id);
  };

  /** Budgets for a period joined with real-time actual spending. */
  const getStatus = async (year: number, month: number): Promise<BudgetStatusResult> => {
    // `month` is 1-based (1..12); monthRangeFor expects a 0-based index.
    const range = monthRangeFor(year, month - 1);
    const start = range.start;
    const end = range.end;
    const [list, actualRows, categoryList] = await Promise.all([
      budgets.listByPeriod(year, month),
      budgets.actualExpenses(start, end),
      categories.list('expense'),
    ]);

    const actualByCategory = new Map<string, number>();
    const actualByBucket: Record<Bucket, number> = { needs: 0, wants: 0 };
    for (const row of actualRows) {
      if (row.categoryId) {
        actualByCategory.set(row.categoryId, (actualByCategory.get(row.categoryId) ?? 0) + row.amount);
      }
      if (row.bucket) {
        actualByBucket[row.bucket] += row.amount;
      }
    }

    const categoryNames = new Map(categoryList.map((category) => [category.id, category.name]));
    const joined = buildBudgetVariance(list, actualByCategory, actualByBucket, categoryNames);
    const totalLimit = joined.reduce((sum, item) => sum + item.limitAmount, 0);

    // Total actual counts each expense once: a category with its own budget is
    // not counted again inside its group budget.
    const budgetedCategories = new Set(
      list.filter((budget) => budget.categoryId).map((budget) => budget.categoryId as string)
    );
    const budgetedBuckets = new Set(
      list.filter((budget) => budget.bucket).map((budget) => budget.bucket as Bucket)
    );
    let totalActual = 0;
    for (const row of actualRows) {
      if (row.categoryId && budgetedCategories.has(row.categoryId)) {
        totalActual += row.amount;
      } else if (row.bucket && budgetedBuckets.has(row.bucket)) {
        totalActual += row.amount;
      }
    }

    return {
      budgets: joined,
      totalLimit,
      totalActual,
      totalPercent: totalLimit > 0 ? (totalActual / totalLimit) * 100 : 0,
    };
  };

  return { listByPeriod: budgets.listByPeriod, getById: budgets.getById, create, update, remove, getStatus };
}

export type BudgetService = ReturnType<typeof createBudgetService>;

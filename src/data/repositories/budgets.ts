import type { SQLiteDatabase } from 'expo-sqlite';
import { generateUUID } from '../../lib/uuid';
import type { Bucket, Budget, BudgetInput } from '../../db/types';

type BudgetRow = {
  id: string;
  period_year: number;
  period_month: number;
  category_id: string | null;
  bucket: Bucket | null;
  limit_amount: number;
  created_at: string;
};

type ActualRow = {
  categoryId: string | null;
  bucket: Bucket | null;
  amount: number;
};

const SELECT_BUDGETS = `
  SELECT id, period_year, period_month, category_id, bucket, limit_amount, created_at
  FROM budgets
`;

function mapBudget(row: BudgetRow): Budget {
  return {
    id: row.id,
    periodYear: row.period_year,
    periodMonth: row.period_month,
    categoryId: row.category_id,
    bucket: row.bucket,
    limitAmount: row.limit_amount,
    createdAt: row.created_at,
  };
}

export function createBudgetRepository(db: SQLiteDatabase) {
  const listByPeriod = async (year: number, month: number): Promise<Budget[]> => {
    const rows = await db.getAllAsync<BudgetRow>(
      `${SELECT_BUDGETS} WHERE period_year = ? AND period_month = ? ORDER BY limit_amount DESC`,
      [year, month]
    );
    return rows.map(mapBudget);
  };

  const listAll = async (): Promise<Budget[]> => {
    const rows = await db.getAllAsync<BudgetRow>(
      `${SELECT_BUDGETS} ORDER BY period_year DESC, period_month DESC, limit_amount DESC`
    );
    return rows.map(mapBudget);
  };

  const getById = async (id: string): Promise<Budget | null> => {
    const row = await db.getFirstAsync<BudgetRow>(`${SELECT_BUDGETS} WHERE id = ?`, [id]);
    return row ? mapBudget(row) : null;
  };

  const insert = async (input: BudgetInput): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      `INSERT INTO budgets (id, period_year, period_month, category_id, bucket, limit_amount)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.periodYear,
        input.periodMonth,
        input.categoryId ?? null,
        input.bucket ?? null,
        input.limitAmount,
      ]
    );
    return id;
  };

  const update = async (id: string, input: BudgetInput): Promise<void> => {
    await db.runAsync(
      `UPDATE budgets
       SET period_year = ?, period_month = ?, category_id = ?, bucket = ?, limit_amount = ?
       WHERE id = ?`,
      [
        input.periodYear,
        input.periodMonth,
        input.categoryId ?? null,
        input.bucket ?? null,
        input.limitAmount,
        id,
      ]
    );
  };

  const remove = async (id: string): Promise<void> => {
    await db.runAsync('DELETE FROM budgets WHERE id = ?', [id]);
  };

  /**
   * Expense actuals for a date range, excluding system (non-halal) categories.
   * Bucket falls back to the category default when the transaction has none.
   */
  const actualExpenses = async (start: string, end: string): Promise<ActualRow[]> => {
    return db.getAllAsync<ActualRow>(
      `SELECT
         t.category_id AS categoryId,
         COALESCE(t.bucket, c.bucket) AS bucket,
         ABS(le.delta) AS amount
       FROM transactions t
       JOIN ledger_entries le ON le.transaction_id = t.id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.kind = 'expense'
         AND t.occurred_on >= ? AND t.occurred_on <= ?
         AND c.system_key IS NULL
         AND le.delta < 0`,
      [start, end]
    );
  };

  return { listByPeriod, listAll, getById, insert, update, remove, actualExpenses };
}

export type BudgetRepository = ReturnType<typeof createBudgetRepository>;

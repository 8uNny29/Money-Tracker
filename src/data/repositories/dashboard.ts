import type { SQLiteDatabase } from 'expo-sqlite';
import type { Bucket } from '../../db/types';

export interface DashboardSnapshot {
  accountCount: number;
  netWorth: number;
  liquidBalance: number;
  totalIncome: number;
  totalExpense: number;
  pendingPurification: number;
  monthlyDebtPayment: number;
}

const LIQUID_TYPES = "('cash', 'bank', 'ewallet')";

export function createDashboardRepository(db: SQLiteDatabase) {
  const getSnapshot = async (start: string, end: string): Promise<DashboardSnapshot> => {
    const accountCount = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM accounts'
    );

    const balances = await db.getFirstAsync<{ net_worth: number; liquid: number }>(
      `SELECT
         COALESCE(SUM(CASE WHEN a.include_in_net_worth = 1 THEN a.opening_balance + COALESCE(e.delta, 0) ELSE 0 END), 0) AS net_worth,
         COALESCE(SUM(CASE WHEN a.type IN ${LIQUID_TYPES} THEN a.opening_balance + COALESCE(e.delta, 0) ELSE 0 END), 0) AS liquid
       FROM accounts a
       LEFT JOIN (
         SELECT account_id, SUM(delta) AS delta FROM ledger_entries GROUP BY account_id
       ) e ON e.account_id = a.id`
    );

    const totals = await db.getFirstAsync<{ income: number; expense: number }>(
      `SELECT
         COALESCE(SUM(CASE WHEN t.kind = 'income' THEN le.delta ELSE 0 END), 0) AS income,
         COALESCE(SUM(CASE WHEN t.kind = 'expense' THEN ABS(le.delta) ELSE 0 END), 0) AS expense
       FROM transactions t
       JOIN ledger_entries le ON le.transaction_id = t.id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.occurred_on >= ? AND t.occurred_on <= ?
         AND c.system_key IS NULL`,
      [start, end]
    );

    const purification = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(le.delta), 0) AS total
       FROM transactions t
       JOIN ledger_entries le ON le.transaction_id = t.id
       JOIN categories c ON c.id = t.category_id
       WHERE c.system_key IN ('bunga_bank', 'purifikasi_bunga')`
    );

    const debts = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(p.amount), 0) AS total
       FROM debt_payments p
       JOIN debts d ON d.id = p.debt_id
       WHERE d.direction = 'owed_by_me' AND p.paid_on >= ? AND p.paid_on <= ?`,
      [start, end]
    );

    return {
      accountCount: accountCount?.count ?? 0,
      netWorth: balances?.net_worth ?? 0,
      liquidBalance: balances?.liquid ?? 0,
      totalIncome: totals?.income ?? 0,
      totalExpense: totals?.expense ?? 0,
      pendingPurification: purification?.total ?? 0,
      monthlyDebtPayment: debts?.total ?? 0,
    };
  };

  const expenseByCategory = async (
    start: string,
    end: string
  ): Promise<{ categoryId: string | null; bucket: Bucket | null; amount: number }[]> => {
    return db.getAllAsync<{ categoryId: string | null; bucket: Bucket | null; amount: number }>(
      `SELECT t.category_id AS categoryId, t.bucket, ABS(le.delta) AS amount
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

  /** Expense total for a date range, excluding system (non-halal) categories. */
  const expenseBetween = async (start: string, end: string): Promise<number> => {
    const row = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(ABS(le.delta)), 0) AS total
       FROM transactions t
       JOIN ledger_entries le ON le.transaction_id = t.id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.kind = 'expense'
         AND t.occurred_on >= ? AND t.occurred_on <= ?
         AND c.system_key IS NULL
         AND le.delta < 0`,
      [start, end]
    );
    return row?.total ?? 0;
  };

  return { getSnapshot, expenseByCategory, expenseBetween };
}

export type DashboardRepository = ReturnType<typeof createDashboardRepository>;

import type { SQLiteDatabase } from 'expo-sqlite';
import type { AccountType, Bucket } from '../../db/types';

export type AccountBalanceRow = {
  id: string;
  name: string;
  type: AccountType;
  includeInNetWorth: boolean;
  balance: number;
};

export type DebtTotalsRow = {
  owedToMe: number;
  owedByMe: number;
};

export type MonthlyTotalsRow = {
  month: string;
  income: number;
  expense: number;
};

export type MonthDebtPaymentRow = {
  month: string;
  total: number;
};

export type BucketTotalRow = {
  bucket: Bucket | null;
  total: number;
};

export function createReportRepository(db: SQLiteDatabase) {
  /** Account balances as of the end of `asOfDate` (inclusive). */
  const accountBalancesAsOf = async (asOfDate: string): Promise<AccountBalanceRow[]> => {
    const rows = await db.getAllAsync<{
      id: string;
      name: string;
      type: AccountType;
      include_in_net_worth: number;
      balance: number;
    }>(
      `SELECT
         a.id,
         a.name,
         a.type,
         a.include_in_net_worth,
         a.opening_balance + COALESCE(SUM(CASE WHEN t.occurred_on <= ? THEN le.delta ELSE 0 END), 0) AS balance
       FROM accounts a
       LEFT JOIN ledger_entries le ON le.account_id = a.id
       LEFT JOIN transactions t ON t.id = le.transaction_id
       GROUP BY a.id
       ORDER BY a.name COLLATE NOCASE ASC`,
      [asOfDate]
    );
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      includeInNetWorth: row.include_in_net_worth === 1,
      balance: row.balance,
    }));
  };

  /** Remaining receivables and payables as of a date. */
  const debtTotalsAsOf = async (asOfDate: string): Promise<DebtTotalsRow> => {
    const row = await db.getFirstAsync<{ owed_to_me: number; owed_by_me: number }>(
      `SELECT
         COALESCE(SUM(CASE WHEN d.direction = 'owed_to_me'
           THEN MAX(0, d.principal - COALESCE(p.paid, 0)) ELSE 0 END), 0) AS owed_to_me,
         COALESCE(SUM(CASE WHEN d.direction = 'owed_by_me'
           THEN MAX(0, d.principal - COALESCE(p.paid, 0)) ELSE 0 END), 0) AS owed_by_me
       FROM debts d
       LEFT JOIN (
         SELECT debt_id, SUM(CASE WHEN paid_on <= ? THEN amount ELSE 0 END) AS paid
         FROM debt_payments
         GROUP BY debt_id
       ) p ON p.debt_id = d.id
       WHERE substr(d.created_at, 1, 10) <= ?`,
      [asOfDate, asOfDate]
    );
    return {
      owedToMe: row?.owed_to_me ?? 0,
      owedByMe: row?.owed_by_me ?? 0,
    };
  };

  const monthlyTotals = async (start: string, end: string): Promise<MonthlyTotalsRow[]> => {
    return db.getAllAsync<MonthlyTotalsRow>(
      `SELECT
         substr(t.occurred_on, 1, 7) AS month,
         COALESCE(SUM(CASE WHEN t.kind = 'income' THEN le.delta ELSE 0 END), 0) AS income,
         COALESCE(SUM(CASE WHEN t.kind = 'expense' THEN ABS(le.delta) ELSE 0 END), 0) AS expense
       FROM transactions t
       JOIN ledger_entries le ON le.transaction_id = t.id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.occurred_on >= ? AND t.occurred_on <= ?
         AND c.system_key IS NULL
       GROUP BY substr(t.occurred_on, 1, 7)`,
      [start, end]
    );
  };

  const monthlyDebtPayments = async (
    start: string,
    end: string
  ): Promise<MonthDebtPaymentRow[]> => {
    return db.getAllAsync<MonthDebtPaymentRow>(
      `SELECT substr(p.paid_on, 1, 7) AS month, COALESCE(SUM(p.amount), 0) AS total
       FROM debt_payments p
       JOIN debts d ON d.id = p.debt_id
       WHERE d.direction = 'owed_by_me'
         AND p.paid_on >= ? AND p.paid_on <= ?
       GROUP BY substr(p.paid_on, 1, 7)`,
      [start, end]
    );
  };

  const expenseByBucket = async (start: string, end: string): Promise<BucketTotalRow[]> => {
    return db.getAllAsync<BucketTotalRow>(
      `SELECT COALESCE(t.bucket, c.bucket) AS bucket, COALESCE(SUM(ABS(le.delta)), 0) AS total
       FROM transactions t
       JOIN ledger_entries le ON le.transaction_id = t.id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.kind = 'expense'
         AND t.occurred_on >= ? AND t.occurred_on <= ?
         AND c.system_key IS NULL
         AND le.delta < 0
       GROUP BY COALESCE(t.bucket, c.bucket)`,
      [start, end]
    );
  };

  return {
    accountBalancesAsOf,
    debtTotalsAsOf,
    monthlyTotals,
    monthlyDebtPayments,
    expenseByBucket,
  };
}

export type ReportRepository = ReturnType<typeof createReportRepository>;

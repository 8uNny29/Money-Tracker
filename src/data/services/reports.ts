import type { SQLiteDatabase } from 'expo-sqlite';
import type { AccountType, Bucket } from '../../db/types';
import { monthRange, monthRangeFor, toISODate } from '../../lib/date';
import { buildMonthlyTrend, type MonthlyTrendPoint } from '../../lib/analytics';
import { createReportRepository } from '../repositories/reports';

export interface BalanceSheet {
  asOf: string;
  assets: {
    liquid: number;
    investment: number;
    receivables: number;
    total: number;
  };
  liabilities: {
    debts: number;
    total: number;
  };
  equity: number;
  accounts: { id: string; name: string; type: AccountType; balance: number }[];
}

export interface NeedsVsWants {
  needs: number;
  wants: number;
  uncategorized: number;
  total: number;
}

const LIQUID_TYPES: AccountType[] = ['cash', 'bank', 'ewallet'];

export function createReportService(db: SQLiteDatabase) {
  const reports = createReportRepository(db);

  /**
   * Personal balance sheet as of a date (default today):
   * assets = liquid + investment + receivables; liabilities = remaining debts;
   * equity = total assets - total liabilities.
   */
  const balanceSheet = async (asOf?: string): Promise<BalanceSheet> => {
    const date = asOf ?? toISODate(new Date());
    const [accountRows, debtTotals] = await Promise.all([
      reports.accountBalancesAsOf(date),
      reports.debtTotalsAsOf(date),
    ]);

    const counted = accountRows.filter((account) => account.includeInNetWorth);
    const liquid = counted
      .filter((account) => LIQUID_TYPES.includes(account.type))
      .reduce((sum, account) => sum + account.balance, 0);
    const investment = counted
      .filter((account) => account.type === 'investment')
      .reduce((sum, account) => sum + account.balance, 0);
    const receivables = debtTotals.owedToMe;
    const totalAssets = liquid + investment + receivables;
    const liabilities = debtTotals.owedByMe;

    return {
      asOf: date,
      assets: { liquid, investment, receivables, total: totalAssets },
      liabilities: { debts: liabilities, total: liabilities },
      equity: totalAssets - liabilities,
      accounts: counted.map((account) => ({
        id: account.id,
        name: account.name,
        type: account.type,
        balance: account.balance,
      })),
    };
  };

  /**
   * `count` consecutive months ending at the current month, or at the given
   * anchor (1-based month) when the report screen is filtered to another month.
   * Oldest first.
   */
  const monthlySeries = async (
    count = 6,
    anchor?: { year: number; month: number }
  ): Promise<MonthlyTrendPoint[]> => {
    const now = new Date();
    const anchorYear = anchor?.year ?? now.getFullYear();
    const anchorMonthIndex = anchor ? anchor.month - 1 : now.getMonth();
    const anchorDate = new Date(anchorYear, anchorMonthIndex, 1);

    const points = [];
    for (let offset = -(count - 1); offset <= 0; offset += 1) {
      const date = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + offset, 1);
      const year = date.getFullYear();
      const monthIndex = date.getMonth();
      const range = monthRangeFor(year, monthIndex);
      points.push({
        start: range.start,
        year,
        month: monthIndex,
        income: 0,
        expense: 0,
        debtPayment: 0,
      });
    }
    const start = points[0]?.start ?? monthRange(0).start;
    const end = points[points.length - 1]?.start
      ? monthRangeFor(
          points[points.length - 1].year,
          points[points.length - 1].month
        ).end
      : monthRange(0).end;

    const [totals, payments] = await Promise.all([
      reports.monthlyTotals(start, end),
      reports.monthlyDebtPayments(start, end),
    ]);
    const totalsByMonth = new Map(totals.map((row) => [row.month, row]));
    const paymentsByMonth = new Map(payments.map((row) => [row.month, row.total]));

    const merged = points.map((point) => {
      const key = `${point.year}-${String(point.month + 1).padStart(2, '0')}`;
      const totalsRow = totalsByMonth.get(key);
      return {
        ...point,
        income: totalsRow?.income ?? 0,
        expense: totalsRow?.expense ?? 0,
        debtPayment: paymentsByMonth.get(key) ?? 0,
      };
    });

    return buildMonthlyTrend(merged);
  };

  const needsVsWants = async (start: string, end: string): Promise<NeedsVsWants> => {
    const rows = await reports.expenseByBucket(start, end);
    let needs = 0;
    let wants = 0;
    let uncategorized = 0;
    for (const row of rows) {
      if (row.bucket === 'needs') needs += row.total;
      else if (row.bucket === 'wants') wants += row.total;
      else uncategorized += row.total;
    }
    return { needs, wants, uncategorized, total: needs + wants + uncategorized };
  };

  return { balanceSheet, monthlySeries, needsVsWants };
}

export type ReportService = ReturnType<typeof createReportService>;
export type { Bucket };

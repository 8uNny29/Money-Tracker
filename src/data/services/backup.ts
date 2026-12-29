import type { SQLiteDatabase } from 'expo-sqlite';
import { formatDate } from '../../lib/date';
import { formatMoney } from '../../lib/money';
import type {
  Account,
  BackupData,
  BackupPayload,
  Budget,
  Category,
  Debt,
  DebtPayment,
  LedgerEntry,
  RecurringRule,
  SavingsTarget,
  Transaction,
} from '../../db/types';
import { createAccountRepository } from '../repositories/accounts';
import { createBudgetRepository } from '../repositories/budgets';
import { createCategoryRepository } from '../repositories/categories';
import { createDebtRepository } from '../repositories/debts';
import { createRecurringRepository } from '../repositories/recurring';
import { createTargetRepository } from '../repositories/targets';
import { createTransactionRepository } from '../repositories/transactions';
import { DomainError } from './errors';

export const BACKUP_FORMAT = 'money-tracker-backup';
export const BACKUP_VERSION = 6;
/** Backup versions this build can still restore. */
export const SUPPORTED_BACKUP_VERSIONS = [5, 6];

export interface RestoreCounts {
  accounts: number;
  categories: number;
  debts: number;
  transactions: number;
  ledgerEntries: number;
  debtPayments: number;
  savingsTargets: number;
  budgets: number;
  recurringRules: number;
}

export function createBackupService(db: SQLiteDatabase) {
  const accounts = createAccountRepository(db);
  const categories = createCategoryRepository(db);
  const debts = createDebtRepository(db);
  const transactions = createTransactionRepository(db);
  const targets = createTargetRepository(db);
  const budgets = createBudgetRepository(db);
  const recurring = createRecurringRepository(db);

  const collect = async (): Promise<BackupData> => {
    const [
      accountList,
      categoryList,
      debtList,
      transactionList,
      paymentList,
      targetList,
      budgetList,
      recurringList,
    ] = await Promise.all([
      accounts.listRaw(),
      categories.list(),
      debts.list(),
      transactions.listAll(),
      debts.listAllPayments(),
      targets.list(),
      budgets.listAll(),
      recurring.list(),
    ]);

    return {
      accounts: accountList,
      categories: categoryList,
      debts: debtList,
      transactions: transactionList,
      ledgerEntries: transactionList.flatMap((transaction) => transaction.entries),
      debtPayments: paymentList,
      savingsTargets: targetList,
      budgets: budgetList,
      recurringRules: recurringList,
    };
  };

  const exportPayload = async (): Promise<BackupPayload> => ({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: await collect(),
  });

  const buildCsv = async (): Promise<string> => {
    const [transactionList, accountList] = await Promise.all([
      transactions.listAll(),
      accounts.list(),
    ]);
    const accountNames = new Map(accountList.map((account) => [account.id, account.name]));

    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const rows = ['Tanggal,Jenis,Kategori,Akun,Nominal,Catatan'];

    for (const transaction of transactionList) {
      const deltas = transaction.entries.map((entry) => entry.delta);
      const amount =
        transaction.kind === 'transfer'
          ? Math.abs(Math.min(...deltas, 0))
          : deltas.reduce((total, delta) => total + delta, 0);
      const accountLabel = transaction.entries
        .map((entry) => accountNames.get(entry.accountId) ?? 'Tidak diketahui')
        .join(' -> ');
      rows.push(
        [
          transaction.occurredOn,
          transaction.kind,
          escape(transaction.categoryName ?? ''),
          escape(accountLabel),
          String(amount),
          escape(transaction.note),
        ].join(',')
      );
    }

    return rows.join('\n');
  };

  const buildPdfHtml = async (): Promise<string> => {
    const [accountList, transactionList] = await Promise.all([
      accounts.list(),
      transactions.listAll(),
    ]);

    const visible = transactionList.filter((transaction) => !transaction.systemKey);
    const totalBalance = accountList.reduce((total, account) => total + account.balance, 0);
    const totalIncome = visible
      .filter((transaction) => transaction.kind === 'income')
      .reduce((total, transaction) => total + transaction.entries.reduce((sum, e) => sum + e.delta, 0), 0);
    const totalExpense = visible
      .filter((transaction) => transaction.kind === 'expense')
      .reduce((total, transaction) => total + Math.abs(transaction.entries.reduce((sum, e) => sum + e.delta, 0)), 0);

    const accountRows = accountList
      .map(
        (account) =>
          `<tr><td>${account.name}</td><td>${account.type}</td><td>${formatMoney(account.balance)}</td></tr>`
      )
      .join('');

    const transactionRows = visible
      .slice(0, 50)
      .map(
        (transaction) =>
          `<tr><td>${formatDate(transaction.occurredOn)}</td><td>${transaction.kind}</td><td>${transaction.categoryName ?? '-'}</td><td>${formatMoney(transaction.entries.reduce((sum, e) => sum + e.delta, 0))}</td></tr>`
      )
      .join('');

    return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <title>Laporan Money Tracker</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 24px; color: #17181A; }
      h1 { font-size: 22px; margin-bottom: 4px; }
      h2 { font-size: 16px; margin-top: 24px; }
      .summary { background: #F7F5F0; padding: 16px; border-radius: 8px; margin-top: 16px; }
      table { width: 100%; border-collapse: collapse; margin-top: 8px; }
      th, td { border-bottom: 1px solid #E3DFD6; padding: 8px; text-align: left; font-size: 13px; }
      th { background: #EFECE4; }
    </style>
  </head>
  <body>
    <h1>Laporan Money Tracker</h1>
    <p>Dibuat ${formatDate(new Date().toISOString().slice(0, 10))}</p>
    <div class="summary">
      <p><strong>Total saldo:</strong> ${formatMoney(totalBalance)}</p>
      <p><strong>Total pemasukan:</strong> ${formatMoney(totalIncome)}</p>
      <p><strong>Total pengeluaran:</strong> ${formatMoney(totalExpense)}</p>
      <p><strong>Selisih:</strong> ${formatMoney(totalIncome - totalExpense)}</p>
    </div>
    <h2>Akun</h2>
    <table><tr><th>Nama</th><th>Jenis</th><th>Saldo</th></tr>${accountRows}</table>
    <h2>Transaksi Terakhir</h2>
    <table><tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Nominal</th></tr>${transactionRows}</table>
  </body>
</html>`;
  };

  const restore = async (jsonContent: string): Promise<RestoreCounts> => {
    let payload: BackupPayload;
    try {
      payload = JSON.parse(jsonContent) as BackupPayload;
    } catch {
      throw new DomainError('File backup bukan JSON yang valid.');
    }

    if (payload?.format !== BACKUP_FORMAT) {
      throw new DomainError('Format backup tidak dikenali.');
    }
    if (!SUPPORTED_BACKUP_VERSIONS.includes(payload.version)) {
      throw new DomainError(
        `Versi backup ${payload.version ?? '?'} tidak didukung. Gunakan backup versi ${BACKUP_VERSION}.`
      );
    }

    const data = payload.data;
    if (
      !data ||
      !Array.isArray(data.accounts) ||
      !Array.isArray(data.categories) ||
      !Array.isArray(data.transactions) ||
      !Array.isArray(data.ledgerEntries) ||
      !Array.isArray(data.debts) ||
      !Array.isArray(data.debtPayments) ||
      !Array.isArray(data.savingsTargets)
    ) {
      throw new DomainError('Struktur backup tidak lengkap.');
    }

    const budgetList: Budget[] = Array.isArray(data.budgets) ? data.budgets : [];
    const recurringList: RecurringRule[] = Array.isArray(data.recurringRules)
      ? data.recurringRules
      : [];

    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        DELETE FROM budgets;
        DELETE FROM recurring_rules;
        DELETE FROM debt_payments;
        DELETE FROM ledger_entries;
        DELETE FROM transactions;
        DELETE FROM savings_targets;
        DELETE FROM debts;
        DELETE FROM categories;
        DELETE FROM accounts;
      `);

      for (const account of data.accounts) {
        await db.runAsync(
          'INSERT INTO accounts (id, name, type, opening_balance, color, include_in_net_worth, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            account.id,
            account.name,
            account.type,
            account.openingBalance,
            account.color,
            account.includeInNetWorth ? 1 : 0,
            account.createdAt,
          ]
        );
      }

      for (const category of data.categories) {
        await db.runAsync(
          'INSERT INTO categories (id, name, kind, bucket, system_key, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            category.id,
            category.name,
            category.kind,
            category.bucket,
            category.systemKey,
            category.sortOrder,
            category.createdAt,
          ]
        );
      }

      for (const debt of data.debts) {
        await db.runAsync(
          'INSERT INTO debts (id, person_name, direction, principal, bucket, due_on, note, settled_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            debt.id,
            debt.personName,
            debt.direction,
            debt.principal,
            debt.bucket,
            debt.dueOn,
            debt.note,
            debt.settledAt,
            debt.createdAt,
          ]
        );
      }

      for (const transaction of data.transactions) {
        await db.runAsync(
          'INSERT INTO transactions (id, kind, occurred_on, category_id, bucket, note, debt_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            transaction.id,
            transaction.kind,
            transaction.occurredOn,
            transaction.categoryId,
            transaction.bucket,
            transaction.note,
            transaction.debtId,
            transaction.createdAt,
          ]
        );
      }

      for (const entry of data.ledgerEntries) {
        await db.runAsync(
          'INSERT INTO ledger_entries (id, transaction_id, account_id, delta) VALUES (?, ?, ?, ?)',
          [entry.id, entry.transactionId, entry.accountId, entry.delta]
        );
      }

      for (const payment of data.debtPayments) {
        await db.runAsync(
          'INSERT INTO debt_payments (id, debt_id, transaction_id, amount, paid_on, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            payment.id,
            payment.debtId,
            payment.transactionId,
            payment.amount,
            payment.paidOn,
            payment.note,
            payment.createdAt,
          ]
        );
      }

      for (const target of data.savingsTargets) {
        await db.runAsync(
          'INSERT INTO savings_targets (id, name, target_amount, current_amount, target_on, category, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            target.id,
            target.name,
            target.targetAmount,
            target.currentAmount,
            target.targetOn,
            target.category,
            target.createdAt,
          ]
        );
      }

      for (const budget of budgetList) {
        await db.runAsync(
          `INSERT INTO budgets (id, period_year, period_month, category_id, bucket, limit_amount, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            budget.id,
            budget.periodYear,
            budget.periodMonth,
            budget.categoryId ?? null,
            budget.bucket ?? null,
            budget.limitAmount,
            budget.createdAt,
          ]
        );
      }

      for (const rule of recurringList) {
        await db.runAsync(
          `INSERT INTO recurring_rules
            (id, name, kind, amount, category_id, account_id, bucket, frequency, next_due_on, due_day, is_active, note, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            rule.id,
            rule.name,
            rule.kind,
            rule.amount,
            rule.categoryId ?? null,
            rule.accountId ?? null,
            rule.bucket ?? null,
            rule.frequency,
            rule.nextDueOn,
            rule.dueDay ?? null,
            rule.isActive ? 1 : 0,
            rule.note ?? '',
            rule.createdAt,
          ]
        );
      }
    });

    return {
      accounts: data.accounts.length,
      categories: data.categories.length,
      debts: data.debts.length,
      transactions: data.transactions.length,
      ledgerEntries: data.ledgerEntries.length,
      debtPayments: data.debtPayments.length,
      savingsTargets: data.savingsTargets.length,
      budgets: budgetList.length,
      recurringRules: recurringList.length,
    };
  };

  return { exportPayload, buildCsv, buildPdfHtml, restore };
}

export type BackupService = ReturnType<typeof createBackupService>;
export type {
  Account,
  BackupData,
  Category,
  Debt,
  DebtPayment,
  LedgerEntry,
  SavingsTarget,
  Transaction,
};

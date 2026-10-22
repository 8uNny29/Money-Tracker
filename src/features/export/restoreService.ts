import { SQLiteDatabase } from 'expo-sqlite';
import type { Account, Transaction, Debt, SavingsTarget, ExpenseCategory } from '@/src/db/schema';

export interface BackupData {
  version: string;
  exportDate: string;
  schemaVersion: number;
  data: {
    accounts: Account[];
    transactions: Transaction[];
    bills?: any[];
    debts: Debt[];
    savings_targets: SavingsTarget[];
    expense_categories: ExpenseCategory[];
  };
}

export interface RestoreResult {
  success: boolean;
  message: string;
  counts?: {
    accounts: number;
    transactions: number;
    debts: number;
    savings_targets: number;
    expense_categories: number;
  };
}

export class RestoreService {
  constructor(private db: SQLiteDatabase) {}

  async restoreFromJSON(jsonContent: string): Promise<RestoreResult> {
    try {
      // Parse JSON
      const backup = JSON.parse(jsonContent) as BackupData;

      // Validate backup structure
      const validation = this.validateBackup(backup);
      if (!validation.valid) {
        return { success: false, message: validation.error || 'Invalid backup format' };
      }

      // Migrate old backup if needed
      const migratedBackup = this.migrateBackup(backup);

      // Restore data with transaction (all-or-nothing)
      await this.db.withTransactionAsync(async () => {
        await this.clearAllData();
        await this.insertData(migratedBackup);
      });

      // Count restored records
      const counts = {
        accounts: migratedBackup.data.accounts.length,
        transactions: migratedBackup.data.transactions.length,
        debts: migratedBackup.data.debts.length,
        savings_targets: migratedBackup.data.savings_targets.length,
        expense_categories: migratedBackup.data.expense_categories.length,
      };

      return {
        success: true,
        message: 'Backup restored successfully',
        counts,
      };
    } catch (error) {
      console.error('Restore failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  private validateBackup(backup: any): { valid: boolean; error?: string } {
    // Check required fields
    if (!backup.version || !backup.exportDate || !backup.data) {
      return { valid: false, error: 'Missing required fields (version, exportDate, data)' };
    }

    // Check data structure
    if (typeof backup.data !== 'object') {
      return { valid: false, error: 'Invalid data structure' };
    }

    // Check accounts array
    if (!Array.isArray(backup.data.accounts)) {
      return { valid: false, error: 'Invalid accounts data' };
    }

    // Check transactions array
    if (!Array.isArray(backup.data.transactions)) {
      return { valid: false, error: 'Invalid transactions data' };
    }

    // Validate required fields in accounts
    for (const acc of backup.data.accounts) {
      if (!acc.id || !acc.name || !acc.type || acc.balance === undefined) {
        return { valid: false, error: 'Invalid account data: missing required fields' };
      }
    }

    // Validate required fields in transactions
    for (const tx of backup.data.transactions) {
      if (!tx.id || !tx.accountId || tx.amount === undefined || !tx.type || !tx.category || !tx.date) {
        return { valid: false, error: 'Invalid transaction data: missing required fields' };
      }
    }

    return { valid: true };
  }

  private migrateBackup(backup: BackupData): BackupData {
    const schemaVersion = backup.schemaVersion || 1;

    // v1.0 → v3.0: add missing tables
    if (schemaVersion < 3) {
      if (!backup.data.debts) {
        backup.data.debts = [];
      }
      if (!backup.data.savings_targets) {
        backup.data.savings_targets = [];
      }
    }

    // < v4.0: add missing expense_categories
    if (schemaVersion < 4 || !backup.data.expense_categories) {
      backup.data.expense_categories = backup.data.expense_categories || [];
    }

    // v1.0 → v2.0: add billId, debtId to transactions
    if (schemaVersion < 2) {
      backup.data.transactions = backup.data.transactions.map((tx) => ({
        ...tx,
        billId: tx.billId || undefined,
        debtId: tx.debtId || undefined,
      }));
    }

    // v2.0 → v3.0: add toAccountId to transactions
    if (schemaVersion < 3) {
      backup.data.transactions = backup.data.transactions.map((tx) => ({
        ...tx,
        toAccountId: tx.toAccountId || undefined,
      }));
    }

    // Update schema version
    backup.schemaVersion = 4;

    return backup;
  }

  private async clearAllData(): Promise<void> {
    // Delete in reverse order to respect foreign keys
    await this.db.execAsync('DELETE FROM transactions');
    await this.db.execAsync('DELETE FROM expense_categories');
    await this.db.execAsync('DELETE FROM bills');
    await this.db.execAsync('DELETE FROM debts');
    await this.db.execAsync('DELETE FROM savings_targets');
    await this.db.execAsync('DELETE FROM accounts');
  }

  private async insertData(backup: BackupData): Promise<void> {
    // Insert accounts first
    for (const acc of backup.data.accounts) {
      await this.db.runAsync(
        'INSERT INTO accounts (id, name, type, balance, color, isIncludedInNetWorth) VALUES (?, ?, ?, ?, ?, ?)',
        [
          acc.id,
          acc.name,
          acc.type,
          acc.balance,
          acc.color,
          acc.isIncludedInNetWorth ?? 1,
        ]
      );
    }

    // Insert bills (legacy support)
    if (backup.data.bills && Array.isArray(backup.data.bills)) {
      for (const bill of backup.data.bills) {
        await this.db.runAsync(
          'INSERT INTO bills (id, title, amount, dueDate, frequency, isPaid, category, lastPaidDate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            bill.id,
            bill.title,
            bill.amount,
            bill.dueDate,
            bill.frequency,
            bill.isPaid,
            bill.category,
            bill.lastPaidDate || null,
          ]
        );
      }
    }

    // Insert debts
    for (const debt of backup.data.debts) {
      await this.db.runAsync(
        'INSERT INTO debts (id, personName, type, amount, dueDate, isSettled, notes, paidAmount) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          debt.id,
          debt.personName,
          debt.type,
          debt.amount,
          debt.dueDate,
          debt.isSettled,
          debt.notes,
          debt.paidAmount || 0,
        ]
      );
    }

    // Insert savings targets
    for (const target of backup.data.savings_targets) {
      await this.db.runAsync(
        'INSERT INTO savings_targets (id, name, targetAmount, currentAmount, targetDate, category) VALUES (?, ?, ?, ?, ?, ?)',
        [
          target.id,
          target.name,
          target.targetAmount,
          target.currentAmount,
          target.targetDate,
          target.category,
        ]
      );
    }

    // Insert expense categories (before transactions for foreign key)
    for (const cat of backup.data.expense_categories) {
      await this.db.runAsync(
        'INSERT INTO expense_categories (id, name, bucket, icon, sortOrder) VALUES (?, ?, ?, ?, ?)',
        [
          cat.id,
          cat.name,
          cat.bucket,
          cat.icon || null,
          cat.sortOrder ?? 0,
        ]
      );
    }

    // Insert transactions last
    for (const tx of backup.data.transactions) {
      await this.db.runAsync(
        'INSERT INTO transactions (id, accountId, amount, type, category, date, note, receiptImagePath, billId, debtId, toAccountId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          tx.id,
          tx.accountId,
          tx.amount,
          tx.type,
          tx.category,
          tx.date,
          tx.note || '',
          tx.receiptImagePath || null,
          tx.billId || null,
          tx.debtId || null,
          tx.toAccountId || null,
        ]
      );
    }
  }
}

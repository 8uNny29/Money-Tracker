import type { SQLiteDatabase } from 'expo-sqlite';
import { createAccountRepository } from './repositories/accounts';
import { createCategoryRepository } from './repositories/categories';
import { createDashboardRepository } from './repositories/dashboard';
import { createDebtRepository } from './repositories/debts';
import { createTargetRepository } from './repositories/targets';
import { createTransactionRepository } from './repositories/transactions';
import { createBackupService } from './services/backup';
import { createDebtService } from './services/debts';
import { createTransactionService } from './services/transactions';

export function createServices(db: SQLiteDatabase) {
  return {
    accounts: createAccountRepository(db),
    categories: createCategoryRepository(db),
    dashboard: createDashboardRepository(db),
    debts: createDebtRepository(db),
    targets: createTargetRepository(db),
    transactions: createTransactionRepository(db),
    transactionService: createTransactionService(db),
    debtService: createDebtService(db),
    backupService: createBackupService(db),
  };
}

export type Services = ReturnType<typeof createServices>;

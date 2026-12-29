import type { SQLiteDatabase } from 'expo-sqlite';
import { createAccountRepository } from './repositories/accounts';
import { createBudgetRepository } from './repositories/budgets';
import { createCategoryRepository } from './repositories/categories';
import { createDashboardRepository } from './repositories/dashboard';
import { createDebtRepository } from './repositories/debts';
import { createRecurringRepository } from './repositories/recurring';
import { createReportRepository } from './repositories/reports';
import { createTargetRepository } from './repositories/targets';
import { createTransactionRepository } from './repositories/transactions';
import { createBackupService } from './services/backup';
import { createBudgetService } from './services/budgets';
import { createDebtService } from './services/debts';
import { createRecurringService } from './services/recurring';
import { createReportService } from './services/reports';
import { createTransactionService } from './services/transactions';

export function createServices(db: SQLiteDatabase) {
  return {
    accounts: createAccountRepository(db),
    budgets: createBudgetRepository(db),
    categories: createCategoryRepository(db),
    dashboard: createDashboardRepository(db),
    debts: createDebtRepository(db),
    recurring: createRecurringRepository(db),
    reports: createReportRepository(db),
    targets: createTargetRepository(db),
    transactions: createTransactionRepository(db),
    transactionService: createTransactionService(db),
    debtService: createDebtService(db),
    budgetService: createBudgetService(db),
    recurringService: createRecurringService(db),
    reportService: createReportService(db),
    backupService: createBackupService(db),
  };
}

export type Services = ReturnType<typeof createServices>;

export type AccountType = 'cash' | 'bank' | 'ewallet' | 'investment';
export type Bucket = 'needs' | 'wants';
export type TransactionKind = 'income' | 'expense' | 'transfer' | 'adjustment';
export type DebtDirection = 'owed_by_me' | 'owed_to_me';
export type SavingsCategory = 'emergency_fund' | 'purchase' | 'investment';
export type CategoryKind = 'income' | 'expense';
export type RecurringFrequency = 'weekly' | 'monthly';
export type BudgetStatus = 'safe' | 'warning' | 'over';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  openingBalance: number;
  balance: number;
  color: string;
  includeInNetWorth: boolean;
  createdAt: string;
}

export type AccountInput = Omit<Account, 'id' | 'balance' | 'createdAt'>;

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  bucket: Bucket | null;
  systemKey: string | null;
  sortOrder: number;
  createdAt: string;
}

export type CategoryInput = Pick<Category, 'name' | 'kind' | 'bucket' | 'sortOrder'>;

export interface LedgerEntry {
  id: string;
  transactionId: string;
  accountId: string;
  delta: number;
}

export interface Transaction {
  id: string;
  kind: TransactionKind;
  occurredOn: string;
  categoryId: string | null;
  categoryName: string | null;
  systemKey: string | null;
  bucket: Bucket | null;
  note: string;
  debtId: string | null;
  createdAt: string;
  entries: LedgerEntry[];
}

export type TransactionInput = {
  kind: TransactionKind;
  occurredOn: string;
  categoryId?: string | null;
  bucket?: Bucket | null;
  note?: string;
  debtId?: string | null;
  entries: { accountId: string; delta: number }[];
};

export interface Debt {
  id: string;
  personName: string;
  direction: DebtDirection;
  principal: number;
  bucket: Bucket | null;
  dueOn: string | null;
  note: string;
  settledAt: string | null;
  createdAt: string;
  paidAmount: number;
  remaining: number;
}

export type DebtInput = Pick<Debt, 'personName' | 'direction' | 'principal' | 'bucket' | 'dueOn' | 'note'>;

export interface DebtPayment {
  id: string;
  debtId: string;
  transactionId: string;
  amount: number;
  paidOn: string;
  note: string;
  accountId: string;
  createdAt: string;
}

export interface SavingsTarget {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetOn: string | null;
  category: SavingsCategory;
  createdAt: string;
}

export type SavingsTargetInput = Pick<
  SavingsTarget,
  'name' | 'targetAmount' | 'currentAmount' | 'targetOn' | 'category'
>;

export interface Budget {
  id: string;
  periodYear: number;
  periodMonth: number;
  categoryId: string | null;
  bucket: Bucket | null;
  limitAmount: number;
  createdAt: string;
}

export type BudgetInput = Pick<
  Budget,
  'periodYear' | 'periodMonth' | 'categoryId' | 'bucket' | 'limitAmount'
>;

export interface RecurringRule {
  id: string;
  name: string;
  kind: 'income' | 'expense';
  amount: number;
  categoryId: string | null;
  accountId: string | null;
  bucket: Bucket | null;
  frequency: RecurringFrequency;
  nextDueOn: string;
  /** Original day-of-month for monthly rules, preserved across short months. */
  dueDay: number | null;
  isActive: boolean;
  note: string;
  createdAt: string;
}

export type RecurringRuleInput = Pick<
  RecurringRule,
  | 'name'
  | 'kind'
  | 'amount'
  | 'categoryId'
  | 'accountId'
  | 'bucket'
  | 'frequency'
  | 'nextDueOn'
  | 'dueDay'
  | 'isActive'
  | 'note'
>;

export interface BackupData {
  accounts: Account[];
  categories: Category[];
  debts: Debt[];
  transactions: Transaction[];
  ledgerEntries: LedgerEntry[];
  debtPayments: DebtPayment[];
  savingsTargets: SavingsTarget[];
  budgets?: Budget[];
  recurringRules?: RecurringRule[];
}

export interface BackupPayload {
  format: 'money-tracker-backup';
  version: number;
  exportedAt: string;
  data: BackupData;
}

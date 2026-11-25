export type AccountType = 'cash' | 'bank' | 'ewallet' | 'investment';
export type Bucket = 'needs' | 'wants';
export type TransactionKind = 'income' | 'expense' | 'transfer' | 'adjustment';
export type DebtDirection = 'owed_by_me' | 'owed_to_me';
export type SavingsCategory = 'emergency_fund' | 'purchase' | 'investment';
export type CategoryKind = 'income' | 'expense';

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

export interface BackupData {
  accounts: Account[];
  categories: Category[];
  debts: Debt[];
  transactions: Transaction[];
  ledgerEntries: LedgerEntry[];
  debtPayments: DebtPayment[];
  savingsTargets: SavingsTarget[];
}

export interface BackupPayload {
  format: 'money-tracker-backup';
  version: number;
  exportedAt: string;
  data: BackupData;
}

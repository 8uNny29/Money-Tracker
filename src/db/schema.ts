import type { Bucket, CategoryKind } from './types';

type SystemCategoryKey = 'bunga_bank' | 'purifikasi_bunga';

export const DB_VERSION = 8;

export const SQL_CREATE_TABLES = `
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('cash', 'bank', 'ewallet', 'investment')),
    opening_balance REAL NOT NULL DEFAULT 0,
    color TEXT NOT NULL,
    include_in_net_worth INTEGER NOT NULL DEFAULT 1 CHECK(include_in_net_worth IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL COLLATE NOCASE,
    kind TEXT NOT NULL CHECK(kind IN ('income', 'expense')),
    bucket TEXT CHECK(bucket IN ('needs', 'wants')),
    system_key TEXT UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE(kind, name)
  );

  CREATE TABLE IF NOT EXISTS debts (
    id TEXT PRIMARY KEY NOT NULL,
    person_name TEXT NOT NULL,
    direction TEXT NOT NULL CHECK(direction IN ('owed_by_me', 'owed_to_me')),
    principal REAL NOT NULL CHECK(principal > 0),
    bucket TEXT CHECK(bucket IN ('needs', 'wants')),
    due_on TEXT,
    note TEXT NOT NULL DEFAULT '',
    settled_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS savings_targets (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    target_amount REAL NOT NULL CHECK(target_amount > 0),
    current_amount REAL NOT NULL DEFAULT 0,
    target_on TEXT,
    category TEXT NOT NULL CHECK(category IN ('emergency_fund', 'purchase', 'investment')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('income', 'expense', 'transfer', 'adjustment')),
    occurred_on TEXT NOT NULL,
    category_id TEXT REFERENCES categories(id) ON DELETE RESTRICT,
    bucket TEXT CHECK(bucket IN ('needs', 'wants')),
    note TEXT NOT NULL DEFAULT '',
    debt_id TEXT REFERENCES debts(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS ledger_entries (
    id TEXT PRIMARY KEY NOT NULL,
    transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
    delta REAL NOT NULL CHECK(delta <> 0)
  );

  CREATE TABLE IF NOT EXISTS debt_payments (
    id TEXT PRIMARY KEY NOT NULL,
    debt_id TEXT NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
    transaction_id TEXT NOT NULL UNIQUE REFERENCES transactions(id) ON DELETE CASCADE,
    amount REAL NOT NULL CHECK(amount > 0),
    paid_on TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY NOT NULL,
    period_year INTEGER NOT NULL,
    period_month INTEGER NOT NULL CHECK(period_month BETWEEN 1 AND 12),
    category_id TEXT REFERENCES categories(id) ON DELETE CASCADE,
    bucket TEXT CHECK(bucket IN ('needs', 'wants')),
    limit_amount REAL NOT NULL CHECK(limit_amount > 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    CHECK ((category_id IS NOT NULL) <> (bucket IS NOT NULL))
  );

  CREATE TABLE IF NOT EXISTS recurring_rules (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('income', 'expense')),
    amount REAL NOT NULL CHECK(amount > 0),
    category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
    bucket TEXT CHECK(bucket IN ('needs', 'wants')),
    frequency TEXT NOT NULL CHECK(frequency IN ('weekly', 'monthly')),
    next_due_on TEXT NOT NULL,
    due_day INTEGER CHECK(due_day BETWEEN 1 AND 31),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0, 1)),
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_ledger_account ON ledger_entries(account_id);
  CREATE INDEX IF NOT EXISTS idx_ledger_transaction ON ledger_entries(transaction_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(occurred_on);
  CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_debt ON transactions(debt_id);
  CREATE INDEX IF NOT EXISTS idx_debt_payments_debt ON debt_payments(debt_id);
  CREATE INDEX IF NOT EXISTS idx_categories_kind ON categories(kind, sort_order);
  CREATE INDEX IF NOT EXISTS idx_budgets_period ON budgets(period_year, period_month);
  CREATE INDEX IF NOT EXISTS idx_budgets_category ON budgets(category_id);
  CREATE INDEX IF NOT EXISTS idx_recurring_due ON recurring_rules(next_due_on);
  CREATE INDEX IF NOT EXISTS idx_recurring_active ON recurring_rules(is_active);
`;

/**
 * Tables introduced in schema v8. Kept separate so the v7 -> v8 migration
 * can add them without touching existing user data.
 */
export const SQL_CREATE_ERP_TABLES = `
  CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY NOT NULL,
    period_year INTEGER NOT NULL,
    period_month INTEGER NOT NULL CHECK(period_month BETWEEN 1 AND 12),
    category_id TEXT REFERENCES categories(id) ON DELETE CASCADE,
    bucket TEXT CHECK(bucket IN ('needs', 'wants')),
    limit_amount REAL NOT NULL CHECK(limit_amount > 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    CHECK ((category_id IS NOT NULL) <> (bucket IS NOT NULL))
  );

  CREATE TABLE IF NOT EXISTS recurring_rules (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('income', 'expense')),
    amount REAL NOT NULL CHECK(amount > 0),
    category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
    bucket TEXT CHECK(bucket IN ('needs', 'wants')),
    frequency TEXT NOT NULL CHECK(frequency IN ('weekly', 'monthly')),
    next_due_on TEXT NOT NULL,
    due_day INTEGER CHECK(due_day BETWEEN 1 AND 31),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0, 1)),
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_budgets_period ON budgets(period_year, period_month);
  CREATE INDEX IF NOT EXISTS idx_budgets_category ON budgets(category_id);
  CREATE INDEX IF NOT EXISTS idx_recurring_due ON recurring_rules(next_due_on);
  CREATE INDEX IF NOT EXISTS idx_recurring_active ON recurring_rules(is_active);
`;

export const SQL_DROP_ALL = `
  DROP TABLE IF EXISTS budgets;
  DROP TABLE IF EXISTS recurring_rules;
  DROP TABLE IF EXISTS debt_payments;
  DROP TABLE IF EXISTS ledger_entries;
  DROP TABLE IF EXISTS transactions;
  DROP TABLE IF EXISTS savings_targets;
  DROP TABLE IF EXISTS debts;
  DROP TABLE IF EXISTS categories;
  DROP TABLE IF EXISTS accounts;
  DROP TABLE IF EXISTS bills;
  DROP TABLE IF EXISTS expense_categories;
  DROP TABLE IF EXISTS removed_default_categories;
`;

export interface SeedCategory {
  id: string;
  name: string;
  kind: CategoryKind;
  bucket: Bucket | null;
  systemKey: SystemCategoryKey | null;
  sortOrder: number;
}

export const AUTO_CATEGORY_IDS = {
  debtPayment: 'cat-debt-payment',
  debtReceivable: 'cat-debt-receivable',
} as const;

export function isAutoCategory(id: string | null | undefined): boolean {
  return id === AUTO_CATEGORY_IDS.debtPayment || id === AUTO_CATEGORY_IDS.debtReceivable;
}

export const SEED_CATEGORIES: SeedCategory[] = [
  { id: 'cat-income-gaji', name: 'Gaji', kind: 'income', bucket: null, systemKey: null, sortOrder: 1 },
  { id: 'cat-income-freelance', name: 'Freelance', kind: 'income', bucket: null, systemKey: null, sortOrder: 2 },
  { id: 'cat-income-bonus', name: 'Bonus', kind: 'income', bucket: null, systemKey: null, sortOrder: 3 },
  { id: 'cat-income-investasi', name: 'Investasi', kind: 'income', bucket: null, systemKey: null, sortOrder: 4 },
  { id: 'cat-income-lainnya', name: 'Lainnya', kind: 'income', bucket: null, systemKey: null, sortOrder: 5 },
  { id: 'cat-system-bunga', name: 'Bunga Bank', kind: 'income', bucket: null, systemKey: 'bunga_bank', sortOrder: 99 },
  { id: AUTO_CATEGORY_IDS.debtReceivable, name: 'Terima Piutang', kind: 'income', bucket: null, systemKey: null, sortOrder: 6 },

  { id: 'cat-needs-makan', name: 'Makan & Minum', kind: 'expense', bucket: 'needs', systemKey: null, sortOrder: 1 },
  { id: 'cat-needs-groceries', name: 'Belanja Bulanan', kind: 'expense', bucket: 'needs', systemKey: null, sortOrder: 2 },
  { id: 'cat-needs-transport', name: 'Transport & Bensin', kind: 'expense', bucket: 'needs', systemKey: null, sortOrder: 3 },
  { id: 'cat-needs-tagihan', name: 'Tagihan & Listrik', kind: 'expense', bucket: 'needs', systemKey: null, sortOrder: 4 },
  { id: 'cat-needs-kesehatan', name: 'Kesehatan & Obat', kind: 'expense', bucket: 'needs', systemKey: null, sortOrder: 5 },
  { id: 'cat-needs-pendidikan', name: 'Pendidikan', kind: 'expense', bucket: 'needs', systemKey: null, sortOrder: 6 },
  { id: 'cat-needs-zakat', name: 'Zakat & Donasi', kind: 'expense', bucket: 'needs', systemKey: null, sortOrder: 7 },

  { id: 'cat-wants-hiburan', name: 'Hiburan & Nonton', kind: 'expense', bucket: 'wants', systemKey: null, sortOrder: 1 },
  { id: 'cat-wants-belanja', name: 'Belanja & Fashion', kind: 'expense', bucket: 'wants', systemKey: null, sortOrder: 2 },
  { id: 'cat-wants-kuliner', name: 'Jajan & Kopi', kind: 'expense', bucket: 'wants', systemKey: null, sortOrder: 3 },
  { id: 'cat-wants-hobi', name: 'Hobi & Gadget', kind: 'expense', bucket: 'wants', systemKey: null, sortOrder: 4 },
  { id: 'cat-wants-liburan', name: 'Liburan & Healing', kind: 'expense', bucket: 'wants', systemKey: null, sortOrder: 5 },
  { id: 'cat-wants-langganan', name: 'Langganan Streaming', kind: 'expense', bucket: 'wants', systemKey: null, sortOrder: 6 },
  { id: 'cat-wants-lainnya', name: 'Lainnya', kind: 'expense', bucket: 'wants', systemKey: null, sortOrder: 7 },

  { id: 'cat-system-purifikasi', name: 'Purifikasi Bunga', kind: 'expense', bucket: 'needs', systemKey: 'purifikasi_bunga', sortOrder: 99 },
  { id: AUTO_CATEGORY_IDS.debtPayment, name: 'Bayar Utang', kind: 'expense', bucket: 'needs', systemKey: null, sortOrder: 98 },
];

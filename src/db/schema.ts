// Database Table Schemas & TypeScript Types

export interface Account {
  id: string;
  name: string;
  type: 'cash' | 'bank' | 'e-wallet' | 'investment';
  balance: number;
  color: string;
  isIncludedInNetWorth: number; // 0 or 1 (SQLite boolean)
}

export interface Transaction {
  id: string;
  accountId: string;
  amount: number;
  type: 'income' | 'expense' | 'transfer' | 'adjustment';
  category: string;
  date: string; // ISO string
  note: string;
  receiptImagePath?: string;
  billId?: string; // Link to bills table
  debtId?: string; // Link to debts table
  toAccountId?: string; // For transfer transactions: destination account
  categoryId?: string; // Link to expense_categories table (expense only)
  bucket?: 'needs' | 'wants'; // Denormalized bucket from expense_categories
}

export interface Bill {
  id: string;
  title: string;
  amount: number;
  dueDate: number; // day of month 1-31
  frequency: 'monthly' | 'yearly';
  isPaid: number;
  category: string;
  lastPaidDate?: string; // ISO string, tracks last payment date for auto-reset
}

export interface Debt {
  id: string;
  personName: string;
  type: 'debt' | 'receivable';
  amount: number;
  dueDate: string;
  isSettled: number;
  notes: string;
  paidAmount: number; // Tracks installment payments, auto-settled when paidAmount >= amount
  bucket?: 'needs' | 'wants';
}

export interface SavingsTarget {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  category: 'emergency_fund' | 'purchase' | 'investment';
}

export interface ExpenseCategory {
  id: string;
  name: string;
  bucket: 'needs' | 'wants';
  icon?: string;
  sortOrder: number;
}

// SQL Schema Definitions
export const SQL_CREATE_TABLES = `
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('cash', 'bank', 'e-wallet', 'investment')),
    balance REAL NOT NULL DEFAULT 0,
    color TEXT NOT NULL,
    isIncludedInNetWorth INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS expense_categories (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    bucket TEXT NOT NULL CHECK(bucket IN ('needs', 'wants')),
    icon TEXT,
    sortOrder INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY NOT NULL,
    accountId TEXT NOT NULL,
    amount REAL NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense', 'transfer', 'adjustment')),
    category TEXT NOT NULL,
    date TEXT NOT NULL,
    note TEXT,
    receiptImagePath TEXT,
    billId TEXT,
    debtId TEXT,
    toAccountId TEXT,
    categoryId TEXT,
    bucket TEXT CHECK(bucket IN ('needs', 'wants')),
    FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE,
    FOREIGN KEY (toAccountId) REFERENCES accounts(id) ON DELETE SET NULL,
    FOREIGN KEY (billId) REFERENCES bills(id) ON DELETE SET NULL,
    FOREIGN KEY (debtId) REFERENCES debts(id) ON DELETE SET NULL,
    FOREIGN KEY (categoryId) REFERENCES expense_categories(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS bills (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    dueDate INTEGER NOT NULL CHECK(dueDate >= 1 AND dueDate <= 31),
    frequency TEXT NOT NULL CHECK(frequency IN ('monthly', 'yearly')),
    isPaid INTEGER NOT NULL DEFAULT 0,
    category TEXT NOT NULL,
    lastPaidDate TEXT
  );

  CREATE TABLE IF NOT EXISTS debts (
    id TEXT PRIMARY KEY NOT NULL,
    personName TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('debt', 'receivable')),
    amount REAL NOT NULL,
    dueDate TEXT NOT NULL,
    isSettled INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    paidAmount REAL NOT NULL DEFAULT 0,
    bucket TEXT CHECK(bucket IN ('needs', 'wants'))
  );

  CREATE TABLE IF NOT EXISTS savings_targets (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    targetAmount REAL NOT NULL,
    currentAmount REAL NOT NULL DEFAULT 0,
    targetDate TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('emergency_fund', 'purchase', 'investment'))
  );
`;
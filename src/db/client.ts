import type { SQLiteDatabase } from 'expo-sqlite';
import {
  DB_VERSION,
  SEED_CATEGORIES,
  SQL_CREATE_ERP_TABLES,
  SQL_CREATE_TABLES,
} from './schema';

type ColumnSpec = {
  table: string;
  column: string;
  definition: string;
};

/**
 * Columns that were added to existing tables over the app's history. Older
 * databases get them via `ALTER TABLE ADD COLUMN` instead of a destructive
 * rebuild, so user data always survives an upgrade.
 */
const REQUIRED_COLUMNS: ColumnSpec[] = [
  { table: 'accounts', column: 'color', definition: "TEXT NOT NULL DEFAULT '#6B6F76'" },
  { table: 'accounts', column: 'include_in_net_worth', definition: 'INTEGER NOT NULL DEFAULT 1' },
  { table: 'categories', column: 'bucket', definition: 'TEXT' },
  { table: 'categories', column: 'system_key', definition: 'TEXT' },
  { table: 'categories', column: 'sort_order', definition: 'INTEGER NOT NULL DEFAULT 0' },
  { table: 'transactions', column: 'bucket', definition: 'TEXT' },
  { table: 'transactions', column: 'debt_id', definition: 'TEXT' },
  { table: 'debts', column: 'bucket', definition: 'TEXT' },
  { table: 'debts', column: 'due_on', definition: 'TEXT' },
  { table: 'debts', column: 'settled_at', definition: 'TEXT' },
  { table: 'debt_payments', column: 'note', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'savings_targets', column: 'target_on', definition: 'TEXT' },
];

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL');
  await db.execAsync('PRAGMA foreign_keys = ON');

  const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = version?.user_version ?? 0;

  if (currentVersion === DB_VERSION) {
    // Idempotent safety net: never drops data.
    await db.execAsync(SQL_CREATE_TABLES);
    return;
  }

  if (currentVersion === 0) {
    await db.execAsync(SQL_CREATE_TABLES);
    await seedCategories(db);
    await db.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
    return;
  }

  // Existing install: additive, non-destructive migration.
  await db.execAsync(SQL_CREATE_TABLES);
  await ensureColumns(db);

  if (currentVersion < 8) {
    await db.execAsync(SQL_CREATE_ERP_TABLES);
    await seedCategories(db);
  }

  await db.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
}

async function ensureColumns(db: SQLiteDatabase): Promise<void> {
  const tables = new Set<string>();
  for (const spec of REQUIRED_COLUMNS) {
    if (tables.has(spec.table)) continue;
    tables.add(spec.table);
    const columns = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${spec.table})`);
    if (columns.length === 0) continue;
    const existing = new Set(columns.map((column) => column.name));
    for (const column of REQUIRED_COLUMNS.filter((item) => item.table === spec.table)) {
      if (existing.has(column.column)) continue;
      await db.execAsync(`ALTER TABLE ${column.table} ADD COLUMN ${column.column} ${column.definition}`);
    }
  }
}

async function seedCategories(db: SQLiteDatabase): Promise<void> {
  for (const category of SEED_CATEGORIES) {
    await db.runAsync(
      'INSERT OR IGNORE INTO categories (id, name, kind, bucket, system_key, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [
        category.id,
        category.name,
        category.kind,
        category.bucket,
        category.systemKey,
        category.sortOrder,
      ]
    );
  }
}

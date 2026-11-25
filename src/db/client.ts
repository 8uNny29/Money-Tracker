import type { SQLiteDatabase } from 'expo-sqlite';
import { DB_VERSION, SEED_CATEGORIES, SQL_CREATE_TABLES, SQL_DROP_ALL } from './schema';

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL');
  await db.execAsync('PRAGMA foreign_keys = ON');

  const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = version?.user_version ?? 0;

  if (currentVersion < DB_VERSION) {
    await db.execAsync(SQL_DROP_ALL);
    await db.execAsync(SQL_CREATE_TABLES);
    await seedCategories(db);
    await db.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
  } else {
    await db.execAsync(SQL_CREATE_TABLES);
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

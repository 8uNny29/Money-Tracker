import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { SQL_CREATE_TABLES } from './schema';

const CURRENT_DB_VERSION = 6;

async function migrateToV2(db: SQLiteDatabase) {
  console.log('🔄 Migrating database to version 2...');
  
  // Add new columns to transactions table
  await db.execAsync(`
    ALTER TABLE transactions ADD COLUMN billId TEXT;
    ALTER TABLE transactions ADD COLUMN debtId TEXT;
  `);
  
  // Add new column to bills table
  await db.execAsync(`
    ALTER TABLE bills ADD COLUMN lastPaidDate TEXT;
  `);
  
  // Add new column to debts table
  await db.execAsync(`
    ALTER TABLE debts ADD COLUMN paidAmount REAL NOT NULL DEFAULT 0;
  `);
  
  console.log('✅ Migration to version 2 complete');
}

async function migrateToV3(db: SQLiteDatabase) {
  console.log('🔄 Migrating database to version 3...');

  // Add toAccountId column to transactions table for transfer support
  await db.execAsync(`
    ALTER TABLE transactions ADD COLUMN toAccountId TEXT;
  `);

  console.log('✅ Migration to version 3 complete');
}

async function migrateToV4(db: SQLiteDatabase) {
  console.log('🔄 Migrating database to version 4...');

  // Create expense_categories table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS expense_categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      bucket TEXT NOT NULL CHECK(bucket IN ('needs', 'wants')),
      icon TEXT,
      sortOrder INTEGER NOT NULL DEFAULT 0
    );
  `);

  // Seed default categories
  const defaultCategories = [
    // Needs
    { id: 'cat-needs-makan', name: 'Makan & Minum', bucket: 'needs', sortOrder: 1 },
    { id: 'cat-needs-groceries', name: 'Belanja Bulanan', bucket: 'needs', sortOrder: 2 },
    { id: 'cat-needs-transport', name: 'Transport & Bensin', bucket: 'needs', sortOrder: 3 },
    { id: 'cat-needs-tagihan', name: 'Tagihan & Listrik', bucket: 'needs', sortOrder: 4 },
    { id: 'cat-needs-kesehatan', name: 'Kesehatan & Obat', bucket: 'needs', sortOrder: 5 },
    { id: 'cat-needs-pendidikan', name: 'Pendidikan', bucket: 'needs', sortOrder: 6 },
    { id: 'cat-needs-zakat', name: 'Zakat & Donasi', bucket: 'needs', sortOrder: 7 },
    // Wants
    { id: 'cat-wants-hiburan', name: 'Hiburan & Nonton', bucket: 'wants', sortOrder: 1 },
    { id: 'cat-wants-belanja', name: 'Belanja & Fashion', bucket: 'wants', sortOrder: 2 },
    { id: 'cat-wants-kuliner', name: 'Jajan & Kopi', bucket: 'wants', sortOrder: 3 },
    { id: 'cat-wants-hobi', name: 'Hobi & Gadget', bucket: 'wants', sortOrder: 4 },
    { id: 'cat-wants-liburan', name: 'Liburan & Healing', bucket: 'wants', sortOrder: 5 },
    { id: 'cat-wants-langganan', name: 'Langganan Streaming', bucket: 'wants', sortOrder: 6 },
    { id: 'cat-wants-lainnya', name: 'Lainnya', bucket: 'wants', sortOrder: 7 },
  ];

  for (const cat of defaultCategories) {
    await db.runAsync(
      'INSERT OR IGNORE INTO expense_categories (id, name, bucket, sortOrder) VALUES (?, ?, ?, ?)',
      [cat.id, cat.name, cat.bucket, cat.sortOrder]
    );
  }

  console.log('✅ Migration to version 4 complete');
}

// Default sub-categories. Seeded with fixed ids so user edits (rename/bucket
// change) survive app updates: INSERT OR IGNORE keeps the existing row.
// Ids the user deleted are tombstoned in removed_default_categories so they
// do not come back on the next launch.
const DEFAULT_CATEGORIES = [
  { id: 'cat-needs-makan', name: 'Makan & Minum', bucket: 'needs', sortOrder: 1 },
  { id: 'cat-needs-groceries', name: 'Belanja Bulanan', bucket: 'needs', sortOrder: 2 },
  { id: 'cat-needs-transport', name: 'Transport & Bensin', bucket: 'needs', sortOrder: 3 },
  { id: 'cat-needs-tagihan', name: 'Tagihan & Listrik', bucket: 'needs', sortOrder: 4 },
  { id: 'cat-needs-kesehatan', name: 'Kesehatan & Obat', bucket: 'needs', sortOrder: 5 },
  { id: 'cat-needs-pendidikan', name: 'Pendidikan', bucket: 'needs', sortOrder: 6 },
  { id: 'cat-needs-zakat', name: 'Zakat & Donasi', bucket: 'needs', sortOrder: 7 },
  { id: 'cat-wants-hiburan', name: 'Hiburan & Nonton', bucket: 'wants', sortOrder: 1 },
  { id: 'cat-wants-belanja', name: 'Belanja & Fashion', bucket: 'wants', sortOrder: 2 },
  { id: 'cat-wants-kuliner', name: 'Jajan & Kopi', bucket: 'wants', sortOrder: 3 },
  { id: 'cat-wants-hobi', name: 'Hobi & Gadget', bucket: 'wants', sortOrder: 4 },
  { id: 'cat-wants-liburan', name: 'Liburan & Healing', bucket: 'wants', sortOrder: 5 },
  { id: 'cat-wants-langganan', name: 'Langganan Streaming', bucket: 'wants', sortOrder: 6 },
  { id: 'cat-wants-lainnya', name: 'Lainnya', bucket: 'wants', sortOrder: 7 },
];

async function ensureDefaultCategories(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS removed_default_categories (
      id TEXT PRIMARY KEY NOT NULL
    );
  `);

  const removed = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM removed_default_categories'
  );
  const removedIds = new Set(removed.map((r) => r.id));

  for (const cat of DEFAULT_CATEGORIES) {
    if (removedIds.has(cat.id)) continue;
    await db.runAsync(
      'INSERT OR IGNORE INTO expense_categories (id, name, bucket, sortOrder) VALUES (?, ?, ?, ?)',
      [cat.id, cat.name, cat.bucket, cat.sortOrder]
    );
  }
}

async function migrateToV5(db: SQLiteDatabase) {
  console.log('🔄 Migrating database to version 5...');

  // Add categoryId and bucket columns to transactions table idempotently
  try {
    await db.execAsync('ALTER TABLE transactions ADD COLUMN categoryId TEXT;');
  } catch (e) {
    console.log('Column categoryId may already exist, continuing...', e);
  }

  try {
    await db.execAsync('ALTER TABLE transactions ADD COLUMN bucket TEXT;');
  } catch (e) {
    console.log('Column bucket may already exist, continuing...', e);
  }

  console.log('✅ Migration to version 5 complete');
}

async function migrateToV6(db: SQLiteDatabase) {
  console.log('🔄 Migrating database to version 6...');

  try {
    await db.execAsync('ALTER TABLE debts ADD COLUMN bucket TEXT;');
  } catch (e) {
    console.log('Column bucket on debts may already exist, continuing...', e);
  }

  console.log('✅ Migration to version 6 complete');
}

export async function initializeDatabase(db: SQLiteDatabase) {
  try {
    // Enable WAL mode for better concurrent performance
    await db.execAsync('PRAGMA journal_mode = WAL');
    await db.execAsync('PRAGMA foreign_keys = ON');
    
    // Create all tables (if not exists)
    await db.execAsync(SQL_CREATE_TABLES);
    
    // Get current database version
    const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const currentVersion = result?.user_version || 0;
    
    console.log(`📊 Current database version: ${currentVersion}`);
    
    // Run migrations if needed
    if (currentVersion < CURRENT_DB_VERSION) {
      if (currentVersion < 2) {
        await migrateToV2(db);
      }
      if (currentVersion < 3) {
        await migrateToV3(db);
      }
      if (currentVersion < 4) {
        await migrateToV4(db);
      }
      if (currentVersion < 5) {
        await migrateToV5(db);
      }
      if (currentVersion < 6) {
        await migrateToV6(db);
      }

      // Update version
      await db.execAsync(`PRAGMA user_version = ${CURRENT_DB_VERSION}`);
      console.log(`✅ Database updated to version ${CURRENT_DB_VERSION}`);
    } else {
      console.log('✅ Database is up to date');
    }

    // Ensure default categories exist (idempotent, respects user deletions)
    await ensureDefaultCategories(db);

    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

export { SQLiteProvider };
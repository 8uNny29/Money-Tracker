import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { SQL_CREATE_TABLES } from './schema';

const CURRENT_DB_VERSION = 3;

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
      
      // Update version
      await db.execAsync(`PRAGMA user_version = ${CURRENT_DB_VERSION}`);
      console.log(`✅ Database updated to version ${CURRENT_DB_VERSION}`);
    } else {
      console.log('✅ Database is up to date');
    }
    
    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

export { SQLiteProvider };
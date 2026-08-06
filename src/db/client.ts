import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { SQL_CREATE_TABLES } from './schema';

export async function initializeDatabase(db: SQLiteDatabase) {
  try {
    // Enable WAL mode for better concurrent performance
    await db.execAsync('PRAGMA journal_mode = WAL');
    await db.execAsync('PRAGMA foreign_keys = ON');
    
    // Create all tables
    await db.execAsync(SQL_CREATE_TABLES);
    
    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

export { SQLiteProvider };

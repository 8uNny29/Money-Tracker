import { DatabaseSync } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Adapter that gives the app's repositories a node:sqlite database with the
 * same async surface as expo-sqlite. Only the methods the data layer uses are
 * implemented; anything else should fail loudly instead of silently passing.
 */
export function createTestDatabase(): SQLiteDatabase {
  const db = new DatabaseSync(':memory:');
  let transactionDepth = 0;

  const adapter = {
    execAsync: async (sql: string) => {
      db.exec(sql);
    },
    runAsync: async (sql: string, params: unknown[] = []) => {
      const result = db.prepare(sql).run(...(params as never[]));
      return { lastInsertRowId: Number(result.lastInsertRowid), changes: result.changes };
    },
    getFirstAsync: async (sql: string, params: unknown[] = []) => {
      const row = db.prepare(sql).get(...(params as never[]));
      return row ?? null;
    },
    getAllAsync: async (sql: string, params: unknown[] = []) => {
      return db.prepare(sql).all(...(params as never[]));
    },
    withTransactionAsync: async (task: () => Promise<void>) => {
      const isOuter = transactionDepth === 0;
      if (isOuter) db.exec('BEGIN');
      transactionDepth += 1;
      try {
        await task();
        transactionDepth -= 1;
        if (isOuter) db.exec('COMMIT');
      } catch (error) {
        transactionDepth -= 1;
        if (isOuter) db.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => db.close(),
  };

  return adapter as unknown as SQLiteDatabase;
}

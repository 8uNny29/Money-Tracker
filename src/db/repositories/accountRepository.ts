import { generateUUID } from '@/src/utils/uuid';
import { useSQLiteContext } from 'expo-sqlite';
import type { Account } from '../schema';

export function useAccountRepository() {
  const db = useSQLiteContext();

  const getAllAccounts = async (): Promise<Account[]> => {
    return await db.getAllAsync<Account>('SELECT * FROM accounts ORDER BY name ASC');
  };

  const getAccountById = async (id: string): Promise<Account | null> => {
    return await db.getFirstAsync<Account>('SELECT * FROM accounts WHERE id = ?', [id]);
  };

  const createAccount = async (account: Omit<Account, 'id'>): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO accounts (id, name, type, balance, color, isIncludedInNetWorth) VALUES (?, ?, ?, ?, ?, ?)',
      [id, account.name, account.type, account.balance, account.color, account.isIncludedInNetWorth]
    );
    return id;
  };

  const updateAccount = async (id: string, account: Partial<Account>): Promise<void> => {
    const fields = Object.keys(account).filter(k => k !== 'id');
    const values = fields.map(k => (account as any)[k]);
    const setClause = fields.map(f => `${f} = ?`).join(', ');
    
    await db.runAsync(
      `UPDATE accounts SET ${setClause} WHERE id = ?`,
      [...values, id]
    );
  };

  const deleteAccount = async (id: string): Promise<void> => {
    // Check if account has transactions
    const txCount = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM transactions WHERE accountId = ?',
      [id]
    );
    
    if (txCount && txCount.count > 0) {
      throw new Error('Cannot delete account with existing transactions');
    }
    
    await db.runAsync('DELETE FROM accounts WHERE id = ?', [id]);
  };

  const updateBalance = async (id: string, amount: number, isIncome: boolean): Promise<void> => {
    const operator = isIncome ? '+' : '-';
    await db.runAsync(
      `UPDATE accounts SET balance = balance ${operator} ? WHERE id = ?`,
      [Math.abs(amount), id]
    );
  };

  return {
    getAllAccounts,
    getAccountById,
    createAccount,
    updateAccount,
    deleteAccount,
    updateBalance,
  };
}

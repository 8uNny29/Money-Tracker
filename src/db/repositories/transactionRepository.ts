import { generateUUID } from '@/src/utils/uuid';
import { BUNGA_BANK_CATEGORY, PURIFIKASI_CATEGORY } from '@/src/utils/purification';
import { useSQLiteContext } from 'expo-sqlite';
import type { Transaction, Account } from '../schema';

export function useTransactionRepository() {
  const db = useSQLiteContext();

  const getAllTransactions = async (): Promise<Transaction[]> => {
    return await db.getAllAsync<Transaction>('SELECT * FROM transactions ORDER BY date DESC');
  };

  const getTransactionsByAccount = async (accountId: string): Promise<Transaction[]> => {
    return await db.getAllAsync<Transaction>(
      'SELECT * FROM transactions WHERE accountId = ? ORDER BY date DESC',
      [accountId]
    );
  };

  const getTransactionsByDateRange = async (startDate: string, endDate: string): Promise<Transaction[]> => {
    return await db.getAllAsync<Transaction>(
      'SELECT * FROM transactions WHERE date >= ? AND date <= ? ORDER BY date DESC',
      [startDate, endDate]
    );
  };

  const getTransactionsByType = async (type: 'income' | 'expense'): Promise<Transaction[]> => {
    return await db.getAllAsync<Transaction>(
      'SELECT * FROM transactions WHERE type = ? ORDER BY date DESC',
      [type]
    );
  };

  const getLinkedTransactions = async (filter: 'bill' | 'debt' | 'manual'): Promise<Transaction[]> => {
    if (filter === 'bill') {
      return await db.getAllAsync<Transaction>(
        'SELECT * FROM transactions WHERE billId IS NOT NULL ORDER BY date DESC'
      );
    } else if (filter === 'debt') {
      return await db.getAllAsync<Transaction>(
        'SELECT * FROM transactions WHERE debtId IS NOT NULL ORDER BY date DESC'
      );
    } else {
      return await db.getAllAsync<Transaction>(
        'SELECT * FROM transactions WHERE billId IS NULL AND debtId IS NULL ORDER BY date DESC'
      );
    }
  };

  const createTransaction = async (transaction: Omit<Transaction, 'id'>): Promise<string> => {
    const id = generateUUID();

    await db.withTransactionAsync(async () => {
      // Insert transaction
      await db.runAsync(
        'INSERT INTO transactions (id, accountId, amount, type, category, date, note, receiptImagePath, billId, debtId, toAccountId, categoryId, bucket) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          id,
          transaction.accountId,
          transaction.amount,
          transaction.type,
          transaction.category,
          transaction.date,
          transaction.note || '',
          transaction.receiptImagePath || null,
          transaction.billId || null,
          transaction.debtId || null,
          transaction.toAccountId || null,
          transaction.categoryId || null,
          transaction.bucket || null,
        ]
      );

      // Update account balance
      const isIncome = transaction.type === 'income';
      const operator = isIncome ? '+' : '-';
      await db.runAsync(
        `UPDATE accounts SET balance = balance ${operator} ? WHERE id = ?`,
        [Math.abs(transaction.amount), transaction.accountId]
      );
    });

    return id;
  };

  const deleteTransaction = async (id: string): Promise<void> => {
    await db.withTransactionAsync(async () => {
      // Get transaction details first
      const tx = await db.getFirstAsync<Transaction>(
        'SELECT * FROM transactions WHERE id = ?',
        [id]
      );
      
      if (!tx) throw new Error('Transaction not found');
      
      // Reverse balance update based on type
      if (tx.type === 'transfer') {
        // For transfer: reverse both accounts
        await db.runAsync(
          'UPDATE accounts SET balance = balance + ? WHERE id = ?',
          [Math.abs(tx.amount), tx.accountId]
        );
        if (tx.toAccountId) {
          await db.runAsync(
            'UPDATE accounts SET balance = balance - ? WHERE id = ?',
            [Math.abs(tx.amount), tx.toAccountId]
          );
        }
      } else {
        const isIncome = tx.type === 'income';
        const operator = isIncome ? '-' : '+'; // Reverse the operation
        await db.runAsync(
          `UPDATE accounts SET balance = balance ${operator} ? WHERE id = ?`,
          [Math.abs(tx.amount), tx.accountId]
        );
      }
      
      // Delete transaction
      await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
    });
  };

  const getTotalByType = async (type: 'income' | 'expense', startDate?: string, endDate?: string): Promise<number> => {
    // Dana non-halal selalu dikecualikan dari income/expense walau type-nya cocok
    let query = 'SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = ? AND category NOT IN (?, ?)';
    const params: any[] = [type, BUNGA_BANK_CATEGORY, PURIFIKASI_CATEGORY];

    if (startDate && endDate) {
      query += ' AND date >= ? AND date <= ?';
      params.push(startDate, endDate);
    }

    const result = await db.getFirstAsync<{ total: number }>(query, params);
    return result?.total || 0;
  };

  const getExpenseTotalByBucket = async (bucket: 'needs' | 'wants', startDate?: string, endDate?: string): Promise<number> => {
    let query = 'SELECT COALESCE(SUM(amount),0) as total FROM transactions WHERE bucket = ? AND type = \"expense\"';
    const params: any[] = [bucket];
    if (startDate && endDate) {
      query += ' AND date >= ? AND date <= ?';
      params.push(startDate, endDate);
    }
    const result = await db.getFirstAsync<{ total: number }>(query, params);
    return result?.total || 0;
  };

  const getExpenseBreakdown = async (startDate?: string, endDate?: string): Promise<Record<string, { bucket: string; total: number; }>> => {
    // Returns map categoryId -> { bucket, total }
    let query = 'SELECT categoryId, bucket, COALESCE(SUM(amount),0) as total FROM transactions WHERE type = \"expense\"';
    const params: any[] = [];
    if (startDate && endDate) {
      query += ' AND date >= ? AND date <= ?';
      params.push(startDate, endDate);
    }
    query += ' GROUP BY categoryId, bucket';
    const rows = await db.getAllAsync<any>(query, params);
    const map: Record<string, { bucket: string; total: number }> = {};
    rows.forEach(row => {
      map[row.categoryId || row.bucket] = { bucket: row.bucket, total: row.total };
    });
    return map;
  };

  const getPendingPurification = async (): Promise<number> => {
    const result = await db.getFirstAsync<{ pending: number }>(
      'SELECT COALESCE(SUM(CASE WHEN category = ? THEN amount WHEN category = ? THEN -amount ELSE 0 END), 0) as pending FROM transactions',
      [BUNGA_BANK_CATEGORY, PURIFIKASI_CATEGORY]
    );
    return result?.pending || 0;
  };

  const createTransfer = async (
    fromAccountId: string,
    toAccountId: string,
    amount: number,
    note: string,
    date: string
  ): Promise<string> => {
    const id = generateUUID();

    await db.withTransactionAsync(async () => {
      // Check if source account has sufficient balance
      const sourceBalance = await db.getFirstAsync<{ balance: number }>(
        'SELECT balance FROM accounts WHERE id = ?',
        [fromAccountId]
      );

      if (!sourceBalance || sourceBalance.balance < amount) {
        throw new Error('Insufficient balance');
      }

      // Create single transfer transaction
      await db.runAsync(
        'INSERT INTO transactions (id, accountId, amount, type, category, date, note, toAccountId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [id, fromAccountId, amount, 'transfer', 'Transfer', date, note, toAccountId]
      );

      // Update balances for both accounts
      await db.runAsync('UPDATE accounts SET balance = balance - ? WHERE id = ?', [amount, fromAccountId]);
      await db.runAsync('UPDATE accounts SET balance = balance + ? WHERE id = ?', [amount, toAccountId]);
    });

    return id;
  };

  return {
    getAllTransactions,
    getTransactionsByAccount,
    getTransactionsByDateRange,
    getTransactionsByType,
    getLinkedTransactions,
    createTransaction,
    deleteTransaction,
    getTotalByType,
    getPendingPurification,
    createTransfer,
    getExpenseTotalByBucket,
    getExpenseBreakdown,
  };
}
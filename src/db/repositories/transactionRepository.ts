import { generateUUID } from '@/src/utils/uuid';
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
        'INSERT INTO transactions (id, accountId, amount, type, category, date, note, receiptImagePath, billId, debtId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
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
        // For transfer: determine if this is "from" or "to" by category
        const isTransferOut = tx.category.startsWith('Transfer ke');
        const operator = isTransferOut ? '+' : '-'; // Reverse the transfer
        await db.runAsync(
          `UPDATE accounts SET balance = balance ${operator} ? WHERE id = ?`,
          [Math.abs(tx.amount), tx.accountId]
        );
      } else {
        // For income/expense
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
    let query = 'SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = ?';
    const params: any[] = [type];
    
    if (startDate && endDate) {
      query += ' AND date >= ? AND date <= ?';
      params.push(startDate, endDate);
    }
    
    const result = await db.getFirstAsync<{ total: number }>(query, params);
    return result?.total || 0;
  };

  const createTransfer = async (
    fromAccountId: string,
    toAccountId: string,
    amount: number,
    note: string,
    date: string
  ): Promise<{ fromTxId: string; toTxId: string }> => {
    const fromTxId = generateUUID();
    const toTxId = generateUUID();

    await db.withTransactionAsync(async () => {
      // Get account names for category labels
      const fromAccount = await db.getFirstAsync<Account>(
        'SELECT name FROM accounts WHERE id = ?',
        [fromAccountId]
      );
      const toAccount = await db.getFirstAsync<Account>(
        'SELECT name FROM accounts WHERE id = ?',
        [toAccountId]
      );

      if (!fromAccount || !toAccount) {
        throw new Error('Account not found');
      }

      // Check if source account has sufficient balance
      const sourceBalance = await db.getFirstAsync<{ balance: number }>(
        'SELECT balance FROM accounts WHERE id = ?',
        [fromAccountId]
      );

      if (!sourceBalance || sourceBalance.balance < amount) {
        throw new Error('Insufficient balance');
      }

      // Create transfer-out transaction (from source)
      await db.runAsync(
        'INSERT INTO transactions (id, accountId, amount, type, category, date, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [fromTxId, fromAccountId, amount, 'transfer', `Transfer ke ${toAccount.name}`, date, note]
      );

      // Create transfer-in transaction (to destination)
      await db.runAsync(
        'INSERT INTO transactions (id, accountId, amount, type, category, date, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [toTxId, toAccountId, amount, 'transfer', `Transfer dari ${fromAccount.name}`, date, note]
      );

      // Update balances
      await db.runAsync('UPDATE accounts SET balance = balance - ? WHERE id = ?', [amount, fromAccountId]);
      await db.runAsync('UPDATE accounts SET balance = balance + ? WHERE id = ?', [amount, toAccountId]);
    });

    return { fromTxId, toTxId };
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
    createTransfer,
  };
}
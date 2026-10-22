import { generateUUID } from '@/src/utils/uuid';
import { useSQLiteContext } from 'expo-sqlite';
import type { Debt } from '../schema';

export function useDebtRepository() {
  const db = useSQLiteContext();

  const getAllDebts = async (): Promise<Debt[]> => {
    return await db.getAllAsync<Debt>('SELECT * FROM debts ORDER BY dueDate ASC');
  };

  const getActiveDebts = async (): Promise<Debt[]> => {
    return await db.getAllAsync<Debt>('SELECT * FROM debts WHERE isSettled = 0 ORDER BY dueDate ASC');
  };

  const getDebtsByType = async (type: 'debt' | 'receivable'): Promise<Debt[]> => {
    return await db.getAllAsync<Debt>(
      'SELECT * FROM debts WHERE type = ? ORDER BY dueDate ASC',
      [type]
    );
  };

  const createDebt = async (debt: Omit<Debt, 'id'>): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO debts (id, personName, type, amount, dueDate, isSettled, notes, paidAmount, bucket) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        debt.personName,
        debt.type,
        debt.amount,
        debt.dueDate,
        debt.isSettled,
        debt.notes,
        debt.paidAmount || 0,
        debt.bucket || null,
      ]
    );
    return id;
  };

  const updateDebt = async (id: string, debt: Partial<Debt>): Promise<void> => {
    const fields = Object.keys(debt).filter(k => k !== 'id');
    const values = fields.map(k => (debt as any)[k]);
    const setClause = fields.map(f => `${f} = ?`).join(', ');
    
    await db.runAsync(
      `UPDATE debts SET ${setClause} WHERE id = ?`,
      [...values, id]
    );
  };

  const deleteDebt = async (id: string): Promise<void> => {
    await db.runAsync('DELETE FROM debts WHERE id = ?', [id]);
  };

  const toggleSettledStatus = async (id: string): Promise<void> => {
    await db.runAsync('UPDATE debts SET isSettled = NOT isSettled WHERE id = ?', [id]);
  };

  const addPayment = async (id: string, paymentAmount: number): Promise<void> => {
    const debt = await db.getFirstAsync<Debt>('SELECT * FROM debts WHERE id = ?', [id]);
    if (!debt) throw new Error('Debt not found');

    const newPaidAmount = debt.paidAmount + paymentAmount;
    const isSettled = newPaidAmount >= debt.amount ? 1 : 0;

    await db.runAsync(
      'UPDATE debts SET paidAmount = ?, isSettled = ? WHERE id = ?',
      [newPaidAmount, isSettled, id]
    );
  };

  const removePayment = async (id: string, paymentAmount: number): Promise<void> => {
    const debt = await db.getFirstAsync<Debt>('SELECT * FROM debts WHERE id = ?', [id]);
    if (!debt) throw new Error('Debt not found');

    const newPaidAmount = Math.max(0, debt.paidAmount - paymentAmount);
    const isSettled = newPaidAmount >= debt.amount ? 1 : 0;

    await db.runAsync(
      'UPDATE debts SET paidAmount = ?, isSettled = ? WHERE id = ?',
      [newPaidAmount, isSettled, id]
    );
  };

  const resetAllPayments = async (id: string): Promise<void> => {
    await db.runAsync(
      'UPDATE debts SET paidAmount = 0, isSettled = 0 WHERE id = ?',
      [id]
    );
  };

  const getRemainingAmount = async (id: string): Promise<number> => {
    const debt = await db.getFirstAsync<Debt>('SELECT amount, paidAmount FROM debts WHERE id = ?', [id]);
    if (!debt) return 0;
    return Math.max(0, debt.amount - debt.paidAmount);
  };

  const getTotalByType = async (type: 'debt' | 'receivable'): Promise<number> => {
    const result = await db.getFirstAsync<{ total: number }>(
      'SELECT COALESCE(SUM(amount - paidAmount), 0) as total FROM debts WHERE type = ? AND isSettled = 0',
      [type]
    );
    return result?.total || 0;
  };

  const getPaymentTransactions = async (debtId: string): Promise<any[]> => {
    return await db.getAllAsync(
      'SELECT * FROM transactions WHERE debtId = ? ORDER BY date DESC',
      [debtId]
    );
  };

  return {
    getAllDebts,
    getActiveDebts,
    getDebtsByType,
    createDebt,
    updateDebt,
    deleteDebt,
    toggleSettledStatus,
    addPayment,
    removePayment,
    resetAllPayments,
    getRemainingAmount,
    getTotalByType,
    getPaymentTransactions,
  };
}
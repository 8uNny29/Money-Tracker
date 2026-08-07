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
      'SELECT * FROM debts WHERE type = ? AND isSettled = 0 ORDER BY dueDate ASC',
      [type]
    );
  };

  const createDebt = async (debt: Omit<Debt, 'id'>): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO debts (id, personName, type, amount, dueDate, isSettled, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, debt.personName, debt.type, debt.amount, debt.dueDate, debt.isSettled, debt.notes]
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

  const getTotalByType = async (type: 'debt' | 'receivable'): Promise<number> => {
    const result = await db.getFirstAsync<{ total: number }>(
      'SELECT COALESCE(SUM(amount), 0) as total FROM debts WHERE type = ? AND isSettled = 0',
      [type]
    );
    return result?.total || 0;
  };

  return {
    getAllDebts,
    getActiveDebts,
    getDebtsByType,
    createDebt,
    updateDebt,
    deleteDebt,
    toggleSettledStatus,
    getTotalByType,
  };
}
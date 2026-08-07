import { generateUUID } from '@/src/utils/uuid';
import { useSQLiteContext } from 'expo-sqlite';
import type { SavingsTarget } from '../schema';

export function useSavingsTargetRepository() {
  const db = useSQLiteContext();

  const getAllTargets = async (): Promise<SavingsTarget[]> => {
    return await db.getAllAsync<SavingsTarget>('SELECT * FROM savings_targets ORDER BY targetDate ASC');
  };

  const getActiveTargets = async (): Promise<SavingsTarget[]> => {
    return await db.getAllAsync<SavingsTarget>(
      'SELECT * FROM savings_targets WHERE currentAmount < targetAmount ORDER BY targetDate ASC'
    );
  };

  const getTargetById = async (id: string): Promise<SavingsTarget | null> => {
    return await db.getFirstAsync<SavingsTarget>('SELECT * FROM savings_targets WHERE id = ?', [id]);
  };

  const createTarget = async (target: Omit<SavingsTarget, 'id'>): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO savings_targets (id, name, targetAmount, currentAmount, targetDate, category) VALUES (?, ?, ?, ?, ?, ?)',
      [id, target.name, target.targetAmount, target.currentAmount, target.targetDate, target.category]
    );
    return id;
  };

  const updateTarget = async (id: string, target: Partial<SavingsTarget>): Promise<void> => {
    const fields = Object.keys(target).filter(k => k !== 'id');
    const values = fields.map(k => (target as any)[k]);
    const setClause = fields.map(f => `${f} = ?`).join(', ');
    
    await db.runAsync(
      `UPDATE savings_targets SET ${setClause} WHERE id = ?`,
      [...values, id]
    );
  };

  const deleteTarget = async (id: string): Promise<void> => {
    await db.runAsync('DELETE FROM savings_targets WHERE id = ?', [id]);
  };

  const addToTarget = async (id: string, amount: number): Promise<void> => {
    await db.runAsync(
      'UPDATE savings_targets SET currentAmount = currentAmount + ? WHERE id = ?',
      [amount, id]
    );
  };

  return {
    getAllTargets,
    getActiveTargets,
    getTargetById,
    createTarget,
    updateTarget,
    deleteTarget,
    addToTarget,
  };
}
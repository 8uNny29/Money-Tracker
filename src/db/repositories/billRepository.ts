import { generateUUID } from '@/src/utils/uuid';
import { useSQLiteContext } from 'expo-sqlite';
import type { Bill } from '../schema';

export function useBillRepository() {
  const db = useSQLiteContext();

  const getAllBills = async (): Promise<Bill[]> => {
    return await db.getAllAsync<Bill>('SELECT * FROM bills ORDER BY dueDate ASC');
  };

  const getUnpaidBills = async (): Promise<Bill[]> => {
    return await db.getAllAsync<Bill>('SELECT * FROM bills WHERE isPaid = 0 ORDER BY dueDate ASC');
  };

  const createBill = async (bill: Omit<Bill, 'id'>): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO bills (id, title, amount, dueDate, frequency, isPaid, category) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, bill.title, bill.amount, bill.dueDate, bill.frequency, bill.isPaid, bill.category]
    );
    return id;
  };

  const updateBill = async (id: string, bill: Partial<Bill>): Promise<void> => {
    const fields = Object.keys(bill).filter(k => k !== 'id');
    const values = fields.map(k => (bill as any)[k]);
    const setClause = fields.map(f => `${f} = ?`).join(', ');
    
    await db.runAsync(
      `UPDATE bills SET ${setClause} WHERE id = ?`,
      [...values, id]
    );
  };

  const deleteBill = async (id: string): Promise<void> => {
    await db.runAsync('DELETE FROM bills WHERE id = ?', [id]);
  };

  const togglePaidStatus = async (id: string): Promise<void> => {
    await db.runAsync('UPDATE bills SET isPaid = NOT isPaid WHERE id = ?', [id]);
  };

  return {
    getAllBills,
    getUnpaidBills,
    createBill,
    updateBill,
    deleteBill,
    togglePaidStatus,
  };
}
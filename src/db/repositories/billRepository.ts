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
      'INSERT INTO bills (id, title, amount, dueDate, frequency, isPaid, category, lastPaidDate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, bill.title, bill.amount, bill.dueDate, bill.frequency, bill.isPaid, bill.category, bill.lastPaidDate || null]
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

  const markAsPaid = async (id: string, paidDate: string): Promise<void> => {
    await db.runAsync(
      'UPDATE bills SET isPaid = 1, lastPaidDate = ? WHERE id = ?',
      [paidDate, id]
    );
  };

  const markAsUnpaid = async (id: string): Promise<void> => {
    await db.runAsync(
      'UPDATE bills SET isPaid = 0 WHERE id = ?',
      [id]
    );
  };

  const autoResetPaidBills = async (): Promise<void> => {
    const today = new Date();
    const currentDay = today.getDate();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    const paidBills = await db.getAllAsync<Bill>('SELECT * FROM bills WHERE isPaid = 1 AND lastPaidDate IS NOT NULL');

    for (const bill of paidBills) {
      if (!bill.lastPaidDate) continue;

      const lastPaid = new Date(bill.lastPaidDate);
      let shouldReset = false;

      if (bill.frequency === 'monthly') {
        // Reset if current month/year is after last paid month/year
        // OR if same month but current day >= dueDate and last paid day < dueDate
        const lastPaidMonth = lastPaid.getMonth();
        const lastPaidYear = lastPaid.getFullYear();

        if (currentYear > lastPaidYear || (currentYear === lastPaidYear && currentMonth > lastPaidMonth)) {
          shouldReset = true;
        } else if (currentYear === lastPaidYear && currentMonth === lastPaidMonth) {
          // Same month: reset only if we've passed the due date and last payment was before due date
          if (currentDay >= bill.dueDate && lastPaid.getDate() < bill.dueDate) {
            shouldReset = true;
          }
        }
      } else if (bill.frequency === 'yearly') {
        // Reset if current year is after last paid year
        // OR if same year but current month/day >= due month/day
        const lastPaidYear = lastPaid.getFullYear();
        if (currentYear > lastPaidYear) {
          shouldReset = true;
        } else if (currentYear === lastPaidYear) {
          const dueMonth = currentMonth; // Assume due in current month for simplicity
          if (currentMonth > lastPaid.getMonth() || (currentMonth === lastPaid.getMonth() && currentDay >= bill.dueDate && lastPaid.getDate() < bill.dueDate)) {
            shouldReset = true;
          }
        }
      }

      if (shouldReset) {
        await markAsUnpaid(bill.id);
      }
    }
  };

  return {
    getAllBills,
    getUnpaidBills,
    createBill,
    updateBill,
    deleteBill,
    togglePaidStatus,
    markAsPaid,
    markAsUnpaid,
    autoResetPaidBills,
  };
}
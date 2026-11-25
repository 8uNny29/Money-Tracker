import type { SQLiteDatabase } from 'expo-sqlite';
import { generateUUID } from '../../lib/uuid';
import type { SavingsCategory, SavingsTarget, SavingsTargetInput } from '../../db/types';

type TargetRow = {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_on: string | null;
  category: SavingsCategory;
  created_at: string;
};

function mapTarget(row: TargetRow): SavingsTarget {
  return {
    id: row.id,
    name: row.name,
    targetAmount: row.target_amount,
    currentAmount: row.current_amount,
    targetOn: row.target_on,
    category: row.category,
    createdAt: row.created_at,
  };
}

export function createTargetRepository(db: SQLiteDatabase) {
  const list = async (): Promise<SavingsTarget[]> => {
    const rows = await db.getAllAsync<TargetRow>(
      'SELECT * FROM savings_targets ORDER BY target_on ASC, created_at ASC'
    );
    return rows.map(mapTarget);
  };

  const insert = async (input: SavingsTargetInput): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO savings_targets (id, name, target_amount, current_amount, target_on, category) VALUES (?, ?, ?, ?, ?, ?)',
      [
        id,
        input.name.trim(),
        input.targetAmount,
        input.currentAmount,
        input.targetOn,
        input.category,
      ]
    );
    return id;
  };

  const addFunds = async (id: string, amount: number): Promise<void> => {
    await db.runAsync(
      'UPDATE savings_targets SET current_amount = current_amount + ? WHERE id = ?',
      [amount, id]
    );
  };

  const remove = async (id: string): Promise<void> => {
    await db.runAsync('DELETE FROM savings_targets WHERE id = ?', [id]);
  };

  return { list, insert, addFunds, remove };
}

export type TargetRepository = ReturnType<typeof createTargetRepository>;

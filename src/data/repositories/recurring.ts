import type { SQLiteDatabase } from 'expo-sqlite';
import { generateUUID } from '../../lib/uuid';
import type {
  Bucket,
  RecurringFrequency,
  RecurringRule,
  RecurringRuleInput,
} from '../../db/types';

type RecurringRow = {
  id: string;
  name: string;
  kind: 'income' | 'expense';
  amount: number;
  category_id: string | null;
  account_id: string | null;
  bucket: Bucket | null;
  frequency: RecurringFrequency;
  next_due_on: string;
  due_day: number | null;
  is_active: number;
  note: string;
  created_at: string;
};

const SELECT_RULES = `
  SELECT id, name, kind, amount, category_id, account_id, bucket, frequency,
         next_due_on, due_day, is_active, note, created_at
  FROM recurring_rules
`;

function mapRule(row: RecurringRow): RecurringRule {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    amount: row.amount,
    categoryId: row.category_id,
    accountId: row.account_id,
    bucket: row.bucket,
    frequency: row.frequency,
    nextDueOn: row.next_due_on,
    dueDay: row.due_day,
    isActive: row.is_active === 1,
    note: row.note,
    createdAt: row.created_at,
  };
}

export function createRecurringRepository(db: SQLiteDatabase) {
  const list = async (): Promise<RecurringRule[]> => {
    const rows = await db.getAllAsync<RecurringRow>(
      `${SELECT_RULES} ORDER BY is_active DESC, next_due_on ASC, name COLLATE NOCASE ASC`
    );
    return rows.map(mapRule);
  };

  const listActive = async (): Promise<RecurringRule[]> => {
    const rows = await db.getAllAsync<RecurringRow>(
      `${SELECT_RULES} WHERE is_active = 1 ORDER BY next_due_on ASC`
    );
    return rows.map(mapRule);
  };

  const getById = async (id: string): Promise<RecurringRule | null> => {
    const row = await db.getFirstAsync<RecurringRow>(`${SELECT_RULES} WHERE id = ?`, [id]);
    return row ? mapRule(row) : null;
  };

  const insert = async (input: RecurringRuleInput): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      `INSERT INTO recurring_rules
        (id, name, kind, amount, category_id, account_id, bucket, frequency, next_due_on, due_day, is_active, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.name.trim(),
        input.kind,
        input.amount,
        input.categoryId ?? null,
        input.accountId ?? null,
        input.bucket ?? null,
        input.frequency,
        input.nextDueOn,
        input.dueDay ?? null,
        input.isActive ? 1 : 0,
        input.note?.trim() ?? '',
      ]
    );
    return id;
  };

  const update = async (id: string, input: RecurringRuleInput): Promise<void> => {
    await db.runAsync(
      `UPDATE recurring_rules
       SET name = ?, kind = ?, amount = ?, category_id = ?, account_id = ?, bucket = ?,
           frequency = ?, next_due_on = ?, due_day = ?, is_active = ?, note = ?
       WHERE id = ?`,
      [
        input.name.trim(),
        input.kind,
        input.amount,
        input.categoryId ?? null,
        input.accountId ?? null,
        input.bucket ?? null,
        input.frequency,
        input.nextDueOn,
        input.dueDay ?? null,
        input.isActive ? 1 : 0,
        input.note?.trim() ?? '',
        id,
      ]
    );
  };

  const advanceNextDue = async (
    id: string,
    nextDueOn: string,
    dueDay?: number | null
  ): Promise<void> => {
    await db.runAsync('UPDATE recurring_rules SET next_due_on = ?, due_day = ? WHERE id = ?', [
      nextDueOn,
      dueDay ?? null,
      id,
    ]);
  };

  const toggleActive = async (id: string, isActive: boolean): Promise<void> => {
    await db.runAsync('UPDATE recurring_rules SET is_active = ? WHERE id = ?', [
      isActive ? 1 : 0,
      id,
    ]);
  };

  const remove = async (id: string): Promise<void> => {
    await db.runAsync('DELETE FROM recurring_rules WHERE id = ?', [id]);
  };

  return { list, listActive, getById, insert, update, advanceNextDue, toggleActive, remove };
}

export type RecurringRepository = ReturnType<typeof createRecurringRepository>;

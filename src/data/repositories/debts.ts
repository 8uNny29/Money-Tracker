import type { SQLiteDatabase } from 'expo-sqlite';
import { generateUUID } from '../../lib/uuid';
import type { Bucket, Debt, DebtDirection, DebtInput, DebtPayment } from '../../db/types';

type DebtRow = {
  id: string;
  person_name: string;
  direction: DebtDirection;
  principal: number;
  bucket: Bucket | null;
  due_on: string | null;
  note: string;
  settled_at: string | null;
  created_at: string;
  paid_amount: number;
};

type PaymentRow = {
  id: string;
  debt_id: string;
  transaction_id: string;
  amount: number;
  paid_on: string;
  note: string;
  account_id: string;
  created_at: string;
};

const SELECT_DEBTS = `
  SELECT
    d.id,
    d.person_name,
    d.direction,
    d.principal,
    d.bucket,
    d.due_on,
    d.note,
    d.settled_at,
    d.created_at,
    COALESCE(SUM(p.amount), 0) AS paid_amount
  FROM debts d
  LEFT JOIN debt_payments p ON p.debt_id = d.id
`;

function mapDebt(row: DebtRow): Debt {
  const paidAmount = row.paid_amount;
  return {
    id: row.id,
    personName: row.person_name,
    direction: row.direction,
    principal: row.principal,
    bucket: row.bucket,
    dueOn: row.due_on,
    note: row.note,
    settledAt: row.settled_at,
    createdAt: row.created_at,
    paidAmount,
    remaining: Math.max(0, row.principal - paidAmount),
  };
}

export function createDebtRepository(db: SQLiteDatabase) {
  const list = async (direction?: DebtDirection): Promise<Debt[]> => {
    const rows = direction
      ? await db.getAllAsync<DebtRow>(
          `${SELECT_DEBTS} WHERE d.direction = ? GROUP BY d.id ORDER BY d.due_on ASC, d.created_at ASC`,
          [direction]
        )
      : await db.getAllAsync<DebtRow>(
          `${SELECT_DEBTS} GROUP BY d.id ORDER BY d.due_on ASC, d.created_at ASC`
        );
    return rows.map(mapDebt);
  };

  const getById = async (id: string): Promise<Debt | null> => {
    const row = await db.getFirstAsync<DebtRow>(`${SELECT_DEBTS} WHERE d.id = ? GROUP BY d.id`, [id]);
    return row ? mapDebt(row) : null;
  };

  const insert = async (input: DebtInput): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO debts (id, person_name, direction, principal, bucket, due_on, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        input.personName.trim(),
        input.direction,
        input.principal,
        input.bucket,
        input.dueOn,
        input.note.trim(),
      ]
    );
    return id;
  };

  const remove = async (id: string): Promise<void> => {
    await db.runAsync('DELETE FROM debts WHERE id = ?', [id]);
  };

  const markSettled = async (id: string, settledAt: string | null): Promise<void> => {
    await db.runAsync('UPDATE debts SET settled_at = ? WHERE id = ?', [settledAt, id]);
  };

  const listPayments = async (debtId: string): Promise<DebtPayment[]> => {
    const rows = await db.getAllAsync<PaymentRow>(
      `SELECT p.id, p.debt_id, p.transaction_id, p.amount, p.paid_on, p.note, p.created_at,
              COALESCE(le.account_id, '') AS account_id
       FROM debt_payments p
       LEFT JOIN ledger_entries le ON le.transaction_id = p.transaction_id AND le.delta <> 0
       WHERE p.debt_id = ?
       ORDER BY p.paid_on DESC, p.created_at DESC`,
      [debtId]
    );
    return rows.map((row) => ({
      id: row.id,
      debtId: row.debt_id,
      transactionId: row.transaction_id,
      amount: row.amount,
      paidOn: row.paid_on,
      note: row.note,
      accountId: row.account_id,
      createdAt: row.created_at,
    }));
  };

  const insertPayment = async (input: {
    debtId: string;
    transactionId: string;
    amount: number;
    paidOn: string;
    note: string;
  }): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO debt_payments (id, debt_id, transaction_id, amount, paid_on, note) VALUES (?, ?, ?, ?, ?, ?)',
      [id, input.debtId, input.transactionId, input.amount, input.paidOn, input.note.trim()]
    );
    return id;
  };

  const removePaymentByTransaction = async (transactionId: string): Promise<void> => {
    await db.runAsync('DELETE FROM debt_payments WHERE transaction_id = ?', [transactionId]);
  };

  const totalRemaining = async (direction: DebtDirection): Promise<number> => {
    const row = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(d.principal - COALESCE(p.paid, 0)), 0) AS total
       FROM debts d
       LEFT JOIN (
         SELECT debt_id, SUM(amount) AS paid FROM debt_payments GROUP BY debt_id
       ) p ON p.debt_id = d.id
       WHERE d.direction = ? AND d.settled_at IS NULL`,
      [direction]
    );
    return row?.total ?? 0;
  };

  const listAllPayments = async (): Promise<DebtPayment[]> => {
    const rows = await db.getAllAsync<PaymentRow>(
      `SELECT p.id, p.debt_id, p.transaction_id, p.amount, p.paid_on, p.note, p.created_at,
              COALESCE(le.account_id, '') AS account_id
       FROM debt_payments p
       LEFT JOIN ledger_entries le ON le.transaction_id = p.transaction_id AND le.delta <> 0
       ORDER BY p.paid_on DESC`
    );
    return rows.map((row) => ({
      id: row.id,
      debtId: row.debt_id,
      transactionId: row.transaction_id,
      amount: row.amount,
      paidOn: row.paid_on,
      note: row.note,
      accountId: row.account_id,
      createdAt: row.created_at,
    }));
  };

  return {
    list,
    getById,
    insert,
    remove,
    markSettled,
    listPayments,
    insertPayment,
    removePaymentByTransaction,
    totalRemaining,
    listAllPayments,
  };
}

export type DebtRepository = ReturnType<typeof createDebtRepository>;

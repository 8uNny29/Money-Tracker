import type { SQLiteDatabase } from 'expo-sqlite';
import { generateUUID } from '../../lib/uuid';
import type {
  Bucket,
  LedgerEntry,
  Transaction,
  TransactionInput,
  TransactionKind,
} from '../../db/types';

type TransactionRow = {
  id: string;
  kind: TransactionKind;
  occurred_on: string;
  category_id: string | null;
  category_name: string | null;
  system_key: string | null;
  bucket: Bucket | null;
  note: string;
  debt_id: string | null;
  created_at: string;
};

type EntryRow = {
  id: string;
  transaction_id: string;
  account_id: string;
  delta: number;
};

type TotalRow = { total: number };

const SELECT_TRANSACTIONS = `
  SELECT
    t.id,
    t.kind,
    t.occurred_on,
    t.category_id,
    c.name AS category_name,
    c.system_key,
    t.bucket,
    t.note,
    t.debt_id,
    t.created_at
  FROM transactions t
  LEFT JOIN categories c ON c.id = t.category_id
`;

function mapTransaction(row: TransactionRow, entries: LedgerEntry[]): Transaction {
  return {
    id: row.id,
    kind: row.kind,
    occurredOn: row.occurred_on,
    categoryId: row.category_id,
    categoryName: row.category_name,
    systemKey: row.system_key,
    bucket: row.bucket,
    note: row.note,
    debtId: row.debt_id,
    createdAt: row.created_at,
    entries,
  };
}

export function createTransactionRepository(db: SQLiteDatabase) {
  const loadEntries = async (transactionIds: string[]): Promise<Map<string, LedgerEntry[]>> => {
    const map = new Map<string, LedgerEntry[]>();
    if (transactionIds.length === 0) return map;

    const placeholders = transactionIds.map(() => '?').join(', ');
    const rows = await db.getAllAsync<EntryRow>(
      `SELECT id, transaction_id, account_id, delta FROM ledger_entries WHERE transaction_id IN (${placeholders})`,
      transactionIds
    );
    for (const row of rows) {
      const list = map.get(row.transaction_id) ?? [];
      list.push({
        id: row.id,
        transactionId: row.transaction_id,
        accountId: row.account_id,
        delta: row.delta,
      });
      map.set(row.transaction_id, list);
    }
    return map;
  };

  const withEntries = async (rows: TransactionRow[]): Promise<Transaction[]> => {
    const entryMap = await loadEntries(rows.map((row) => row.id));
    return rows.map((row) => mapTransaction(row, entryMap.get(row.id) ?? []));
  };

  const listByRange = async (start: string, end: string): Promise<Transaction[]> => {
    const rows = await db.getAllAsync<TransactionRow>(
      `${SELECT_TRANSACTIONS} WHERE t.occurred_on >= ? AND t.occurred_on <= ? ORDER BY t.occurred_on DESC, t.created_at DESC`,
      [start, end]
    );
    return withEntries(rows);
  };

  const listAll = async (): Promise<Transaction[]> => {
    const rows = await db.getAllAsync<TransactionRow>(
      `${SELECT_TRANSACTIONS} ORDER BY t.occurred_on DESC, t.created_at DESC`
    );
    return withEntries(rows);
  };

  const getById = async (id: string): Promise<Transaction | null> => {
    const row = await db.getFirstAsync<TransactionRow>(`${SELECT_TRANSACTIONS} WHERE t.id = ?`, [id]);
    if (!row) return null;
    const entries = await loadEntries([row.id]);
    return mapTransaction(row, entries.get(row.id) ?? []);
  };

  const insert = async (input: TransactionInput): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO transactions (id, kind, occurred_on, category_id, bucket, note, debt_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        input.kind,
        input.occurredOn,
        input.categoryId ?? null,
        input.bucket ?? null,
        input.note?.trim() ?? '',
        input.debtId ?? null,
      ]
    );

    for (const entry of input.entries) {
      await db.runAsync(
        'INSERT INTO ledger_entries (id, transaction_id, account_id, delta) VALUES (?, ?, ?, ?)',
        [generateUUID(), id, entry.accountId, entry.delta]
      );
    }

    return id;
  };

  const remove = async (id: string): Promise<void> => {
    await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
  };

  const totalByKind = async (
    kind: 'income' | 'expense',
    start: string,
    end: string
  ): Promise<number> => {
    const row = await db.getFirstAsync<TotalRow>(
      `SELECT COALESCE(SUM(le.delta), 0) AS total
       FROM transactions t
       JOIN ledger_entries le ON le.transaction_id = t.id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.kind = ?
         AND t.occurred_on >= ? AND t.occurred_on <= ?
         AND c.system_key IS NULL`,
      [kind, start, end]
    );
    return kind === 'expense' ? Math.abs(row?.total ?? 0) : (row?.total ?? 0);
  };

  const pendingPurification = async (): Promise<number> => {
    const row = await db.getFirstAsync<TotalRow>(
      `SELECT COALESCE(SUM(le.delta), 0) AS total
       FROM transactions t
       JOIN ledger_entries le ON le.transaction_id = t.id
       JOIN categories c ON c.id = t.category_id
       WHERE c.system_key IN ('bunga_bank', 'purifikasi_bunga')`
    );
    return row?.total ?? 0;
  };

  return {
    listByRange,
    listAll,
    getById,
    insert,
    remove,
    totalByKind,
    pendingPurification,
  };
}

export type TransactionRepository = ReturnType<typeof createTransactionRepository>;

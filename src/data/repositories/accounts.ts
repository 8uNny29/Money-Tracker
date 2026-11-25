import type { SQLiteDatabase } from 'expo-sqlite';
import { generateUUID } from '../../lib/uuid';
import type { Account, AccountInput } from '../../db/types';

type AccountRow = {
  id: string;
  name: string;
  type: Account['type'];
  opening_balance: number;
  balance: number;
  color: string;
  include_in_net_worth: number;
  created_at: string;
};

const SELECT_ACCOUNTS = `
  SELECT
    a.id,
    a.name,
    a.type,
    a.opening_balance,
    a.opening_balance + COALESCE(SUM(le.delta), 0) AS balance,
    a.color,
    a.include_in_net_worth,
    a.created_at
  FROM accounts a
  LEFT JOIN ledger_entries le ON le.account_id = a.id
`;

function mapAccount(row: AccountRow): Account {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    openingBalance: row.opening_balance,
    balance: row.balance,
    color: row.color,
    includeInNetWorth: row.include_in_net_worth === 1,
    createdAt: row.created_at,
  };
}

export function createAccountRepository(db: SQLiteDatabase) {
  const list = async (): Promise<Account[]> => {
    const rows = await db.getAllAsync<AccountRow>(
      `${SELECT_ACCOUNTS} GROUP BY a.id ORDER BY a.name COLLATE NOCASE ASC`
    );
    return rows.map(mapAccount);
  };

  const getById = async (id: string): Promise<Account | null> => {
    const row = await db.getFirstAsync<AccountRow>(
      `${SELECT_ACCOUNTS} WHERE a.id = ? GROUP BY a.id`,
      [id]
    );
    return row ? mapAccount(row) : null;
  };

  const insert = async (input: AccountInput): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO accounts (id, name, type, opening_balance, color, include_in_net_worth) VALUES (?, ?, ?, ?, ?, ?)',
      [
        id,
        input.name.trim(),
        input.type,
        input.openingBalance,
        input.color,
        input.includeInNetWorth ? 1 : 0,
      ]
    );
    return id;
  };

  const update = async (id: string, input: AccountInput): Promise<void> => {
    await db.runAsync(
      'UPDATE accounts SET name = ?, type = ?, opening_balance = ?, color = ?, include_in_net_worth = ? WHERE id = ?',
      [
        input.name.trim(),
        input.type,
        input.openingBalance,
        input.color,
        input.includeInNetWorth ? 1 : 0,
        id,
      ]
    );
  };

  const hasEntries = async (id: string): Promise<boolean> => {
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM ledger_entries WHERE account_id = ?',
      [id]
    );
    return (row?.count ?? 0) > 0;
  };

  const remove = async (id: string): Promise<void> => {
    await db.runAsync('DELETE FROM accounts WHERE id = ?', [id]);
  };

  const listRaw = async (): Promise<Account[]> => list();

  return { list, getById, insert, update, hasEntries, remove, listRaw };
}

export type AccountRepository = ReturnType<typeof createAccountRepository>;

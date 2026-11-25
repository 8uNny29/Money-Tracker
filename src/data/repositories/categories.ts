import type { SQLiteDatabase } from 'expo-sqlite';
import { generateUUID } from '../../lib/uuid';
import type { Bucket, Category, CategoryInput, CategoryKind } from '../../db/types';

type CategoryRow = {
  id: string;
  name: string;
  kind: CategoryKind;
  bucket: Bucket | null;
  system_key: string | null;
  sort_order: number;
  created_at: string;
};

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    bucket: row.bucket,
    systemKey: row.system_key,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

const SELECT_CATEGORIES = `
  SELECT id, name, kind, bucket, system_key, sort_order, created_at
  FROM categories
`;

export function createCategoryRepository(db: SQLiteDatabase) {
  const list = async (kind?: CategoryKind): Promise<Category[]> => {
    const rows = kind
      ? await db.getAllAsync<CategoryRow>(
          `${SELECT_CATEGORIES} WHERE kind = ? ORDER BY bucket ASC, sort_order ASC, name COLLATE NOCASE ASC`,
          [kind]
        )
      : await db.getAllAsync<CategoryRow>(
          `${SELECT_CATEGORIES} ORDER BY kind ASC, bucket ASC, sort_order ASC, name COLLATE NOCASE ASC`
        );
    return rows.map(mapCategory);
  };

  const insert = async (input: CategoryInput): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO categories (id, name, kind, bucket, sort_order) VALUES (?, ?, ?, ?, ?)',
      [id, input.name.trim(), input.kind, input.bucket, input.sortOrder]
    );
    return id;
  };

  const update = async (id: string, input: CategoryInput): Promise<void> => {
    await db.runAsync(
      'UPDATE categories SET name = ?, kind = ?, bucket = ?, sort_order = ? WHERE id = ?',
      [input.name.trim(), input.kind, input.bucket, input.sortOrder, id]
    );
  };

  const isUsed = async (id: string): Promise<boolean> => {
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM transactions WHERE category_id = ?',
      [id]
    );
    return (row?.count ?? 0) > 0;
  };

  const remove = async (id: string): Promise<void> => {
    await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
  };

  return { list, insert, update, isUsed, remove };
}

export type CategoryRepository = ReturnType<typeof createCategoryRepository>;

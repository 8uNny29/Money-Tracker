import { useMemo } from 'react';
import { generateUUID } from '@/src/utils/uuid';
import { useSQLiteContext } from 'expo-sqlite';
import type { ExpenseCategory } from '../schema';

export function useCategoryRepository() {
  const db = useSQLiteContext();
  return useMemo(() => buildCategoryRepository(db), [db]);
}

function buildCategoryRepository(db: ReturnType<typeof useSQLiteContext>) {

  const getAllCategories = async (): Promise<ExpenseCategory[]> => {
    return await db.getAllAsync<ExpenseCategory>(
      'SELECT * FROM expense_categories ORDER BY bucket ASC, sortOrder ASC, name ASC'
    );
  };

  const getCategoriesByBucket = async (bucket: 'needs' | 'wants'): Promise<ExpenseCategory[]> => {
    return await db.getAllAsync<ExpenseCategory>(
      'SELECT * FROM expense_categories WHERE bucket = ? ORDER BY sortOrder ASC, name ASC',
      [bucket]
    );
  };

  const getCategoryById = async (id: string): Promise<ExpenseCategory | null> => {
    return await db.getFirstAsync<ExpenseCategory>(
      'SELECT * FROM expense_categories WHERE id = ?',
      [id]
    );
  };

  const createCategory = async (category: Omit<ExpenseCategory, 'id'>): Promise<string> => {
    const id = generateUUID();
    await db.runAsync(
      'INSERT INTO expense_categories (id, name, bucket, icon, sortOrder) VALUES (?, ?, ?, ?, ?)',
      [id, category.name.trim(), category.bucket, category.icon || null, category.sortOrder || 0]
    );
    return id;
  };

  const updateCategory = async (id: string, category: Partial<ExpenseCategory>): Promise<void> => {
    const fields = Object.keys(category).filter((k) => k !== 'id');
    const values = fields.map((k) => (category as any)[k]);
    const setClause = fields.map((f) => `${f} = ?`).join(', ');

    await db.runAsync(
      `UPDATE expense_categories SET ${setClause} WHERE id = ?`,
      [...values, id]
    );
  };

  const deleteCategory = async (id: string): Promise<void> => {
    // Check if category is used in any transactions (by name or id)
    const category = await getCategoryById(id);
    if (!category) return;

    const txCount = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM transactions WHERE category = ? OR category = ?',
      [id, category.name]
    );

    if (txCount && txCount.count > 0) {
      throw new Error(`Tidak bisa menghapus: ada ${txCount.count} transaksi terkait kategori ini`);
    }

    await db.runAsync('DELETE FROM expense_categories WHERE id = ?', [id]);
  };

  return {
    getAllCategories,
    getCategoriesByBucket,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}

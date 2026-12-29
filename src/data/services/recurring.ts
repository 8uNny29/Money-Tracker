import type { SQLiteDatabase } from 'expo-sqlite';
import { isPositiveMoney, roundMoney } from '../../lib/money';
import { todayISO } from '../../lib/date';
import { collectDueItems, nextDueDate, type DueItem } from '../../lib/recurring';
import type { RecurringRuleInput } from '../../db/types';
import { createAccountRepository } from '../repositories/accounts';
import { createCategoryRepository } from '../repositories/categories';
import { createDebtRepository } from '../repositories/debts';
import { createRecurringRepository } from '../repositories/recurring';
import { createTransactionRepository } from '../repositories/transactions';
import { DomainError } from './errors';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function createRecurringService(db: SQLiteDatabase) {
  const rules = createRecurringRepository(db);
  const accounts = createAccountRepository(db);
  const categories = createCategoryRepository(db);
  const debts = createDebtRepository(db);
  const transactions = createTransactionRepository(db);

  const validate = async (input: RecurringRuleInput): Promise<RecurringRuleInput> => {
    if (!input.name.trim()) throw new DomainError('Nama jadwal wajib diisi.');
    if (!isPositiveMoney(input.amount)) {
      throw new DomainError('Nominal harus lebih dari nol.');
    }
    if (!ISO_DATE.test(input.nextDueOn)) {
      throw new DomainError('Tanggal jatuh tempo harus berformat YYYY-MM-DD.');
    }
    if (!input.accountId) throw new DomainError('Pilih akun untuk jadwal ini.');
    const account = await accounts.getById(input.accountId);
    if (!account) throw new DomainError('Akun tidak ditemukan.');
    if (!input.categoryId) throw new DomainError('Pilih kategori transaksi.');
    const categoryList = await categories.list(input.kind);
    const category = categoryList.find((item) => item.id === input.categoryId);
    if (!category) throw new DomainError('Kategori tidak ditemukan.');
    return { ...input, amount: roundMoney(input.amount), name: input.name.trim() };
  };

  const create = async (input: RecurringRuleInput): Promise<string> => {
    return rules.insert(await validate(input));
  };

  const update = async (id: string, input: RecurringRuleInput): Promise<void> => {
    await rules.update(id, await validate(input));
  };

  const remove = async (id: string): Promise<void> => {
    await rules.remove(id);
  };

  const toggle = async (id: string, isActive: boolean): Promise<void> => {
    await rules.toggleActive(id, isActive);
  };

  const list = () => rules.list();
  const listActive = () => rules.listActive();
  const getById = (id: string) => rules.getById(id);

  /**
   * One-tap recording: writes the transaction, then advances the rule's next
   * due date by one frequency step. Runs atomically.
   */
  const recordNow = async (ruleId: string, occurredOn?: string): Promise<string> => {
    let createdId = '';
    await db.withTransactionAsync(async () => {
      const rule = await rules.getById(ruleId);
      if (!rule) throw new DomainError('Jadwal rutin tidak ditemukan.');
      if (!rule.accountId) throw new DomainError('Akun untuk jadwal ini sudah tidak ada.');
      if (!rule.categoryId) throw new DomainError('Kategori untuk jadwal ini sudah tidak ada.');

      const account = await accounts.getById(rule.accountId);
      if (!account) throw new DomainError('Akun tidak ditemukan.');
      if (rule.kind === 'expense' && account.balance < rule.amount) {
        throw new DomainError(`Saldo ${account.name} tidak cukup untuk transaksi ini.`);
      }

      const date = occurredOn ?? rule.nextDueOn ?? todayISO();
      const delta = rule.kind === 'income' ? rule.amount : -rule.amount;

      createdId = await transactions.insert({
        kind: rule.kind,
        occurredOn: date,
        categoryId: rule.categoryId,
        bucket: rule.kind === 'expense' ? rule.bucket ?? null : null,
        note: rule.note || rule.name,
        entries: [{ accountId: rule.accountId, delta }],
      });

      await rules.advanceNextDue(
        rule.id,
        nextDueDate(rule.nextDueOn, rule.frequency, rule.dueDay),
        rule.dueDay
      );
    });
    return createdId;
  };

  /** Recurring rules and open debts due within the next 7 days (including overdue). */
  const dueSoon = async (today = todayISO(), withinDays = 7): Promise<DueItem[]> => {
    const [activeRules, debtList] = await Promise.all([rules.listActive(), debts.list()]);
    return collectDueItems(activeRules, debtList, today, withinDays);
  };

  return { list, listActive, getById, create, update, remove, toggle, recordNow, dueSoon };
}

export type RecurringService = ReturnType<typeof createRecurringService>;

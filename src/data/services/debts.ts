import type { SQLiteDatabase } from 'expo-sqlite';
import { isPositiveMoney, roundMoney } from '../../lib/money';
import type { Debt, DebtInput } from '../../db/types';
import { AUTO_CATEGORY_IDS } from '../../db/schema';
import { createAccountRepository } from '../repositories/accounts';
import { createDebtRepository } from '../repositories/debts';
import { createTransactionRepository } from '../repositories/transactions';
import { DomainError } from './errors';

export interface PayDebtInput {
  debtId: string;
  accountId: string;
  amount: number;
  paidOn: string;
  note?: string;
}

export function createDebtService(db: SQLiteDatabase) {
  const debts = createDebtRepository(db);
  const transactions = createTransactionRepository(db);
  const accounts = createAccountRepository(db);

  const list = (direction?: Debt['direction']) => debts.list(direction);

  const create = async (input: DebtInput): Promise<string> => {
    if (!input.personName.trim()) throw new DomainError('Nama orang wajib diisi.');
    if (!isPositiveMoney(input.principal)) {
      throw new DomainError('Nominal utang harus lebih dari nol.');
    }
    return debts.insert({ ...input, principal: roundMoney(input.principal) });
  };

  const remove = async (id: string): Promise<void> => {
    await db.withTransactionAsync(async () => {
      const debt = await debts.getById(id);
      if (!debt) throw new DomainError('Utang tidak ditemukan.');

      const payments = await debts.listPayments(id);
      for (const payment of payments) {
        await transactions.remove(payment.transactionId);
      }
      await debts.remove(id);
    });
  };

  const pay = async (input: PayDebtInput): Promise<string> => {
    if (!isPositiveMoney(input.amount)) {
      throw new DomainError('Nominal pembayaran harus lebih dari nol.');
    }

    const amount = roundMoney(input.amount);
    let transactionId = '';

    await db.withTransactionAsync(async () => {
      const debt = await debts.getById(input.debtId);
      if (!debt) throw new DomainError('Utang tidak ditemukan.');
      if (debt.settledAt) throw new DomainError('Utang ini sudah lunas.');
      if (amount > debt.remaining) {
        throw new DomainError(
          `Nominal melebihi sisa ${debt.direction === 'owed_by_me' ? 'utang' : 'piutang'}.`
        );
      }

      const account = await accounts.getById(input.accountId);
      if (!account) throw new DomainError('Akun tidak ditemukan.');

      const isPaying = debt.direction === 'owed_by_me';
      const delta = isPaying ? -amount : amount;

      if (isPaying && account.balance < amount) {
        throw new DomainError(`Saldo ${account.name} tidak cukup untuk pembayaran ini.`);
      }

      const categoryName = isPaying ? 'Bayar Utang' : 'Terima Piutang';
      const categoryId = isPaying
        ? AUTO_CATEGORY_IDS.debtPayment
        : AUTO_CATEGORY_IDS.debtReceivable;

      transactionId = await transactions.insert({
        kind: isPaying ? 'expense' : 'income',
        occurredOn: input.paidOn,
        categoryId,
        bucket: isPaying ? debt.bucket ?? 'needs' : null,
        note: input.note ?? `${categoryName} - ${debt.personName}`,
        debtId: debt.id,
        entries: [{ accountId: input.accountId, delta }],
      });

      await debts.insertPayment({
        debtId: debt.id,
        transactionId,
        amount,
        paidOn: input.paidOn,
        note: input.note ?? '',
      });

      const paidAfter = debt.paidAmount + amount;
      if (paidAfter >= debt.principal) {
        await debts.markSettled(debt.id, input.paidOn);
      }
    });

    return transactionId;
  };

  const undoPayment = async (transactionId: string): Promise<void> => {
    await db.withTransactionAsync(async () => {
      const transaction = await transactions.getById(transactionId);
      if (!transaction || !transaction.debtId) {
        throw new DomainError('Pembayaran tidak ditemukan.');
      }

      await debts.removePaymentByTransaction(transactionId);
      await transactions.remove(transactionId);

      const debt = await debts.getById(transaction.debtId);
      if (debt) {
        const shouldSettle = debt.paidAmount >= debt.principal;
        await debts.markSettled(
          debt.id,
          shouldSettle ? debt.settledAt ?? transaction.occurredOn : null
        );
      }
    });
  };

  const payments = (debtId: string) => debts.listPayments(debtId);

  const totals = async () => ({
    owedByMe: await debts.totalRemaining('owed_by_me'),
    owedToMe: await debts.totalRemaining('owed_to_me'),
  });

  return { list, create, remove, pay, undoPayment, payments, totals };
}

export type DebtService = ReturnType<typeof createDebtService>;

import type { SQLiteDatabase } from 'expo-sqlite';
import { isPositiveMoney, roundMoney } from '../../lib/money';
import type { Bucket, Transaction, TransactionKind } from '../../db/types';
import { createAccountRepository } from '../repositories/accounts';
import { createTransactionRepository } from '../repositories/transactions';
import { DomainError } from './errors';

export interface RecordTransactionInput {
  kind: Exclude<TransactionKind, 'transfer' | 'adjustment'>;
  accountId: string;
  amount: number;
  categoryId: string;
  bucket?: Bucket | null;
  occurredOn: string;
  note?: string;
}

export interface TransferInput {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  occurredOn: string;
  note?: string;
}

export function createTransactionService(db: SQLiteDatabase) {
  const accounts = createAccountRepository(db);
  const transactions = createTransactionRepository(db);

  const record = async (input: RecordTransactionInput): Promise<string> => {
    if (!isPositiveMoney(input.amount)) {
      throw new DomainError('Nominal harus lebih dari nol.');
    }

    const amount = roundMoney(input.amount);
    const delta = input.kind === 'income' ? amount : -amount;
    let createdId = '';

    await db.withTransactionAsync(async () => {
      const account = await accounts.getById(input.accountId);
      if (!account) throw new DomainError('Akun tidak ditemukan.');

      if (delta < 0 && account.balance < amount) {
        throw new DomainError(`Saldo ${account.name} tidak cukup untuk transaksi ini.`);
      }

      createdId = await transactions.insert({
        kind: input.kind,
        occurredOn: input.occurredOn,
        categoryId: input.categoryId,
        bucket: input.bucket ?? null,
        note: input.note,
        entries: [{ accountId: input.accountId, delta }],
      });
    });

    return createdId;
  };

  const transfer = async (input: TransferInput): Promise<string> => {
    if (!isPositiveMoney(input.amount)) {
      throw new DomainError('Nominal transfer harus lebih dari nol.');
    }
    if (input.fromAccountId === input.toAccountId) {
      throw new DomainError('Akun sumber dan tujuan harus berbeda.');
    }

    const amount = roundMoney(input.amount);
    let createdId = '';

    await db.withTransactionAsync(async () => {
      const [from, to] = await Promise.all([
        accounts.getById(input.fromAccountId),
        accounts.getById(input.toAccountId),
      ]);
      if (!from || !to) throw new DomainError('Akun tidak ditemukan.');
      if (from.balance < amount) {
        throw new DomainError(
          `Saldo ${from.name} tidak cukup. Tersedia ${from.balance}, dibutuhkan ${amount}.`
        );
      }

      createdId = await transactions.insert({
        kind: 'transfer',
        occurredOn: input.occurredOn,
        note: input.note,
        entries: [
          { accountId: input.fromAccountId, delta: -amount },
          { accountId: input.toAccountId, delta: amount },
        ],
      });
    });

    return createdId;
  };

  const remove = async (id: string): Promise<void> => {
    await db.withTransactionAsync(async () => {
      const transaction = await transactions.getById(id);
      if (!transaction) throw new DomainError('Transaksi tidak ditemukan.');
      if (transaction.debtId) {
        throw new DomainError(
          'Transaksi ini terhubung ke pembayaran utang. Batalkan dari halaman Utang.'
        );
      }
      await transactions.remove(id);
    });
  };

  const adjustBalance = async (
    accountId: string,
    targetBalance: number,
    occurredOn: string
  ): Promise<string | null> => {
    const account = await accounts.getById(accountId);
    if (!account) throw new DomainError('Akun tidak ditemukan.');

    const difference = roundMoney(targetBalance - account.balance);
    if (Math.abs(difference) < 0.01) return null;

    let createdId: string | null = null;
    await db.withTransactionAsync(async () => {
      createdId = await transactions.insert({
        kind: 'adjustment',
        occurredOn,
        note: 'Penyesuaian saldo manual',
        entries: [{ accountId, delta: difference }],
      });
    });

    return createdId;
  };

  return { record, transfer, remove, adjustBalance };
}

export type TransactionService = ReturnType<typeof createTransactionService>;
export type { Transaction };

import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestDatabase } from '../../../test/sqlite-adapter';
import { initializeDatabase } from '../../db/client';
import { createServices } from '../../data/provider';

async function setup() {
  const db = createTestDatabase();
  await initializeDatabase(db);
  return { db, services: createServices(db) };
}

test('seed creates accounts-free categories and a working schema', async () => {
  const { services } = await setup();
  const categories = await services.categories.list();
  assert.ok(categories.length >= 20);
  assert.ok(categories.some((category) => category.systemKey === 'bunga_bank'));
  const accounts = await services.accounts.list();
  assert.equal(accounts.length, 0);
});

test('income and expense move the ledger balance', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 1000,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  const income = (await services.categories.list('income')).find(
    (category) => category.name === 'Gaji'
  )!;
  const expense = (await services.categories.list('expense')).find(
    (category) => category.name === 'Makan & Minum'
  )!;

  await services.transactionService.record({
    kind: 'income',
    accountId,
    amount: 500,
    categoryId: income.id,
    occurredOn: '2026-01-05',
  });
  await services.transactionService.record({
    kind: 'expense',
    accountId,
    amount: 200,
    categoryId: expense.id,
    bucket: 'needs',
    occurredOn: '2026-01-06',
  });

  const account = await services.accounts.getById(accountId);
  assert.equal(account?.balance, 1300);
});

test('expense beyond balance is rejected and leaves no partial row', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 100,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  const expense = (await services.categories.list('expense'))[0];

  await assert.rejects(
    services.transactionService.record({
      kind: 'expense',
      accountId,
      amount: 500,
      categoryId: expense.id,
      bucket: expense.bucket ?? 'needs',
      occurredOn: '2026-01-05',
    }),
    /tidak cukup/
  );

  const account = await services.accounts.getById(accountId);
  assert.equal(account?.balance, 100);
  assert.equal((await services.transactions.listAll()).length, 0);
});

test('transfer moves money between accounts atomically', async () => {
  const { services } = await setup();
  const fromId = await services.accounts.insert({
    name: 'Bank',
    type: 'bank',
    openingBalance: 1000,
    color: '#1D4ED8',
    includeInNetWorth: true,
  });
  const toId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 0,
    color: '#0F766E',
    includeInNetWorth: true,
  });

  await services.transactionService.transfer({
    fromAccountId: fromId,
    toAccountId: toId,
    amount: 250,
    occurredOn: '2026-01-07',
  });

  assert.equal((await services.accounts.getById(fromId))?.balance, 750);
  assert.equal((await services.accounts.getById(toId))?.balance, 250);

  const [transaction] = await services.transactions.listAll();
  assert.equal(transaction.kind, 'transfer');
  assert.equal(transaction.entries.length, 2);
  assert.equal(
    transaction.entries.reduce((total, entry) => total + entry.delta, 0),
    0
  );
});

test('deleting a transaction reverses its ledger entries', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 500,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  const income = (await services.categories.list('income'))[0];

  const transactionId = await services.transactionService.record({
    kind: 'income',
    accountId,
    amount: 300,
    categoryId: income.id,
    occurredOn: '2026-01-08',
  });
  assert.equal((await services.accounts.getById(accountId))?.balance, 800);

  await services.transactionService.remove(transactionId);
  assert.equal((await services.accounts.getById(accountId))?.balance, 500);
});

test('debt payment creates a linked transaction and can be undone', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 1000,
    color: '#0F766E',
    includeInNetWorth: true,
  });

  const debtId = await services.debtService.create({
    personName: 'Budi',
    direction: 'owed_by_me',
    principal: 400,
    bucket: 'needs',
    dueOn: '2026-02-01',
    note: '',
  });

  const transactionId = await services.debtService.pay({
    debtId,
    accountId,
    amount: 400,
    paidOn: '2026-01-09',
  });

  const debt = await services.debtService.list('owed_by_me');
  assert.equal(debt[0].paidAmount, 400);
  assert.equal(debt[0].remaining, 0);
  assert.equal(debt[0].settledAt, '2026-01-09');
  assert.equal((await services.accounts.getById(accountId))?.balance, 600);

  await services.debtService.undoPayment(transactionId);
  const afterUndo = await services.debtService.list('owed_by_me');
  assert.equal(afterUndo[0].paidAmount, 0);
  assert.equal(afterUndo[0].settledAt, null);
  assert.equal((await services.accounts.getById(accountId))?.balance, 1000);
  assert.equal((await services.transactions.listAll()).length, 0);
});

test('manual transaction delete is blocked for debt payments', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 1000,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  const debtId = await services.debtService.create({
    personName: 'Sari',
    direction: 'owed_to_me',
    principal: 200,
    bucket: null,
    dueOn: null,
    note: '',
  });
  const transactionId = await services.debtService.pay({
    debtId,
    accountId,
    amount: 200,
    paidOn: '2026-01-10',
  });

  await assert.rejects(
    services.transactionService.remove(transactionId),
    /Batalkan dari halaman Utang/
  );
});

test('system categories are excluded from income and expense totals', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Bank',
    type: 'bank',
    openingBalance: 0,
    color: '#1D4ED8',
    includeInNetWorth: true,
  });
  const income = (await services.categories.list('income')).find(
    (category) => category.name === 'Gaji'
  )!;
  const bunga = (await services.categories.list('income')).find(
    (category) => category.systemKey === 'bunga_bank'
  )!;

  await services.transactionService.record({
    kind: 'income',
    accountId,
    amount: 1000,
    categoryId: income.id,
    occurredOn: '2026-01-11',
  });
  await services.transactionService.record({
    kind: 'income',
    accountId,
    amount: 25,
    categoryId: bunga.id,
    occurredOn: '2026-01-11',
  });

  assert.equal(await services.transactions.totalByKind('income', '2026-01-01', '2026-01-31'), 1000);
  assert.equal(await services.transactions.pendingPurification(), 25);
  assert.equal((await services.accounts.getById(accountId))?.balance, 1025);
});

test('backup round-trip restores balances and relations', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 500,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  const expense = (await services.categories.list('expense')).find(
    (category) => category.name === 'Makan & Minum'
  )!;
  await services.transactionService.record({
    kind: 'expense',
    accountId,
    amount: 150,
    categoryId: expense.id,
    bucket: 'needs',
    occurredOn: '2026-01-12',
  });
  await services.targets.insert({
    name: 'Dana darurat',
    targetAmount: 5000,
    currentAmount: 100,
    targetOn: null,
    category: 'emergency_fund',
  });

  const payload = await services.backupService.exportPayload();
  const json = JSON.stringify(payload);

  const counts = await services.backupService.restore(json);
  assert.equal(counts.accounts, 1);
  assert.equal(counts.transactions, 1);
  assert.equal(counts.ledgerEntries, 1);
  assert.equal(counts.savingsTargets, 1);

  assert.equal((await services.accounts.getById(accountId))?.balance, 350);
  const [transaction] = await services.transactions.listAll();
  assert.equal(transaction.categoryId, expense.id);
  assert.equal(transaction.bucket, 'needs');
  assert.equal((await services.targets.list()).length, 1);
});

test('restore rejects unknown backup format and versions', async () => {
  const { services } = await setup();
  await assert.rejects(services.backupService.restore('not json'), /JSON/);
  await assert.rejects(
    services.backupService.restore(JSON.stringify({ format: 'other', version: 5, data: {} })),
    /tidak dikenali/
  );
  await assert.rejects(
    services.backupService.restore(
      JSON.stringify({ format: 'money-tracker-backup', version: 1, data: {} })
    ),
    /tidak didukung/
  );
});

test('adjustment writes the difference to reach a target balance', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 200,
    color: '#0F766E',
    includeInNetWorth: true,
  });

  await services.transactionService.adjustBalance(accountId, 450, '2026-01-13');
  assert.equal((await services.accounts.getById(accountId))?.balance, 450);

  await services.transactionService.adjustBalance(accountId, 450, '2026-01-13');
  const transactions = await services.transactions.listAll();
  assert.equal(transactions.length, 1);
  assert.equal(transactions[0].kind, 'adjustment');
});

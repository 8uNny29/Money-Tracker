import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestDatabase } from '../../../test/sqlite-adapter';
import { initializeDatabase } from '../../db/client';
import { DB_VERSION, SQL_CREATE_TABLES, SEED_CATEGORIES } from '../../db/schema';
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

test('v7 database migrates to v8 without losing user data', async () => {
  const db = createTestDatabase();
  await db.execAsync(SQL_CREATE_TABLES);
  // Simulate a v7 database: drop the v8 tables and set the old version.
  await db.execAsync(`
    DROP TABLE budgets;
    DROP TABLE recurring_rules;
    PRAGMA user_version = 7;
  `);
  for (const category of SEED_CATEGORIES) {
    await db.runAsync(
      'INSERT OR IGNORE INTO categories (id, name, kind, bucket, system_key, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [category.id, category.name, category.kind, category.bucket, category.systemKey, category.sortOrder]
    );
  }
  await db.runAsync(
    "INSERT INTO accounts (id, name, type, opening_balance, color, include_in_net_worth) VALUES ('acc-old', 'Dompet Lama', 'cash', 750, '#0F766E', 1)"
  );

  await initializeDatabase(db);

  const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  assert.equal(version?.user_version, DB_VERSION);

  const services = createServices(db);
  const accounts = await services.accounts.list();
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].name, 'Dompet Lama');
  assert.equal(accounts[0].balance, 750);

  // New tables exist and are usable.
  const budgetId = await services.budgetService.create({
    periodYear: 2026,
    periodMonth: 1,
    categoryId: 'cat-needs-makan',
    bucket: null,
    limitAmount: 1000,
  });
  assert.ok(budgetId);
  const rules = await services.recurringService.list();
  assert.equal(rules.length, 0);
});

test('budget service computes real-time variance and blocks duplicates', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 5000,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const occurredOn = `${year}-${String(month).padStart(2, '0')}-10`;

  await services.transactionService.record({
    kind: 'expense',
    accountId,
    amount: 900,
    categoryId: 'cat-needs-makan',
    bucket: 'needs',
    occurredOn,
  });

  await services.budgetService.create({
    periodYear: year,
    periodMonth: month,
    categoryId: 'cat-needs-makan',
    bucket: null,
    limitAmount: 1000,
  });
  await services.budgetService.create({
    periodYear: year,
    periodMonth: month,
    categoryId: null,
    bucket: 'wants',
    limitAmount: 500,
  });

  await assert.rejects(
    services.budgetService.create({
      periodYear: year,
      periodMonth: month,
      categoryId: 'cat-needs-makan',
      bucket: null,
      limitAmount: 200,
    }),
    /sudah ada/
  );

  const status = await services.budgetService.getStatus(year, month);
  assert.equal(status.budgets.length, 2);
  const food = status.budgets.find((item) => item.categoryId === 'cat-needs-makan');
  assert.equal(food?.actualAmount, 900);
  assert.equal(food?.variance.status, 'warning');
  assert.equal(food?.variance.remaining, 100);
});

test('recurring rule records a transaction and advances next due date', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Bank',
    type: 'bank',
    openingBalance: 1000,
    color: '#1D4ED8',
    includeInNetWorth: true,
  });

  const ruleId = await services.recurringService.create({
    name: 'Internet',
    kind: 'expense',
    amount: 300,
    categoryId: 'cat-needs-tagihan',
    accountId,
    bucket: 'needs',
    frequency: 'monthly',
    nextDueOn: '2026-01-31',
    dueDay: 31,
    isActive: true,
    note: '',
  });

  const txId = await services.recurringService.recordNow(ruleId, '2026-01-31');
  assert.ok(txId);
  assert.equal((await services.accounts.getById(accountId))?.balance, 700);

  const [rule] = await services.recurringService.list();
  assert.equal(rule.nextDueOn, '2026-02-28');
  assert.equal(rule.dueDay, 31);
});

test('balance sheet separates assets, liabilities and equity', async () => {
  const { services } = await setup();
  const cashId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 1000,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  await services.accounts.insert({
    name: 'Reksa Dana',
    type: 'investment',
    openingBalance: 2500,
    color: '#7C3AED',
    includeInNetWorth: true,
  });
  await services.accounts.insert({
    name: 'Di luar neraca',
    type: 'bank',
    openingBalance: 9999,
    color: '#1D4ED8',
    includeInNetWorth: false,
  });
  await services.debtService.create({
    personName: 'Budi',
    direction: 'owed_by_me',
    principal: 700,
    bucket: 'needs',
    dueOn: null,
    note: '',
  });
  await services.debtService.create({
    personName: 'Sari',
    direction: 'owed_to_me',
    principal: 400,
    bucket: null,
    dueOn: null,
    note: '',
  });

  // Paying a debt reduces cash and liabilities by the same amount.
  await services.debtService.pay({
    debtId: (await services.debtService.list('owed_by_me'))[0].id,
    accountId: cashId,
    amount: 200,
    paidOn: '2026-01-15',
  });

  const sheet = await services.reportService.balanceSheet('2026-12-31');
  assert.equal(sheet.assets.liquid, 800);
  assert.equal(sheet.assets.investment, 2500);
  assert.equal(sheet.assets.receivables, 400);
  assert.equal(sheet.assets.total, 3700);
  assert.equal(sheet.liabilities.total, 500);
  assert.equal(sheet.equity, 3200);
});

test('restore accepts a v5 backup without the new ERP fields', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 500,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  await services.transactionService.record({
    kind: 'expense',
    accountId,
    amount: 150,
    categoryId: 'cat-needs-makan',
    bucket: 'needs',
    occurredOn: '2026-01-12',
  });

  const payload = await services.backupService.exportPayload();
  const legacy = {
    ...payload,
    version: 5,
    data: {
      accounts: payload.data.accounts,
      categories: payload.data.categories,
      debts: payload.data.debts,
      transactions: payload.data.transactions,
      ledgerEntries: payload.data.ledgerEntries,
      debtPayments: payload.data.debtPayments,
      savingsTargets: payload.data.savingsTargets,
    },
  };

  const counts = await services.backupService.restore(JSON.stringify(legacy));
  assert.equal(counts.accounts, 1);
  assert.equal(counts.budgets, 0);
  assert.equal(counts.recurringRules, 0);
  assert.equal((await services.accounts.getById(accountId))?.balance, 350);
});

test('backup v6 round-trips budgets and recurring rules', async () => {
  const { services } = await setup();
  await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 500,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  await services.budgetService.create({
    periodYear: 2026,
    periodMonth: 2,
    categoryId: null,
    bucket: 'needs',
    limitAmount: 1500,
  });
  await services.recurringService.create({
    name: 'Listrik',
    kind: 'expense',
    amount: 250,
    categoryId: 'cat-needs-tagihan',
    accountId: (await services.accounts.list())[0].id,
    bucket: 'needs',
    frequency: 'monthly',
    nextDueOn: '2026-02-05',
    dueDay: 5,
    isActive: true,
    note: '',
  });

  const json = JSON.stringify(await services.backupService.exportPayload());
  const counts = await services.backupService.restore(json);
  assert.equal(counts.budgets, 1);
  assert.equal(counts.recurringRules, 1);
  assert.equal((await services.budgetService.listByPeriod(2026, 2)).length, 1);
  assert.equal((await services.recurringService.list())[0].name, 'Listrik');
});

test('monthly series and needs-vs-wants analysis aggregate by period', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 10000,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  const range = await import('../../lib/date').then((mod) => mod.monthRange(0));
  await services.transactionService.record({
    kind: 'income',
    accountId,
    amount: 3000,
    categoryId: 'cat-income-gaji',
    occurredOn: range.start,
  });
  await services.transactionService.record({
    kind: 'expense',
    accountId,
    amount: 400,
    categoryId: 'cat-needs-makan',
    bucket: 'needs',
    occurredOn: range.start,
  });
  await services.transactionService.record({
    kind: 'expense',
    accountId,
    amount: 200,
    categoryId: 'cat-wants-kuliner',
    bucket: 'wants',
    occurredOn: range.start,
  });

  const series = await services.reportService.monthlySeries(6);
  assert.equal(series.length, 6);
  const current = series[series.length - 1];
  assert.equal(current.income, 3000);
  assert.equal(current.expense, 600);
  assert.equal(current.net, 2400);

  const breakdown = await services.reportService.needsVsWants(range.start, range.end);
  assert.equal(breakdown.needs, 400);
  assert.equal(breakdown.wants, 200);
  assert.equal(breakdown.total, 600);

  // Anchoring the series to a past month ends the series on that month.
  const anchored = await services.reportService.monthlySeries(6, {
    year: range.year - 1,
    month: range.month + 1,
  });
  assert.equal(anchored.length, 6);
  const last = anchored[anchored.length - 1];
  assert.equal(last.year, range.year - 1);
  assert.equal(last.month, range.month);
  assert.equal(last.income, 0);
});

test('budget totals count each expense once when group and category budgets overlap', async () => {
  const { services } = await setup();
  const accountId = await services.accounts.insert({
    name: 'Dompet',
    type: 'cash',
    openingBalance: 5000,
    color: '#0F766E',
    includeInNetWorth: true,
  });
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const occurredOn = `${year}-${String(month).padStart(2, '0')}-10`;

  await services.transactionService.record({
    kind: 'expense',
    accountId,
    amount: 300,
    categoryId: 'cat-needs-makan',
    bucket: 'needs',
    occurredOn,
  });
  await services.transactionService.record({
    kind: 'expense',
    accountId,
    amount: 200,
    categoryId: 'cat-needs-transport',
    bucket: 'needs',
    occurredOn,
  });

  await services.budgetService.create({
    periodYear: year,
    periodMonth: month,
    categoryId: 'cat-needs-makan',
    bucket: null,
    limitAmount: 500,
  });
  await services.budgetService.create({
    periodYear: year,
    periodMonth: month,
    categoryId: null,
    bucket: 'needs',
    limitAmount: 1000,
  });

  const status = await services.budgetService.getStatus(year, month);
  assert.equal(status.totalLimit, 1500);
  // 300 (makan, own budget) + 200 (transport, inside group budget) = 500, not 800.
  assert.equal(status.totalActual, 500);
});

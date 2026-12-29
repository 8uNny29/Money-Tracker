import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectDueItems,
  isDueWithinDays,
  nextDueDate,
  occurrencesBetween,
  sumRecurringBetween,
} from '../recurring.ts';

test('monthly next due clamps to the end of shorter months', () => {
  assert.equal(nextDueDate('2026-01-31', 'monthly'), '2026-02-28');
  assert.equal(nextDueDate('2028-01-31', 'monthly'), '2028-02-29');
  assert.equal(nextDueDate('2026-12-15', 'monthly'), '2027-01-15');
});

test('monthly next due preserves anchor day across short months', () => {
  const feb = nextDueDate('2026-01-31', 'monthly', 31);
  assert.equal(feb, '2026-02-28');
  assert.equal(nextDueDate(feb, 'monthly', 31), '2026-03-31');
});

test('weekly next due adds seven days', () => {
  assert.equal(nextDueDate('2026-01-27', 'weekly'), '2026-02-03');
});

test('isDueWithinDays includes overdue and near-future dates', () => {
  assert.equal(isDueWithinDays('2026-01-10', 7, '2026-01-05'), true);
  assert.equal(isDueWithinDays('2026-01-01', 7, '2026-01-05'), true);
  assert.equal(isDueWithinDays('2026-01-20', 7, '2026-01-05'), false);
});

test('collectDueItems merges recurring rules and open debts sorted by date', () => {
  const items = collectDueItems(
    [
      {
        id: 'r1',
        name: 'Internet',
        kind: 'expense',
        amount: 300,
        frequency: 'monthly',
        nextDueOn: '2026-01-07',
        isActive: true,
      },
      {
        id: 'r2',
        name: 'Nonaktif',
        kind: 'expense',
        amount: 100,
        frequency: 'monthly',
        nextDueOn: '2026-01-06',
        isActive: false,
      },
    ],
    [
      {
        id: 'd1',
        personName: 'Budi',
        direction: 'owed_by_me',
        remaining: 500,
        dueOn: '2026-01-03',
        settledAt: null,
      },
      {
        id: 'd2',
        personName: 'Lunas',
        direction: 'owed_by_me',
        remaining: 0,
        dueOn: '2026-01-04',
        settledAt: '2026-01-01',
      },
    ],
    '2026-01-01',
    7
  );

  assert.equal(items.length, 2);
  assert.equal(items[0].source, 'debt');
  assert.equal(items[0].title, 'Budi');
  assert.equal(items[1].source, 'recurring');
});

test('occurrencesBetween lists scheduled dates in a range', () => {
  const dates = occurrencesBetween(
    { nextDueOn: '2026-01-05', frequency: 'weekly', isActive: true },
    '2026-01-10',
    '2026-01-25'
  );
  assert.deepEqual(dates, ['2026-01-12', '2026-01-19']);
});

test('occurrencesBetween includes a due date on the range start', () => {
  const dates = occurrencesBetween(
    { nextDueOn: '2026-01-10', frequency: 'monthly', isActive: true },
    '2026-01-10',
    '2026-01-31'
  );
  assert.deepEqual(dates, ['2026-01-10']);
});

test('sumRecurringBetween counts a rule due today', () => {
  const result = sumRecurringBetween(
    [
      { nextDueOn: '2026-01-10', frequency: 'monthly', isActive: true, kind: 'income', amount: 1000 },
      { nextDueOn: '2026-01-10', frequency: 'monthly', isActive: true, kind: 'expense', amount: 250 },
    ],
    '2026-01-10',
    '2026-01-31'
  );
  assert.equal(result.income, 1000);
  assert.equal(result.expense, 250);
});

test('sumRecurringBetween totals income and expense occurrences', () => {
  const result = sumRecurringBetween(
    [
      { nextDueOn: '2026-01-10', frequency: 'monthly', isActive: true, kind: 'income', amount: 1000 },
      { nextDueOn: '2026-01-15', frequency: 'weekly', isActive: true, kind: 'expense', amount: 50 },
    ],
    '2026-01-05',
    '2026-01-31'
  );
  assert.equal(result.income, 1000);
  assert.equal(result.expense, 150);
});

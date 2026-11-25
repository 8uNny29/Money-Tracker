import test from 'node:test';
import assert from 'node:assert/strict';
import { monthRange, toISODate, monthOffsetFor, formatMonthName } from '../date.ts';

test('toISODate pads month and day', () => {
  assert.equal(toISODate(new Date(2026, 0, 5)), '2026-01-05');
});

test('monthRange returns first and last day of the month', () => {
  const range = monthRange(0);
  assert.match(range.start, /^\d{4}-\d{2}-01$/);
  assert.match(range.end, /^\d{4}-\d{2}-\d{2}$/);
  const start = new Date(`${range.start}T00:00:00`);
  const end = new Date(`${range.end}T00:00:00`);
  assert.equal(end.getMonth(), start.getMonth());
  assert.equal(new Date(end.getTime() + 86400000).getMonth() !== start.getMonth(), true);
});

test('monthRange offset moves backwards', () => {
  const current = monthRange(0);
  const previous = monthRange(-1);
  const diff =
    (current.year - previous.year) * 12 + (current.month - previous.month);
  assert.equal(diff, 1);
});

test('monthOffsetFor is the inverse of monthRange for the current month', () => {
  const range = monthRange(0);
  assert.equal(monthOffsetFor(range.year, range.month), 0);
});

test('formatMonthName returns a short month label', () => {
  assert.equal(formatMonthName(0).length > 0, true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBudgetVariance, calculateBudgetStatus } from '../budgeting.ts';

test('budget status is safe below 80 percent', () => {
  const result = calculateBudgetStatus(1000, 500);
  assert.equal(result.status, 'safe');
  assert.equal(result.percent, 50);
  assert.equal(result.remaining, 500);
});

test('budget status warns at 80 percent and above', () => {
  assert.equal(calculateBudgetStatus(1000, 800).status, 'warning');
  assert.equal(calculateBudgetStatus(1000, 1000).status, 'warning');
});

test('budget status is over above 100 percent with negative remaining', () => {
  const result = calculateBudgetStatus(1000, 1200);
  assert.equal(result.status, 'over');
  assert.equal(result.percent, 120);
  assert.equal(result.remaining, -200);
});

test('budget status handles zero limit without NaN', () => {
  const result = calculateBudgetStatus(0, 0);
  assert.equal(result.percent, 0);
  assert.equal(result.status, 'safe');
});

test('budget variance joins category and group budgets', () => {
  const categories = new Map([
    ['c1', 'Makan & Minum'],
    ['c2', 'Transportasi'],
  ]);
  const result = buildBudgetVariance(
    [
      { id: 'b1', categoryId: 'c1', bucket: null, limitAmount: 1000 },
      { id: 'b2', categoryId: null, bucket: 'wants', limitAmount: 500 },
    ],
    new Map([['c1', 900]]),
    { needs: 900, wants: 600 },
    categories
  );

  assert.equal(result[0].label, 'Keinginan');
  assert.equal(result[0].variance.status, 'over');
  assert.equal(result[1].label, 'Makan & Minum');
  assert.equal(result[1].variance.status, 'warning');
});

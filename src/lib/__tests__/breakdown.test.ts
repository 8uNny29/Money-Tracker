import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBreakdown } from '../breakdown.ts';

const categories = [
  { id: 'n1', name: 'Makan', bucket: 'needs' as const },
  { id: 'w1', name: 'Kopi', bucket: 'wants' as const },
];

test('breakdown groups by category id', () => {
  const result = buildBreakdown(
    [
      { amount: 100, categoryId: 'n1', bucket: null, categoryName: 'Makan' },
      { amount: 50, categoryId: 'n1', bucket: null, categoryName: 'Makan' },
      { amount: 25, categoryId: 'w1', bucket: null, categoryName: 'Kopi' },
    ],
    categories,
    500
  );

  assert.equal(result.needsTotal, 150);
  assert.equal(result.wantsTotal, 25);
  assert.equal(result.grandTotal, 175);
  assert.equal(result.savings, 325);
  assert.equal(result.needs[0].total, 150);
});

test('breakdown falls back to category name for legacy rows', () => {
  const result = buildBreakdown(
    [{ amount: 40, categoryId: null, bucket: null, categoryName: 'makan' }],
    categories,
    100
  );
  assert.equal(result.needsTotal, 40);
});

test('breakdown uses debt bucket when no category matches', () => {
  const result = buildBreakdown(
    [{ amount: 75, categoryId: null, bucket: 'wants', categoryName: 'Bayar Utang' }],
    categories,
    100
  );
  assert.equal(result.wantsTotal, 75);
  assert.equal(result.wants[0].name, 'Bayar Utang');
});

test('breakdown counts unknown rows as uncategorized', () => {
  const result = buildBreakdown(
    [{ amount: 10, categoryId: 'missing', bucket: null, categoryName: 'Aneh' }],
    categories,
    100
  );
  assert.equal(result.uncategorized, 10);
  assert.equal(result.savings, 90);
});

test('breakdown reports negative savings on overspend', () => {
  const result = buildBreakdown(
    [{ amount: 200, categoryId: 'n1', bucket: null, categoryName: 'Makan' }],
    categories,
    100
  );
  assert.equal(result.savings, -100);
});

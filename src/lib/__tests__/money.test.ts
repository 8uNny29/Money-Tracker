import test from 'node:test';
import assert from 'node:assert/strict';
import { formatMoney, parseAmount, roundMoney, isPositiveMoney } from '../money.ts';

test('formatMoney renders IDR without decimals', () => {
  const formatted = formatMoney(12480000);
  assert.match(formatted, /12\.480\.000/);
  assert.ok(formatted.includes('Rp'));
});

test('formatMoney handles invalid input as zero', () => {
  assert.ok(formatMoney(Number.NaN).includes('0'));
});

test('parseAmount accepts plain numbers', () => {
  assert.equal(parseAmount('150000'), 150000);
  assert.equal(parseAmount('150000.50'), 150000.5);
});

test('parseAmount accepts Indonesian grouping', () => {
  assert.equal(parseAmount('1.500.000'), 1500000);
  assert.equal(parseAmount('1.500.000,75'), 1500000.75);
});

test('parseAmount strips currency noise', () => {
  assert.equal(parseAmount('Rp 25.000'), 25000);
  assert.equal(parseAmount(''), 0);
  assert.equal(parseAmount('abc'), 0);
});

test('roundMoney keeps two decimals', () => {
  assert.equal(roundMoney(10.005), 10.01);
});

test('isPositiveMoney rejects zero and negatives', () => {
  assert.equal(isPositiveMoney(0), false);
  assert.equal(isPositiveMoney(-1), false);
  assert.equal(isPositiveMoney(0.01), true);
  assert.equal(isPositiveMoney(Number.NaN), false);
});

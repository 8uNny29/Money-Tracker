import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMonthlyTrend, calculateForecast, calculateMomDelta } from '../analytics.ts';

test('MoM delta reports direction and percentage', () => {
  const up = calculateMomDelta(1200, 1000);
  assert.equal(up.direction, 'up');
  assert.equal(up.diff, 200);
  assert.equal(up.percent, 20);

  const down = calculateMomDelta(800, 1000);
  assert.equal(down.direction, 'down');
  assert.equal(down.percent, -20);

  const flat = calculateMomDelta(1000, 1000);
  assert.equal(flat.direction, 'flat');
});

test('MoM delta handles previous zero', () => {
  const result = calculateMomDelta(500, 0);
  assert.equal(result.direction, 'up');
  assert.equal(result.percent, null);
});

test('monthly trend computes net and savings rate', () => {
  const [point] = buildMonthlyTrend([
    { start: '2026-01-01', year: 2026, month: 0, income: 1000, expense: 600, debtPayment: 100 },
  ]);
  assert.equal(point.net, 400);
  assert.equal(point.savingsRate, 40);
});

test('forecast projects end-of-month liquid balance', () => {
  const result = calculateForecast({
    liquidBalance: 5000,
    avgDailyExpense: 100,
    daysRemaining: 10,
    remainingIncome: 2000,
    remainingExpense: 500,
  });
  assert.equal(result.projectedExpense, 1500);
  assert.equal(result.projectedIncome, 2000);
  assert.equal(result.projectedBalance, 5500);
  assert.equal(result.netChange, 500);
});

test('forecast clamps negative remaining days and inputs', () => {
  const result = calculateForecast({
    liquidBalance: 1000,
    avgDailyExpense: -50,
    daysRemaining: -3,
    remainingIncome: -100,
    remainingExpense: -200,
  });
  assert.equal(result.projectedExpense, 0);
  assert.equal(result.projectedBalance, 1000);
});

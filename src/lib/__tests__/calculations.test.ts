import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDebtServiceRatio,
  calculateEmergencyRunway,
  calculateOverallHealthStatus,
  calculateSavingsRate,
  debtServiceRatioStatus,
  emergencyRunwayStatus,
  savingsRateStatus,
} from '../calculations.ts';

test('savings rate handles zero income', () => {
  assert.equal(calculateSavingsRate(0, 100), 0);
  assert.equal(calculateSavingsRate(1000, 800), 20);
});

test('savings rate thresholds', () => {
  assert.equal(savingsRateStatus(20), 'good');
  assert.equal(savingsRateStatus(10), 'warning');
  assert.equal(savingsRateStatus(9.9), 'critical');
});

test('emergency runway handles zero expense', () => {
  assert.equal(calculateEmergencyRunway(5000, 0), 0);
  assert.equal(calculateEmergencyRunway(6000, 1000), 6);
});

test('emergency runway thresholds', () => {
  assert.equal(emergencyRunwayStatus(6), 'good');
  assert.equal(emergencyRunwayStatus(3), 'warning');
  assert.equal(emergencyRunwayStatus(2.9), 'critical');
});

test('debt service ratio thresholds', () => {
  assert.equal(calculateDebtServiceRatio(100, 1000), 10);
  assert.equal(calculateDebtServiceRatio(100, 0), 0);
  assert.equal(debtServiceRatioStatus(30), 'good');
  assert.equal(debtServiceRatioStatus(40), 'warning');
  assert.equal(debtServiceRatioStatus(41), 'critical');
});

test('overall health is critical when runway is under one month', () => {
  assert.equal(
    calculateOverallHealthStatus('good', 'good', 'good', 0.5, 0),
    'critical'
  );
});

test('overall health is critical when debt ratio exceeds 40 percent', () => {
  assert.equal(
    calculateOverallHealthStatus('good', 'good', 'critical', 6, 45),
    'critical'
  );
});

test('overall health needs two good metrics to be healthy', () => {
  assert.equal(
    calculateOverallHealthStatus('good', 'good', 'warning', 6, 35),
    'healthy'
  );
  assert.equal(
    calculateOverallHealthStatus('good', 'warning', 'warning', 4, 35),
    'warning'
  );
});

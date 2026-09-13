// @ts-nocheck — runnable self-check (bukan bagian bundle app, tidak di-import siapa pun).
// Jalankan: node --experimental-strip-types src/utils/purification.check.ts
// ponytail: ganti ke test runner beneran kalau logika exclusion makin kompleks.
import { strict as assert } from 'node:assert';
import { isNonHalalTx, calcPendingPurification } from './purification.ts';

const txs = [
  { category: 'Gaji', amount: 100 },
  { category: 'Bunga Bank', amount: 50 },
  { category: 'Purifikasi Bunga', amount: 20 },
];
assert.equal(isNonHalalTx(txs[0]), false);
assert.equal(isNonHalalTx(txs[1]), true);
assert.equal(isNonHalalTx(txs[2]), true);
assert.equal(calcPendingPurification(txs), 30);
console.log('purification self-check OK: pending = 30');

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAmounts,
  computeProductCostPerKg,
  isBalanced,
  parseLocaleNumber,
  sumPercent
} from '../src/lib/formulation.js';

const formula = [
  { id: '1', name: 'Composant 1', percent: 10, pricePerKg: 20 },
  { id: '2', name: 'Composant 2', percent: 40, pricePerKg: 5 },
  { id: '3', name: 'Composant 3', percent: 50, pricePerKg: 1 }
];

test('100 kg target gives 10 / 40 / 50 kg and exact component & total prices', () => {
  const unitCost = computeProductCostPerKg(formula);
  assert.equal(unitCost, 4.5);

  const rows = computeAmounts(formula, 100, 'kg');
  assert.deepEqual(rows.map((r) => r.amount), [10, 40, 50]);
  assert.deepEqual(rows.map((r) => r.costPerKgProduct), [2, 2, 0.5]);
  assert.deepEqual(rows.map((r) => r.totalPrice), [200, 200, 50]);
});

test('scales 1 kg reference price properly for g and kL units', () => {
  const gRows = computeAmounts(formula, 1000, 'g');
  assert.deepEqual(gRows.map((r) => r.totalPrice), [2, 2, 0.5]);

  const klRows = computeAmounts(formula, 1, 'kL');
  assert.deepEqual(klRows.map((r) => r.totalPrice), [2000, 2000, 500]);
});

test('accepts French decimal input for target and percentages', () => {
  const rows = computeAmounts(
    [
      { id: 'a', name: 'A', percent: '12,5', pricePerKg: '10' },
      { id: 'b', name: 'B', percent: '87,5', pricePerKg: '2' }
    ],
    '20',
    'kg'
  );
  assert.deepEqual(rows.map((r) => r.amount), [2.5, 17.5]);
  assert.deepEqual(rows.map((r) => r.totalPrice), [25, 35]);
});

test('total validation detects 100 %, missing and excess', () => {
  assert.equal(isBalanced(sumPercent(formula)), true);
  assert.equal(isBalanced(sumPercent([{ percent: '90' }])), false);
  assert.equal(sumPercent([{ percent: '60' }, { percent: '50,5' }]), 110.5);
});

test('parses French comma and dot decimals safely', () => {
  assert.equal(parseLocaleNumber('12,5'), 12.5);
  assert.equal(parseLocaleNumber(' 40.25 '), 40.25);
  assert.equal(parseLocaleNumber(''), 0);
});

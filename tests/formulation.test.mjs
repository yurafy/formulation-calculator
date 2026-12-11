import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_VARIANTS,
  computeAmounts,
  computeProductCostPerKg,
  computeVariantsBreakdown,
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

test('divides 1000 kg across 5/10/25 kg variants and calculates each variant cost', () => {
  const variants = [
    { ...DEFAULT_VARIANTS[0], qty: '20' }, // 100 kg
    { ...DEFAULT_VARIANTS[1], qty: '40' }, // 400 kg
    { ...DEFAULT_VARIANTS[2], qty: '20' }  // 500 kg
  ];
  const res = computeVariantsBreakdown(variants, 1000, 4.5);
  assert.equal(res.totalAllocatedKg, 1000);
  assert.equal(res.remainingKg, 0);
  assert.equal(res.isExact, true);
  assert.equal(res.isOver, false);
  assert.deepEqual(res.rows.map((r) => r.unitCost), [22.5, 45, 112.5]);
  assert.deepEqual(res.rows.map((r) => r.totalCost), [450, 1800, 2250]);
  assert.equal(res.totalVariantsCost, 4500);
});

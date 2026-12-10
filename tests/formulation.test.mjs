import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAmounts,
  isBalanced,
  parseLocaleNumber,
  sumPercent
} from '../src/lib/formulation.js';

const formula = [
  { id: '1', name: 'Composant 1', percent: 10 },
  { id: '2', name: 'Composant 2', percent: 40 },
  { id: '3', name: 'Composant 3', percent: 50 }
];

test('100 kL target gives 10 / 40 / 50 kL', () => {
  const rows = computeAmounts(formula, 100);
  assert.deepEqual(rows.map((r) => r.amount), [10, 40, 50]);
});

test('accepts French decimal input for target and percentages', () => {
  const rows = computeAmounts(
    [
      { id: 'a', name: 'A', percent: '12,5' },
      { id: 'b', name: 'B', percent: '87,5' }
    ],
    '20'
  );
  assert.deepEqual(rows.map((r) => r.amount), [2.5, 17.5]);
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

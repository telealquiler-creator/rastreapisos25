import test from 'node:test';
import assert from 'node:assert/strict';
import { getPriceComparisonInfo } from './listingFilters.ts';

test('getPriceComparisonInfo returns null for invalid or missing average/price', () => {
  assert.equal(getPriceComparisonInfo(400, null), null);
  assert.equal(getPriceComparisonInfo(400, 0), null);
  assert.equal(getPriceComparisonInfo(400, -100), null);
  assert.equal(getPriceComparisonInfo(0, 400), null);
});

test('getPriceComparisonInfo calculates cheaper, average, and more expensive percentages accurately', () => {
  assert.deepEqual(getPriceComparisonInfo(340, 440), {
    percentDiff: -23,
    direction: 'cheaper',
    label: '23 % más barato',
  });
  assert.deepEqual(getPriceComparisonInfo(1350, 1147), {
    percentDiff: 18,
    direction: 'expensive',
    label: '18 % más caro',
  });
  assert.deepEqual(getPriceComparisonInfo(440, 440), {
    percentDiff: 0,
    direction: 'average',
    label: 'En la media (0 %)',
  });
  // Slight rounding to 0% still renders En la media
  assert.deepEqual(getPriceComparisonInfo(441, 440), {
    percentDiff: 0,
    direction: 'average',
    label: 'En la media (0 %)',
  });
});

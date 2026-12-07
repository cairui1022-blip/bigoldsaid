import assert from 'node:assert/strict';
import test from 'node:test';
import * as credibility from './credibility.ts';

const lowSample = { accuracyRate: 100, delayRate: 0, totalReviewed: 1, upcomingCount: 4, totalPredictions: 5 };
const eligible = { accuracyRate: 40, delayRate: 20, totalReviewed: 5, upcomingCount: 2, totalPredictions: 7 };

test('one perfect result cannot outrank a person with five reviewed predictions', () => {
  assert.deepEqual([lowSample, eligible].sort((a, b) => credibility.compareCredibilityRates(a, b, 'accuracyRate')), [eligible, lowSample]);
});

test('low sample counts stay visible but have no published rates', () => {
  assert.deepEqual(credibility.credibilityRates({ fulfilled: 1, partiallyMet: 0, delayed: 0, falsified: 0 }), { accuracyRate: null, delayRate: null });
  assert.deepEqual(credibility.credibilityRates({ fulfilled: 2, partiallyMet: 1, delayed: 1, falsified: 1 }), { accuracyRate: 50, delayRate: 20 });
});

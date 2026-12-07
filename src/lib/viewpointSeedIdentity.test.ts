import assert from 'node:assert/strict';
import test from 'node:test';
import { existingSeedQuoteKeys, rememberSeedQuoteKey, seedQuoteKey } from './viewpointSeedIdentity.ts';

test('a corrected seed quote retains its original key across edits and seed syncs', () => {
  const original = { leaderId: 'leader', evidenceQuote: 'Original quote', originalQuoteFingerprint: null };
  const first = {
    ...original,
    evidenceQuote: 'Corrected quote',
    originalQuoteFingerprint: rememberSeedQuoteKey(original, 'Corrected quote') ?? null,
  };
  const second = {
    ...first,
    evidenceQuote: 'Corrected again',
    originalQuoteFingerprint: rememberSeedQuoteKey(first, 'Corrected again') ?? null,
  };
  const afterRestart = existingSeedQuoteKeys([second]);
  assert.equal(afterRestart.has(seedQuoteKey('leader', 'Original quote')), true);
  assert.equal(afterRestart.has(seedQuoteKey('leader', 'Corrected again')), true);
  assert.equal(afterRestart.has(seedQuoteKey('other leader', 'Original quote')), false);
  assert.equal(rememberSeedQuoteKey(original, undefined), undefined);
  assert.equal(rememberSeedQuoteKey(original, 'Original quote'), undefined);
});

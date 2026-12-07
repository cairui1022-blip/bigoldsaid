import assert from 'node:assert/strict';
import test from 'node:test';
import { sameDateDetails, sourceVerificationForEdit } from './viewpointDates.ts';

test('restoring verified source fields preserves the original verification', () => {
  assert.equal(sourceVerificationForEdit(true, false, null), true);
  assert.equal(sourceVerificationForEdit(false, false, null), false);
});

test('changed provenance is unverified until explicitly checked', () => {
  assert.equal(sourceVerificationForEdit(true, true, null), false);
  assert.equal(sourceVerificationForEdit(true, true, true), true);
});

test('explicitly unchecking an unchanged source withdraws its verification', () => {
  assert.equal(sourceVerificationForEdit(true, false, false), false);
});

test('date comparisons distinguish changed publication metadata from absent optional fields', () => {
  assert.equal(sameDateDetails({}, null), true);
  assert.equal(sameDateDetails({ kind: 'spoken', firstPublishedOn: '2025-01-30' }, { firstPublishedOn: '2025-01-30', kind: 'spoken' }), true);
  assert.equal(sameDateDetails({ kind: 'spoken', firstPublishedOn: '2025-01-30' }, { kind: 'spoken' }), false);
  assert.equal(sameDateDetails({ kind: 'spoken' }, { kind: 'first_published' }), false);
  assert.equal(sameDateDetails({ kind: 'spoken' }, { kind: 'spoken', republishedOn: undefined }), true);
});

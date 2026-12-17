import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyTopicCandidateOutcome, topicSyncProgressState } from '../src/lib/topicWatchPolicy.ts';
import { topicSyncLabel } from '../src/lib/topicWatchLabels.ts';
import type { TopicSourceCheckpoint } from '../src/types/topicWatch.ts';

const source = (overrides: Partial<TopicSourceCheckpoint> = {}): TopicSourceCheckpoint => ({
  kind: 'official', from: '2026-12-01', to: '2026-12-18', gap: null,
  status: 'searched', searched: true, needsRetry: false, discovered: 3,
  inserted: 1, duplicates: 0, blocked: 0, reasons: {}, ...overrides,
});
const candidate = { source_kind: 'official' as const, window_from: '2026-12-01', window_to: '2026-12-18' };

test('queued verification increments only the matching run source totals', () => {
  const coverage = [source(), source({ kind: 'social' })];
  const afterInsert = applyTopicCandidateOutcome(coverage, candidate, 'verified', 1);
  assert.deepEqual(afterInsert[0], { ...coverage[0], inserted: 2 });
  assert.strictEqual(afterInsert[1], coverage[1]);
});

test('verified duplicates, rejected candidates and retries have distinct progress accounting', () => {
  const coverage = [source()];
  assert.equal(applyTopicCandidateOutcome(coverage, candidate, 'verified', 0)[0].duplicates, 1);
  assert.equal(applyTopicCandidateOutcome(coverage, candidate, 'rejected', 0)[0].blocked, 1);
  assert.equal(applyTopicCandidateOutcome(coverage, candidate, 'restricted', 0)[0].blocked, 1);
  assert.strictEqual(applyTopicCandidateOutcome(coverage, candidate, 'retrying', 0)[0], coverage[0]);
  assert.strictEqual(applyTopicCandidateOutcome(coverage, { ...candidate, window_to: '2026-12-17' }, 'rejected', 0)[0], coverage[0]);
});

test('verification has an explicit status label instead of appearing completed', () => {
  assert.equal(topicSyncLabel.verifying, '核验原文中');
});

test('a completed search displays verification while candidates remain pending without hiding failures', () => {
  assert.equal(topicSyncProgressState('completed', 2), 'verifying');
  assert.equal(topicSyncProgressState('completed', 0), 'completed');
  assert.equal(topicSyncProgressState('partial', 2), 'partial');
  assert.equal(topicSyncProgressState('failed', 2), 'failed');
  assert.equal(topicSyncProgressState('paused', 2), 'paused');
});

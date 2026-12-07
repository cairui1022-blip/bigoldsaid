import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decideScheduledRun,
  planRotationCoverage,
  resolveStoredPublishMode,
  staleRunCutoff,
  summarizeRunOutcome,
} from './autoCrawlPolicy.ts';

test('a ten-per-day rotation over thirty people reaches back four days', () => {
  assert.deepEqual(planRotationCoverage({ scopeCount: 30, configuredBatch: 10, configuredLookback: 1 }), {
    batchSize: 10,
    lookbackDays: 4,
    cycleDays: 3,
  });
});

test('a longer configured window is kept', () => {
  assert.equal(planRotationCoverage({ scopeCount: 30, configuredBatch: 10, configuredLookback: 7 }).lookbackDays, 7);
});

test('a pool too large for the window widens the daily batch instead of skipping people', () => {
  assert.deepEqual(planRotationCoverage({ scopeCount: 100, configuredBatch: 3, configuredLookback: 1 }), {
    batchSize: 4,
    lookbackDays: 26,
    cycleDays: 25,
  });
});

test('an empty scope keeps the configured values', () => {
  assert.deepEqual(planRotationCoverage({ scopeCount: 0, configuredBatch: 10, configuredLookback: 1 }), {
    batchSize: 10,
    lookbackDays: 1,
    cycleDays: 0,
  });
});

test('out-of-range settings are clamped to the supported limits', () => {
  assert.deepEqual(planRotationCoverage({ scopeCount: 5, configuredBatch: 99, configuredLookback: 99 }), {
    batchSize: 5,
    lookbackDays: 30,
    cycleDays: 1,
  });
});

const base = {
  enabled: true,
  hasApiKey: true,
  activeRunId: null,
  scheduleHourUtc8: 8,
  lastScheduledDate: null,
  now: new Date('2026-12-07T00:05:00Z'),
  lastAttemptAt: null,
};

test('the scheduled hour in Beijing decides when the day starts', () => {
  assert.deepEqual(decideScheduledRun({ ...base, now: new Date('2026-12-06T23:59:00Z') }), { action: 'skip', reason: 'before_hour' });
  assert.deepEqual(decideScheduledRun(base), { action: 'start' });
});

test('a paused schedule, a missing key, a busy worker and an already served day all skip', () => {
  assert.deepEqual(decideScheduledRun({ ...base, enabled: false }), { action: 'skip', reason: 'disabled' });
  assert.deepEqual(decideScheduledRun({ ...base, hasApiKey: false }), { action: 'skip', reason: 'no_api_key' });
  assert.deepEqual(decideScheduledRun({ ...base, activeRunId: 'run-1' }), { action: 'skip', reason: 'running' });
  assert.deepEqual(decideScheduledRun({ ...base, lastScheduledDate: '2026-12-07' }), { action: 'skip', reason: 'already_ran' });
});

test('a failed attempt waits out the cooldown and then retries the same day', () => {
  const nowMs = base.now.getTime();
  assert.deepEqual(decideScheduledRun({ ...base, lastAttemptAt: nowMs - 60_000 }), { action: 'skip', reason: 'cooldown' });
  assert.deepEqual(decideScheduledRun({ ...base, lastAttemptAt: nowMs - 6 * 60_000 }), { action: 'start' });
});

test('a run where every search failed is a failure, not a quiet success', () => {
  const outcome = summarizeRunOutcome({ targeted: 3, scanned: 0, failed: 3 });
  assert.equal(outcome.status, 'failed');
  assert.match(String(outcome.errorMessage), /3/);
});

test('a run with nobody to scan is a failure', () => {
  assert.equal(summarizeRunOutcome({ targeted: 0, scanned: 0, failed: 0 }).status, 'failed');
});

test('a partly failed run is completed but says how many people were missed', () => {
  const outcome = summarizeRunOutcome({ targeted: 4, scanned: 3, failed: 1 });
  assert.equal(outcome.status, 'completed');
  assert.match(String(outcome.errorMessage), /1/);
});

test('a clean run carries no error message', () => {
  assert.deepEqual(summarizeRunOutcome({ targeted: 4, scanned: 4, failed: 0 }), { status: 'completed', errorMessage: null });
});

test('settings saved before the default change publish on crawl, later choices are kept', () => {
  assert.equal(resolveStoredPublishMode({ publishMode: 'review_queue' }), 'auto_publish');
  assert.equal(resolveStoredPublishMode({ publishMode: 'review_queue', defaultsVersion: 2 }), 'review_queue');
  assert.equal(resolveStoredPublishMode({ publishMode: 'auto_publish', defaultsVersion: 2 }), 'auto_publish');
  assert.equal(resolveStoredPublishMode({ publishMode: 'nonsense', defaultsVersion: 2 }), 'auto_publish');
  assert.equal(resolveStoredPublishMode({}), 'auto_publish');
});

test('restart cleanup tolerates a long crawl before calling a run abandoned', () => {
  const now = new Date('2026-12-07T00:05:00Z');
  assert.equal((now.getTime() - staleRunCutoff(now).getTime()) / 60000, 90);
});

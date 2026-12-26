import assert from 'node:assert/strict';
import { test } from 'node:test';
import { peopleRunAnomaly, summarizeCrawlLogDay, topicAttemptAnomaly } from './crawlLogDay.ts';

test('day summary counts all retained records and locates the first anomaly past the page boundary', () => {
  const normal = { status: 'completed', errorMessage: null, leadersFailed: 0, discovered: 1, output: 0 };
  const rows = [...Array.from({ length: 15 }, () => normal), { ...normal, leadersFailed: 1, discovered: 4, output: 3 },
    { ...normal, status: 'failed', discovered: 0 }];
  const summarize = (runs: typeof rows) => summarizeCrawlLogDay(runs, 15, run => ({ ...run, anomaly: peopleRunAnomaly(run) }));
  assert.deepEqual(summarize(rows), { count: 17, anomalies: 2, discovered: 19, output: 3, firstAnomalyPage: 2 });
  assert.deepEqual(summarize([]), { count: 0, anomalies: 0, discovered: 0, output: 0, firstAnomalyPage: null });
});

test('topic anomaly uses recorded failure or coverage status, not the absence of a publication', () => {
  assert.equal(topicAttemptAnomaly({ status: 'completed', coverage: [{ status: 'searched' }] }), false);
  assert.equal(topicAttemptAnomaly({ status: 'completed', coverage: [{ status: 'read_limited' }] }), true);
  assert.equal(topicAttemptAnomaly({ status: 'cancelled', coverage: [] }), true);
});

// Behavioural regression for the daily crawler: real scheduler, real run loop, fake DB/search/network.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHarness, item } from './autoCrawlHarness.ts';

const readableSource = {
  rawText: 'Opening remarks. We expect capacity to double before the end of next year. Closing remarks.',
  publishedAt: '2026-12-07',
  sourceTitle: 'Interview with the researcher',
};

test('a run that could not be created is retried later the same day', async () => {
  const harness = createHarness({ failRunInsert: true });
  await harness.tick();
  assert.equal(harness.state.runs.length, 0);
  harness.recoverRunInsert();
  await harness.tick('2026-12-07T03:00:00Z');
  assert.equal(harness.state.runs.length, 1, 'the same Beijing day must retry after the database recovers');
});

test('a scheduled run that started but failed completely is retried later the same day', async () => {
  let outage = true;
  const harness = createHarness({
    leaderCount: 2,
    search: () => {
      if (outage) throw new Error('simulated provider outage');
      return { items: [], groundingSources: [] };
    },
  });
  await harness.tick();
  await harness.settle();
  assert.equal(harness.state.runs.length, 1);
  assert.equal(harness.run().status, 'failed');
  outage = false;
  await harness.tick('2026-12-07T00:20:00Z');
  await harness.settle();
  assert.equal(harness.state.runs.length, 2, 'a fully failed scheduled day must stay retryable');
  assert.equal(harness.state.runs[1].status, 'completed');
});

test('a run whose every leader search failed is recorded as failed', async () => {
  const harness = createHarness({
    leaderCount: 3,
    search: () => { throw new Error('simulated provider outage'); },
  });
  await harness.tick();
  assert.equal(harness.run().status, 'failed');
  assert.equal(harness.run().leadersScanned, 0);
  assert.equal(harness.run().leadersFailed, 3);
  assert.match(String(harness.run().errorMessage), /3/);
});

test('a partly failed run stays completed but reports the failed leaders', async () => {
  const harness = createHarness({
    leaderCount: 2,
    search: (params) => {
      if (params.leaderName === 'Leader 2') throw new Error('simulated provider outage');
      return { items: [], groundingSources: [] };
    },
  });
  await harness.tick();
  assert.equal(harness.run().status, 'completed');
  assert.equal(harness.run().leadersScanned, 1);
  assert.equal(harness.run().leadersFailed, 1);
  assert.match(String(harness.run().errorMessage), /1/);
});

test('scheduled lookback covers the whole rotation cycle so nobody is skipped', async () => {
  const harness = createHarness({ leaderCount: 30, config: { leadersPerRun: 10, lookbackDays: 1 } });
  await harness.tick();
  await harness.tick('2026-12-08T00:05:00Z');
  await harness.tick('2026-12-09T00:05:00Z');
  const thirdCycle = harness.state.searchCalls.filter((call) => call.today === '2026-12-09');
  const leader21 = thirdCycle.find((call) => call.leaderName === 'Leader 21');
  assert.ok(leader21, 'leader 21 is reached on the third day');
  assert.ok(leader21.lookbackDays >= 3, `lookback ${leader21.lookbackDays} must reach back to the previous visit`);
});

test('an unrelated reachable result never replaces an unreachable original source', async () => {
  const harness = createHarness({
    config: { publishMode: 'auto_publish', defaultsVersion: 2 },
    search: () => ({
      items: [item({ sourceUrl: 'https://example.com/original' })],
      groundingSources: [{ title: 'A completely different topic', uri: 'https://example.com/unrelated' }],
    }),
    sources: { 'https://example.com/unrelated': { rawText: 'Nothing to do with the statement.', publishedAt: '2026-12-07' } },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 0);
  assert.equal(harness.state.candidates.length, 1);
  assert.equal(harness.state.candidates[0].sourceUrl, 'https://example.com/original');
  assert.equal(harness.state.candidates[0].holdReason, 'source_unreadable');
});

test('crawling publishes a verified statement by default, without a review step', async () => {
  const harness = createHarness({
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': readableSource },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 1);
  assert.equal(harness.state.candidates[0].status, 'auto_published');
  assert.equal(harness.run().itemsPublished, 1);
});

test('a stored legacy review-queue setting still publishes on crawl after the default change', async () => {
  const harness = createHarness({
    config: { publishMode: 'review_queue' },
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': readableSource },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 1);
});

test('an explicit review-queue choice made after the default change is respected', async () => {
  const harness = createHarness({
    config: { publishMode: 'review_queue', defaultsVersion: 2 },
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': readableSource },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 0);
  assert.equal(harness.state.candidates[0].status, 'pending');
});

test('a quote missing from the source is held instead of published', async () => {
  const harness = createHarness({
    config: { publishMode: 'auto_publish', defaultsVersion: 2 },
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': { rawText: 'An unrelated article about something else.', publishedAt: '2026-12-07' } },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 0);
  assert.equal(harness.state.candidates[0].status, 'pending');
  assert.equal(harness.state.candidates[0].holdReason, 'quote_not_found');
});

test('a source dated outside the window is held with the mismatching date', async () => {
  const harness = createHarness({
    config: { publishMode: 'auto_publish', defaultsVersion: 2 },
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': { ...readableSource, publishedAt: '2026-11-01' } },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 0);
  assert.equal(harness.state.candidates[0].holdReason, 'date_mismatch');
});

test('a grounding redirect is resolved before the source text is read', async () => {
  const redirect = 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc';
  const harness = createHarness({
    search: () => ({ items: [item({ sourceUrl: redirect })], groundingSources: [{ title: 'Interview', uri: redirect }] }),
    redirects: { [redirect]: 'https://example.com/interview' },
    sources: { 'https://example.com/interview': readableSource },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 1);
  assert.equal(harness.state.candidates[0].sourceUrl, 'https://example.com/interview');
});

test('restart cleanup leaves a long-running job alone and only resets an abandoned one', async () => {
  const harness = createHarness({ now: '2026-12-07T00:05:00Z' });
  const cleanup = harness.state.updates.find((entry) => entry.table === 'auto_crawl_runs' && entry.patch.status === 'failed');
  assert.ok(cleanup, 'startup marks abandoned runs as failed');
  const cutoff = new Date(cleanup.cond.parts.find((part: any) => part.op === 'lt').val).getTime();
  const ageMinutes = (Date.parse('2026-12-07T00:05:00Z') - cutoff) / 60000;
  assert.ok(ageMinutes >= 60, `cutoff of ${ageMinutes} minutes must tolerate a long crawl`);
});

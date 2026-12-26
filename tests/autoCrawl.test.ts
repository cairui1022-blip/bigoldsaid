// Behavioural regression for the daily crawler: real scheduler, real run loop, fake DB/search/network.
import assert from 'node:assert/strict';
import { Resolver } from 'node:dns/promises';
import { EventEmitter } from 'node:events';
import https from 'node:https';
import test from 'node:test';
import { readPublicSource } from '../src/lib/readPublicSource.ts';
import { readConnectedTopicSource } from '../src/lib/topicWatchConnectors.ts';
import { createHarness, item } from './autoCrawlHarness.ts';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

const readableSource = {
  rawText: 'Leader 1: We expect capacity to double before the end of next year.',
  publishedAt: '2026-12-07',
  sourceTitle: 'Interview with the researcher',
};

test('platform labels in storage, the pending queue and run totals follow actual X permalinks', async () => {
  const media = 'https://fox.com/story/fixture';
  const profile = 'https://x.com/fixture';
  const post = 'https://twitter.com/fixture/status/12345';
  const prior = { ...item({ sourceUrl: media, platform: 'x', evidenceQuote: 'The industry needs more storage for renewable energy.' }), id: 'old-x', leaderId: 'leader-1', runId: 'old-run', status: 'pending', sourceDateVerified: true };
  const h = createHarness({
    now: '2026-12-07T00:15:00Z',
    leaders: [{ id: 'leader-1', name: 'Leader 1', xHandle: 'fixture' }],
    existingCandidates: [prior],
    search: () => ({ items: [item({ platform: 'x', sourceUrl: media }), item({ platform: 'x', sourceUrl: profile }), item({ platform: 'news', sourceUrl: post })], groundingSources: [] }),
    readConnectedSource: async url => url.href === post ? { ...readableSource, finalUrl: post, verifiedPublishedAt: readableSource.publishedAt } : null,
  });
  assert.equal((await h.readStatus()).pendingCandidates[0].platform, 'news');
  assert.equal(h.state.candidates[0].platform, 'x', 'reading the queue does not rewrite legacy rows');
  await h.tick();
  assert.deepEqual(h.state.candidates.slice(1).map(row => [row.platform, row.status]), [
    ['news', 'pending'], ['social', 'pending'], ['x', 'auto_published'],
  ]);
  assert.equal(h.state.raws[0].platform, 'x');
  assert.deepEqual(Array.from(h.run().details[0].sourceChecks, (check: { xPost: boolean }) => check.xPost), [false, false, true]);
  assert.equal((await h.readLogs('2026-12-07')).runs[0].itemsPublishedOnX, 1);
  await h.approve(prior.id);
  assert.equal(h.state.raws.find(raw => raw.sourceUrl === media)?.platform, 'news');
});

test('historical X counts use the candidate URL, exclude approvals and admit missing audit rows', async () => {
  const row = { id: 'old-run', trigger: 'scheduled', startedAt: new Date('2026-12-07T00:00:05Z'), itemsPublished: 2, details: [] };
  const h = createHarness({ existingRuns: [row, { ...row, id: 'incomplete-audit' }], existingCandidates: [
    { runId: row.id, status: 'auto_published', platform: 'x', sourceUrl: 'https://example.com/article-about-x' },
    { runId: row.id, status: 'auto_published', platform: 'news', sourceUrl: 'https://x.com/fixture/status/6789' },
    { runId: row.id, status: 'approved', platform: 'x', sourceUrl: 'https://x.com/fixture/status/321' },
  ] });
  const { runs } = await h.readLogs('2026-12-07');
  assert.equal(runs.find((run: { id: string }) => run.id === row.id)?.itemsPublishedOnX, 1);
  assert.equal(runs.find((run: { id: string }) => run.id === 'incomplete-audit')?.itemsPublishedOnX, null);
});

test('schedule status distinguishes before due, grace, and overdue when only manual or prior-day runs exist', async () => {
  const h = createHarness({ now: '2026-12-06T23:59:00Z', existingRuns: [
    { id: 'old', trigger: 'scheduled', status: 'completed', startedAt: new Date('2026-12-06T00:00:00Z') },
    { id: 'manual', trigger: 'manual', status: 'running', startedAt: new Date('2026-12-06T23:50:00Z') },
  ] });
  assert.equal((await h.readStatus()).scheduleToday.status, 'not_due');
  h.setTime('2026-12-07T00:14:59Z');
  assert.equal((await h.readStatus()).scheduleToday.status, 'waiting');
  h.setTime('2026-12-07T00:15:00Z');
  const { scheduleToday } = await h.readStatus();
  assert.equal(scheduleToday.status, 'overdue');
  assert.equal(scheduleToday.blocker, 'another_run');
  assert.equal(scheduleToday.firstStartedAt, null);
  assert.equal(scheduleToday.alertAt, '2026-12-07T00:15:00.000Z');
  const yesterdayRunning = createHarness({ now: '2026-12-07T00:15:00Z', existingRuns: [
    { id: 'stale', trigger: 'scheduled', status: 'running', startedAt: new Date('2026-12-06T15:50:00Z') },
  ] });
  const overnight = (await yesterdayRunning.readStatus()).scheduleToday;
  assert.equal(overnight.status, 'overdue');
  assert.equal(overnight.blocker, 'another_run');
});

test('schedule reports late starts, incomplete and exhausted attempts, and completed zero separately', async () => {
  const cases = [
    { status: 'running', finishedAt: null, leadersFailed: 0, retryOfRunId: null, expect: 'running', retry: null },
    { status: 'completed', finishedAt: new Date('2026-12-07T00:16:00Z'), leadersFailed: 0, retryOfRunId: null, itemsPublished: 2, expect: 'completed', retry: null },
    { status: 'completed', finishedAt: new Date('2026-12-07T00:16:00Z'), leadersFailed: 0, retryOfRunId: null, expect: 'completed_zero', retry: null },
    { status: 'completed', finishedAt: new Date('2026-12-07T00:16:00Z'), leadersFailed: 1, retryOfRunId: null, expect: 'partial', retry: 'eligible' },
    { status: 'failed', finishedAt: new Date('2026-12-07T00:16:00Z'), leadersFailed: 1, retryOfRunId: 'old-run', expect: 'failed', retry: 'exhausted' },
  ];
  for (const trial of cases) {
    const h = createHarness({ now: '2026-12-07T00:18:00Z', existingRuns: [{ id: 'new-run', trigger: 'scheduled',
      startedAt: new Date('2026-12-07T00:15:00Z'), errorMessage: null, itemsPublished: 0, ...trial }] });
    const { scheduleToday } = await h.readStatus();
    assert.equal(scheduleToday.status, trial.expect);
    assert.equal(scheduleToday.retry, trial.retry);
    assert.equal(scheduleToday.startedLate, true);
  }
});

test('an on-time scheduled start is not reclassified as late by a later retry or manual run', async () => {
  const h = createHarness({ now: '2026-12-07T01:00:00Z', existingRuns: [
    { id: 'first', trigger: 'scheduled', status: 'completed', leadersFailed: 1, itemsPublished: 1, startedAt: new Date('2026-12-07T00:00:05Z') },
    { id: 'retry', trigger: 'scheduled', retryOfRunId: 'first', status: 'completed', leadersFailed: 0, errorMessage: null,
      itemsPublished: 0, startedAt: new Date('2026-12-07T00:20:00Z'), finishedAt: new Date('2026-12-07T00:30:00Z') },
    { id: 'manual', trigger: 'manual', status: 'completed', startedAt: new Date('2026-12-07T00:50:00Z') },
  ] });
  const { scheduleToday } = await h.readStatus();
  assert.equal(scheduleToday.status, 'completed_zero');
  assert.equal(scheduleToday.runId, 'retry');
  assert.equal(scheduleToday.latestRunItemsPublished, 0, 'counts refer to the latest scheduled attempt, not the whole day');
  assert.equal(scheduleToday.startedLate, false);
  assert.equal(scheduleToday.firstStartedAt, '2026-12-07T00:00:05.000Z');
});

test('schedule checks the saved hour and separates disabled schedules from unavailable search', async () => {
  const opts = { now: '2026-12-07T02:15:00Z', hasApiKey: false, config: { scheduleHourUtc8: 10 } };
  const { scheduleToday } = await createHarness(opts).readStatus();
  assert.equal(scheduleToday.status, 'overdue');
  assert.equal(scheduleToday.blocker, 'search_unavailable');
  assert.equal(scheduleToday.alertAt, '2026-12-07T02:15:00.000Z');
  const paused = await createHarness({ ...opts, config: { ...opts.config, enabled: false } }).readStatus();
  assert.equal(paused.scheduleToday.status, 'disabled');
});

test('a run that could not be created is retried later the same day', async () => {
  const harness = createHarness({ failRunInsert: true });
  await harness.tick();
  assert.equal(harness.state.runs.length, 0);
  harness.recoverRunInsert();
  await harness.tick('2026-12-07T03:00:00Z');
  assert.equal(harness.state.runs.length, 1, 'the same Beijing day must retry after the database recovers');
});

test('one persistently failing leader does not block the next daily batch', async () => {
  const harness = createHarness({
    leaderCount: 4,
    config: { leadersPerRun: 2 },
    search: ({ leaderName }) => {
      if (leaderName === 'Leader 2') throw new Error('persistent failure');
      return { items: [], groundingSources: [] };
    },
  });
  await harness.tick();
  await harness.tick('2026-12-07T00:15:00Z');
  await harness.tick('2026-12-07T01:00:00Z');
  assert.deepEqual(harness.state.searchCalls.map(call => call.leaderName), ['Leader 1', 'Leader 2', 'Leader 2']);
  await harness.tick('2026-12-08T00:05:00Z');
  assert.deepEqual(harness.state.searchCalls.slice(-2).map(call => call.leaderName), ['Leader 3', 'Leader 4']);
  assert.equal(harness.run(2).retryOfRunId, null);
});

test('crawling does not publish a second card for the same quote with a different lead-in', async () => {
  const first = item({ evidenceQuote: 'Our plan to increase capacity has three steps and requires access for independent evaluators.' });
  const second = item({ evidenceQuote: `In my view, ${first.evidenceQuote}`, summary: 'The article restates the same plan.' });
  const harness = createHarness({
    search: () => ({ items: [first, second], groundingSources: [] }),
    sources: { 'https://example.com/interview': { ...readableSource, rawText: `Leader 1: ${first.evidenceQuote}\nLeader 1: ${second.evidenceQuote}` } },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 1);
  assert.equal(harness.run().itemsPublished, 1);
  assert.equal(harness.run().itemsDeduplicated, 1);
});

test('one dated quote on one source is published once even when the model changes its category', async () => {
  const first = item({ viewpointType: 'prediction' });
  const second = item({ viewpointType: 'judgment', summary: 'The model gave this same quote another interpretation.' });
  const harness = createHarness({
    search: () => ({ items: [first, second], groundingSources: [] }),
    sources: { [first.sourceUrl!]: readableSource },
  });
  await harness.tick();
  assert.equal(harness.run().itemsPublished, 1);
  assert.equal(harness.run().itemsDeduplicated, 1);
  assert.equal(harness.state.viewpoints.length, 1);
});

test('distinct figures or signs in separate verified statements are not deduplicated', async () => {
  const quotes = ['2.5', '25', '-2.5'].map(rate => `We expect market capacity to change by ${rate} percent next year.`);
  const harness = createHarness({
    search: () => ({ items: quotes.map(evidenceQuote => item({ evidenceQuote })), groundingSources: [] }),
    sources: { 'https://example.com/interview': { ...readableSource, rawText: quotes.map(quote => `Leader 1: ${quote}`).join('\n') } },
  });
  await harness.tick();
  assert.equal(harness.run().itemsPublished, 3);
  assert.equal(harness.run().itemsDeduplicated, 0);
  assert.deepEqual(harness.state.viewpoints.map(viewpoint => viewpoint.evidenceQuote), quotes);
});

test('a successful zero-result search has a completion time without claiming any source was inspected', async () => {
  const harness = createHarness();
  await harness.tick();
  const log = harness.run().details[0];
  assert.equal(log.status, 'completed');
  assert.equal(log.finishedAt, '2026-12-07T00:05:00.000Z');
  assert.equal(log.discovered, 0);
  assert.deepEqual(log.sourceChecks, []);
});

test('per-source verification time is persisted for an auto-published quote', async () => {
  const harness = createHarness({
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': readableSource },
  });
  await harness.tick();
  const [check] = harness.run().details[0].sourceChecks;
  assert.equal(check.outcome, 'verified');
  assert.equal(check.checkedAt, '2026-12-07T00:05:00.000Z');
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

test('a search or stock-quote page cannot take precedence over the matching grounded original', async t => {
  for (const path of ['/search', '/finance/quote/FIXTURE:NASDAQ']) await t.test(path, async () => {
    const original = 'https://publisher.org/interview/capacity';
    const placeholder = `https://www.google.com${path}`;
    const harness = createHarness({
      search: () => ({ items: [item({ sourceUrl: placeholder })], groundingSources: [{ title: item().sourceTitle, uri: original }] }),
      sources: { [original]: readableSource },
    });
    await harness.tick();
    await harness.settle();
    assert.deepEqual(harness.state.readCalls, [original]);
    assert.equal(harness.run().itemsPublished, 1);
    assert.equal(harness.state.raws[0].sourceUrl, original);
  });
});

test('an unresolvable path can recover only to a unique same-publisher grounded article with the original dated quote', async () => {
  const original = 'https://publisher.org/interview/capacity';
  const wrongPath = 'https://publisher.org/wrong-path';
  const harness = createHarness({
    search: () => ({ items: [item({ sourceUrl: wrongPath })], groundingSources: [{ title: item().sourceTitle, uri: original }] }),
    sources: { [original]: readableSource },
  });
  await harness.tick();
  await harness.settle();
  assert.equal(harness.run().itemsPublished, 1);
  assert.equal(harness.state.raws[0].sourceUrl, original);
});

test('a readable but unverified model link can recover to a unique same-publisher grounded original', async () => {
  const wrong = 'https://publisher.org/news/unrelated';
  const original = 'https://publisher.org/interview/capacity';
  const h = createHarness({
    search: () => ({ items: [item({ sourceUrl: wrong })], groundingSources: [{ title: item().sourceTitle, uri: original }] }),
    sources: {
      [wrong]: { rawText: 'An unrelated article without the original date.' },
      [original]: readableSource,
    },
  });
  await h.tick();
  assert.equal(h.run().itemsPublished, 1);
  assert.equal(h.state.raws[0].sourceUrl, original);
});

test('a publisher soft 404 does not enter the pending queue as an undated article', async t => {
  const url = 'https://www.sohu.com/404.html';
  const html = '<html><head><title>404,您访问的页面已经不存在!</title></head><body><main><p>您访问的页面已经不存在。</p></main></body></html>';
  t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
  t.mock.method(https, 'get', (_url: URL, _options: object, receive: (response: EventEmitter) => void) => {
    const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
    receive(response);
    queueMicrotask(() => { response.emit('data', Buffer.from(html)); response.emit('end'); });
    return new EventEmitter();
  });
  const h = createHarness({
    search: () => ({ items: [item({ sourceUrl: url })], groundingSources: [] }),
    readSource: readPublicSource,
  });
  await h.tick();
  assert.equal(h.run().itemsRejected, 1);
  assert.equal(h.state.candidates.length, 0);
});

test('ambiguous grounded titles cannot substitute for a missing original', async () => {
  const first = 'https://publisher.org/interview/capacity';
  const second = 'https://publisher.org/news/other-interview';
  const harness = createHarness({
    search: () => ({ items: [item({ sourceUrl: 'https://www.google.com/search' })],
      groundingSources: [first, second].map(uri => ({ title: item().sourceTitle, uri })) }),
    sources: { [first]: readableSource, [second]: readableSource },
  });
  await harness.tick();
  assert.equal(harness.run().itemsPublished, 0);
  assert.equal(harness.run().itemsRejected, 1);
  assert.deepEqual(harness.state.readCalls, []);
});

test('X auto-publication needs the registered original author and an intact dated quote', async t => {
  const opinion = 'We project a 2.5 percent increase in market capacity next year.';
  const textWithoutOpinion = item().evidenceQuote;
  for (const [name, account, registered, text, outcome] of [
    ['canonical original', 'fixture', 'fixture', textWithoutOpinion, 'verified'],
    ['different actual account', 'lookalike', 'fixture', textWithoutOpinion, 'speaker_unverified'],
    ['unregistered account', 'fixture', null, textWithoutOpinion, 'speaker_unverified'],
    ['pure repost', 'fixture', 'fixture', `RT @another: ${textWithoutOpinion}`, 'source_unreadable'],
    ['decimal in original', 'fixture', 'fixture', opinion, 'verified'],
  ] as const) await t.test(name, async t => {
    const quote = name === 'decimal in original' ? opinion : textWithoutOpinion;
    const url = 'https://x.com/fixture/status/12345';
    const timestamp = Date.parse('2026-12-07T00:00:00Z') / 1000;
    t.mock.method(globalThis, 'fetch', async (address: URL) => {
      if (address.origin === 'https://api.x.com') {
        assert.equal(address.pathname, '/2/tweets/12345');
        return Response.json({ data: { id: '12345', text, created_at: '2026-12-07T00:00:00Z', author_id: '987' },
          includes: { users: [{ id: '987', name: 'Leader 1', username: account }] } });
      }
      assert.match(address.href, /^https:\/\/api\.[fv]xtwitter\.com\/2\/status\/12345$/u);
      return Response.json({ code: 200, tweet: {
        id: '12345', url: `https://x.com/${account}/status/12345`, text, created_timestamp: timestamp,
        author: { name: 'Leader 1', screen_name: account },
      } });
    });
    const harness = createHarness({ leaders: [{ id: 'leader-1', name: 'Leader 1', xHandle: registered }],
      search: () => ({ items: [item({ sourceUrl: `${url}/video/1`, platform: 'x', evidenceQuote: quote })], groundingSources: [] }),
      readConnectedSource: readConnectedTopicSource,
    });
    await harness.tick();
    await harness.settle();
    assert.deepEqual(harness.state.readCalls, [], 'no generic HTML fetch for an X original');
    assert.equal(harness.run().details[0].sourceChecks[0].outcome, outcome);
    assert.equal(harness.run().itemsPublished, outcome === 'verified' ? 1 : 0);
    if (outcome === 'verified') {
      assert.equal(harness.state.raws[0].sourceUrl, url);
      assert.equal(harness.state.viewpoints[0].evidenceQuote, quote);
    }
  });
});

test('an unavailable X post cannot be substituted with another post by that same account', async () => {
  const claimed = 'https://x.com/fixture/status/12345';
  const other = 'https://x.com/fixture/status/12346';
  const harness = createHarness({ leaders: [{ id: 'leader-1', name: 'Leader 1', xHandle: 'fixture' }],
    search: () => ({ items: [item({ sourceUrl: claimed, platform: 'x' })],
      groundingSources: [{ title: item().sourceTitle, uri: other }] }),
    sources: { [other]: readableSource },
  });
  await harness.tick();
  assert.equal(harness.run().itemsPublished, 0);
  assert.equal(harness.state.candidates[0].sourceUrl, claimed);
  assert.deepEqual(harness.state.readCalls, [], 'never use generic HTML to verify an X post');
});

test('publication preserves decimals and signs in the specific attributed passage', async t => {
  const original = 'We project a -2.5 percent change in output next year.';
  for (const [name, quote, signed, published] of [
    ['exact quote', original, false, 1],
    ['missing decimal', original.replace('-2.5', '-25'), false, 0],
    ['changed sign in signed prose', original.replace('-2.5', '2.5'), true, 0],
  ] as const) await t.test(name, async () => {
    const harness = createHarness({
      search: () => ({ items: [item({ evidenceQuote: quote })], groundingSources: [] }),
      readSource: async () => ({ ...readableSource, verifiedPublishedAt: readableSource.publishedAt,
        rawText: `${signed ? original : `“${original}” said Leader 1.`}\nOther Speaker: ${quote}`,
        signedArticle: signed ? { name: 'Leader 1', paragraphs: [original] } : null,
      }),
    });
    await harness.tick();
    assert.equal(harness.run().itemsPublished, published);
    if (!published) assert.equal(harness.state.candidates[0].holdReason, 'speaker_unverified');
  });
});

test('publication requires the dated quote to belong to the tracked speaker, not a borrowed or adjacent quote', async t => {
  const quote = item().evidenceQuote;
  for (const [name, rawText, published] of [
    ['direct transcript turn', `Leader 1: ${quote}`, 1],
    ['direct attribution with context', `“${quote}” Leader 1 said, in an interview.`, 1],
    ['transcript borrowing a claim', `Leader 1: According to Pat, ${quote}`, 0],
    ['explicit borrowing inside a quote', `Leader 1 said, “According to Pat, ${quote}”`, 0],
    ['suffix credits a report', `“${quote}” Leader 1 said, quoting a report by Pat.`, 0],
    ['attribution actually starts the next quote', `“${quote}” Leader 1 said, “I have no opinion about that.”`, 0],
  ] as const) await t.test(name, async () => {
    const harness = createHarness({
      search: () => ({ items: [item({ evidenceQuote: quote })], groundingSources: [] }),
      sources: { 'https://example.com/interview': { ...readableSource, rawText } },
    });
    await harness.tick();
    assert.equal(harness.run().itemsPublished, published);
    if (!published) assert.equal(harness.state.candidates[0].holdReason, 'speaker_unverified');
  });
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

test('an out-of-window model date does not discard an in-window original statement', async () => {
  const harness = createHarness({
    search: () => ({ items: [item({ publishedAt: '2026-11-01' })], groundingSources: [] }),
    sources: { 'https://example.com/interview': { ...readableSource, rawText: `Leader 1: ${item().evidenceQuote}` } },
  });
  await harness.tick();
  assert.equal(harness.run().itemsPublished, 1);
  assert.equal(harness.run().itemsRejected, 0);
  assert.equal(harness.state.candidates[0].publishedAt, '2026-12-07');
});

test('a missing model date does not discard a dated original statement', async () => {
  const harness = createHarness({
    search: () => ({ items: [item({ publishedAt: '' })], groundingSources: [] }),
    sources: { 'https://example.com/interview': { ...readableSource, rawText: `Leader 1: ${item().evidenceQuote}` } },
  });
  await harness.tick();
  assert.equal(harness.run().itemsPublished, 1);
  assert.equal(harness.state.candidates[0].publishedAt, '2026-12-07');
});

test('dates that could not be extracted do not accumulate identical holds or silently publish today', async () => {
  const harness = createHarness({
    search: () => ({ items: [item({ publishedAt: '' })], groundingSources: [] }),
    sources: { 'https://example.com/interview': { ...readableSource, publishedAt: '' } },
  });
  await harness.tick();
  await harness.tick('2026-12-08T00:05:00Z');
  assert.equal(harness.state.candidates.length, 1);
  const [candidate] = harness.state.candidates;
  assert.equal(candidate.holdReason, 'date_unverified');
  await assert.rejects(harness.approve(candidate.id), { code: 'invalid_date' });
  assert.equal(harness.state.viewpoints.length, 0);
});

test('an excerpt assigned to another speaker in the transcript never auto-publishes for the target', async () => {
  const harness = createHarness({
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': {
      ...readableSource, rawText: `Leader 1: Welcome to the interview.\nOther Speaker: ${item().evidenceQuote}`,
    } },
  });
  await harness.tick();
  assert.equal(harness.run().itemsPublished, 0);
  assert.equal(harness.state.candidates[0].holdReason, 'speaker_unverified');
});

test('a reporter’s paraphrase is not automatically published as the subject’s direct words', async () => {
  const candidate = item({ evidenceQuote: 'Leader 1 said the company would expand its capacity next year.' });
  const harness = createHarness({
    search: () => ({ items: [candidate], groundingSources: [] }),
    sources: { 'https://example.com/interview': { ...readableSource, rawText: candidate.evidenceQuote } },
  });
  await harness.tick();
  assert.equal(harness.run().itemsPublished, 0);
  assert.equal(harness.state.candidates[0].holdReason, 'speaker_unverified');
});

test('a publisher’s explicit direct quotation can still auto-publish', async () => {
  const harness = createHarness({
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': {
      ...readableSource, rawText: `“${item().evidenceQuote}” said Leader 1, a researcher.`,
    } },
  });
  await harness.tick();
  assert.equal(harness.run().itemsPublished, 1);
});

test('a target quoting someone else in a transcript is not the original speaker', async () => {
  const harness = createHarness({
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': {
      ...readableSource, rawText: `Leader 1: Our colleague said, “${item().evidenceQuote}”`,
    } },
  });
  await harness.tick();
  assert.equal(harness.run().itemsPublished, 0);
  assert.equal(harness.state.candidates[0].holdReason, 'speaker_unverified');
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

test('a past verification failure does not block later automatic publication of the same quote', async () => {
  const url = 'https://example.com/interview';
  const sources = { [url]: { ...readableSource, rawText: 'The excerpt was not available yet.' } };
  const harness = createHarness({
    search: () => ({ items: [item()], groundingSources: [] }), sources,
  });
  await harness.tick();
  assert.equal(harness.state.candidates[0].status, 'pending');
  assert.equal(harness.state.viewpoints.length, 0);

  const originalHoldId = harness.state.candidates[0].id;
  sources[url] = readableSource;
  await harness.tick('2026-12-08T00:05:00Z');
  assert.equal(harness.run(1).itemsPublished, 1);
  assert.equal(harness.state.viewpoints.length, 1);
  const closed = harness.state.candidates.find(row => row.id === originalHoldId);
  assert.equal(closed?.status, 'superseded');
  assert.equal(closed?.holdReason, 'quote_not_found', 'keep the original diagnostic');
  assert.equal(closed?.publishedViewpointId, harness.state.viewpoints[0].id);
  assert.equal(harness.run(0).itemsQueued, 1, 'do not rewrite the first attempt');
  assert.equal(harness.state.candidates.filter(row => row.status === 'auto_published').length, 1);
});

test('P1 re-observing an already published quote closes only its matching pending candidate', async () => {
  const found = item();
  const prior = { ...found, id: 'old-hold', status: 'pending', leaderId: 'leader-1', holdReason: 'date_unverified', publishedAt: '2026-11-30', sourceDateVerified: false };
  const unrelated = { ...prior, id: 'different-quote', evidenceQuote: 'Capacity could triple before the end of next year.' };
  const harness = createHarness({
    search: () => ({ items: [found], groundingSources: [] }),
    sources: { 'https://example.com/interview': readableSource },
    existingCandidates: [prior, unrelated],
  });
  // Simulate a viewpoint already present in the public library when the new run starts.
  harness.state.viewpoints.push({ ...found, rawUrl: found.sourceUrl, id: 'existing-vp', leaderId: 'leader-1', sourceDateVerified: true });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 1);
  assert.equal(harness.run().itemsDeduplicated, 1);
  assert.equal(harness.run().itemsPublished, 0);
  assert.equal(harness.state.candidates.find(row => row.id === prior.id)?.publishedViewpointId, 'existing-vp');
  assert.equal(harness.state.candidates.find(row => row.id === unrelated.id)?.status, 'pending');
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

test('a partial scheduled run retries only unfinished people before advancing the rotation', async () => {
  let outage = true;
  const harness = createHarness({
    leaderCount: 4,
    config: { leadersPerRun: 2 },
    search: ({ leaderName }) => {
      if (leaderName === 'Leader 2' && outage) throw new Error('simulated provider outage');
      return { items: [item()], groundingSources: [] };
    },
    sources: { 'https://example.com/interview': {
      ...readableSource, rawText: `${readableSource.rawText}\nLeader 2: ${item().evidenceQuote}`,
    } },
  });
  await harness.tick();
  assert.equal(harness.config().roundRobinOffset ?? 0, 0);
  outage = false;
  await harness.tick('2026-12-07T00:11:00Z');
  assert.deepEqual(harness.state.searchCalls.map(call => call.leaderName), ['Leader 1', 'Leader 2', 'Leader 2']);
  assert.equal(harness.run(1).retryOfRunId, harness.run().id);
  assert.equal(harness.run(1).itemsPublished, 1);
  assert.equal(harness.state.viewpoints.length, 2);
  assert.equal(harness.config().roundRobinOffset, 2);
  await harness.tick('2026-12-07T08:00:00Z');
  assert.equal(harness.state.runs.length, 2);
  await harness.tick('2026-12-08T00:05:00Z');
  assert.deepEqual(harness.state.searchCalls.slice(-2).map(call => call.leaderName), ['Leader 3', 'Leader 4']);
});

test('a restart supersedes a recent interrupted run even if a legacy marker says today was served', async () => {
  const target = (n: number) => ({ leaderId: `leader-${n}`, leaderName: `Leader ${n}`, leaderNameCn: null });
  const harness = createHarness({
    leaderCount: 3,
    config: { leadersPerRun: 2, lastScheduledDate: '2026-12-07' },
    existingRuns: [{
      id: 'abandoned', trigger: 'scheduled', status: 'running', mode: 'auto_publish',
      startedAt: new Date('2026-12-07T00:00:00Z'), lookbackDays: 4, rotationNextOffset: 2,
      targets: [target(1), target(2)], details: [{ ...target(1), status: 'completed' }, { ...target(2), status: 'running' }],
    }],
  });
  await harness.tick();
  assert.equal(harness.run().status, 'interrupted');
  assert.deepEqual(harness.state.searchCalls.map(call => call.leaderName), ['Leader 2']);
  assert.equal(harness.run(1).retryOfRunId, 'abandoned');
  assert.equal(harness.config().roundRobinOffset, 2);
});

test('only explicit original publication dates found in source HTML permit auto-publication', async t => {
  const snippets = [
    { name: 'generic meta date is only a preview hint', meta: '<meta name="date" content="2026-12-07">', hold: true },
    { name: 'an unlabelled header date is only a preview hint', prefix: '<p>December 7, 2026</p>', hold: true },
    { name: 'a fresh timestamp on an explicitly republished interview is not the original date',
      meta: '<meta property="article:published_time" content="2026-12-07T09:00:00+08:00">',
      prefix: '<p>Originally published on June 14, 2024.</p>', hold: true },
    { name: 'an original article with an explicit publication time can still publish',
      meta: '<meta property="article:published_time" content="2026-12-07T09:00:00+08:00">', hold: false },
  ];
  for (const { name, meta = '', prefix = '', hold } of snippets) {
    await t.test(name, async t => {
      const body = `<html><head>${meta}</head><body><article>${prefix}<p>${readableSource.rawText}</p></article></body></html>`;
      t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
      t.mock.method(https, 'get', (_url: URL, _options: object, receive: (response: EventEmitter) => void) => {
        const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
        receive(response);
        queueMicrotask(() => { response.emit('data', Buffer.from(body)); response.emit('end'); });
        return new EventEmitter();
      });
      const sourceUrl = 'https://example.com/interview';
      const harness = createHarness({ search: () => ({ items: [item()], groundingSources: [] }), readSource: readPublicSource });
      assert.equal((await readPublicSource(new URL(sourceUrl))).publishedAt, '2026-12-07', 'the manual preview keeps a date hint');
      await harness.tick();
      assert.equal(harness.state.viewpoints.length, hold ? 0 : 1);
      assert.equal(harness.state.candidates[0].holdReason, hold ? 'date_unverified' : null);
      assert.equal(harness.run().details[0].sourceChecks[0].outcome, hold ? 'date_unverified' : 'verified');
    });
  }
});

test('article JSON-LD supplies a date only when it identifies the exact original page', async t => {
  const url = 'https://example.com/interview';
  const article = { '@type': 'NewsArticle', mainEntityOfPage: { '@id': url }, datePublished: '2026-12-07T09:00:00+08:00' };
  const cases = [
    { name: 'matching original article in a graph', json: { '@graph': [article] }, publish: true },
    { name: 'unrelated recommended article', json: { ...article, mainEntityOfPage: 'https://example.com/recommended' }, publish: false },
    { name: 'publication date missing', json: { ...article, datePublished: undefined, dateModified: '2026-12-07' }, publish: false },
    { name: 'conflicting first publication dates', json: article, meta: '<meta name="datePublished" content="2026-12-06">', publish: false },
    { name: 'repeated meta field with another date', json: article,
      meta: '<meta name="datePublished" content="2026-12-07"><meta itemprop="datePublished" content="2026-12-06">', publish: false },
    { name: 'repeated structured time with another date', json: article,
      prefix: '<time itemprop="datePublished" datetime="2026-12-07"></time><time itemprop="datePublished" datetime="2026-12-06"></time>', publish: false },
    { name: 'article explicitly republished', json: article, prefix: '<p>This article was originally published on June 14, 2024.</p>', publish: false },
    { name: 'reprint attribution appears in the source footer', json: article, prefix: '<footer><p>Editorial credit</p><p>Originally published by another publisher.</p></footer>', publish: false },
    { name: 'article without its own page identity', json: { ...article, mainEntityOfPage: undefined }, publish: false },
    { name: 'inconsistent article identities', json: { ...article, url: 'https://example.com/other' }, publish: false },
  ];
  for (const { name, json, meta = '', prefix = '', publish } of cases) {
    await t.test(name, async t => {
      const body = `<html><head>${meta}<script type="application/ld+json">${JSON.stringify(json)}</script></head><body><article>${prefix}<p>${readableSource.rawText}</p></article></body></html>`;
      t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
      t.mock.method(https, 'get', (_url: URL, _options: object, receive: (response: EventEmitter) => void) => {
        const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
        receive(response);
        queueMicrotask(() => { response.emit('data', Buffer.from(body)); response.emit('end'); });
        return new EventEmitter();
      });
      const harness = createHarness({ search: () => ({ items: [item()], groundingSources: [] }), readSource: readPublicSource });
      await harness.tick();
      assert.equal(harness.run().itemsPublished, publish ? 1 : 0);
      assert.equal(harness.state.candidates[0]?.holdReason, publish ? null : 'date_unverified');
    });
  }
});

test('P1 source attribution from real HTML keeps the original speaker boundary', async t => {
  const quote = 'We expect capacity to double before the end of next year.';
  const google = 'https://blog.google/company-news/inside-google/message-ceo/fixture/';
  const nvidia = 'https://blogs.nvidia.com/blog/fixture/';
  const author = '<div class="uni-article-hero__author uni-article-hero__author--one-author"><p class="uni-article-hero__author-name">Mei Chen</p></div>';
  const authorBody = (text: string) => `<div class="article-container__content"><uni-article-paragraph><div class="rich-text">${text}</div></uni-article-paragraph></div>`;
  const cases = [
    { name: 'single official byline and own prose', url: google, byline: author, body: authorBody(`<p>${quote}</p>`), publishes: true },
    { name: 'byline outside the supported official site', url: 'https://example.com/fixture', byline: author, body: authorBody(`<p>${quote}</p>`), publishes: false },
    { name: 'another credited author', url: google, byline: `${author}${author.replace('Mei Chen','Lin Wu')}`, body: authorBody(`<p>${quote}</p>`), publishes: false },
    { name: 'AI summary not in the signed prose', url: google, byline: author, body: `<div class="uni-ai-summary"><p>${quote}</p></div>${authorBody('<p>We work on water.</p>')}`, publishes: false },
    { name: 'a signed article quotes another person', url: google, byline: author, body: authorBody(`<p>Our partner Lin Wu said, “${quote}”</p>`), publishes: false },
    { name: 'an author reading aloud from another report is not the original speaker', url: google, byline: author, body: authorBody(`<p>I am reading aloud from Pat’s report: ${quote}</p>`), publishes: false },
    { name: 'a block quote is not the author’s prose', url: google, byline: author, body: authorBody(`<blockquote><p>${quote}</p></blockquote>`), publishes: false },
    { name: 'an inline quote is not the author’s prose', url: google, byline: author, body: authorBody(`<p>We discussed the following finding: <q>${quote}</q></p>`), publishes: false },
    { name: 'unambiguous surname next to a direct quote', url: nvidia, byline: '', body: `<p>Researcher Mei Chen joined the panel.</p><p>“${quote}” Chen said.</p>`, publishes: true },
    { name: 'surname shared by two speakers', url: nvidia, byline: '', body: `<p>Mei Chen joined the panel with Lin Chen.</p><p>“${quote}” Chen said.</p>`, publishes: false },
    { name: 'surname also used with another initial', url: nvidia, byline: '', body: `<p>Mei Chen joined the panel. The moderator introduced L. Chen as the next speaker.</p><p>“${quote}” Chen said.</p>`, publishes: false },
    { name: 'surname without prior full-name context', url: nvidia, byline: '', body: `<p>“${quote}” Chen said.</p>`, publishes: false },
    { name: 'another full name contains the target as a suffix', url: nvidia, byline: '', body: `<p>Anna Mei Chen joined the panel.</p><p>“${quote}” Chen said.</p>`, publishes: false },
  ];
  for (const { name, url, byline, body, publishes } of cases) {
    await t.test(name, async t => {
      const html = `<html><head><meta property="article:published_time" content="2026-12-07"></head><body><article>${byline}${body}</article></body></html>`;
      t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
      t.mock.method(https, 'get', (_url: URL, _options: object, receive: (response: EventEmitter) => void) => {
        const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
        receive(response);
        queueMicrotask(() => { response.emit('data', Buffer.from(html)); response.emit('end'); });
        return new EventEmitter();
      });
      const harness = createHarness({ leaders: [{ id: 'leader-1', name: 'Mei Chen' }],
        search: () => ({ items: [item({ sourceUrl: url, evidenceQuote: quote })], groundingSources: [] }), readSource: readPublicSource });
      await harness.tick();
      assert.equal(harness.state.viewpoints.length, publishes ? 1 : 0);
      assert.equal(harness.state.candidates[0]?.status, publishes ? 'auto_published' : 'pending');
    });
  }
});

test('homepage ignores a redirect to another publisher before contacting it', async t => {
  const url = 'https://publisher.org/interview';
  for (const [final, published] of [
    ['https://www.publisher.org/interview', 1],
    ['https://another-publisher.org/year-in-review', 0],
  ] as const) await t.test(final, async t => {
    const requested: string[] = [];
    t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
    t.mock.method(https, 'get', (address: URL, _options: object, receive: (response: EventEmitter) => void) => {
      requested.push(address.href);
      if (address.href === url) {
        receive(Object.assign(new EventEmitter(), { statusCode: 302, headers: { location: final }, destroy() {} }));
      } else {
        const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
        receive(response);
        queueMicrotask(() => {
          response.emit('data', Buffer.from(`<html><head><meta property="article:published_time" content="2026-12-07"></head><body><article><p>${readableSource.rawText}</p></article></body></html>`));
          response.emit('end');
        });
      }
      return new EventEmitter();
    });
    const harness = createHarness({ search: () => ({ items: [item({ sourceUrl: url })], groundingSources: [] }), readSource: readPublicSource });
    await harness.tick();
    await harness.settle();
    assert.deepEqual(requested, published ? [url, final] : [url]);
    assert.equal(harness.run().itemsPublished, published);
    assert.equal(harness.state.candidates[0].sourceUrl, published ? final : url);
  });
});

test('a valid quote with a missing original publication date is held instead of published', async () => {
  const harness = createHarness({
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': { ...readableSource, publishedAt: '' } },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 0);
  assert.equal(harness.state.candidates[0].holdReason, 'date_unverified');
  assert.equal(harness.run().itemsQueued, 1);
});

test('manual logs use the start of the actual attempt if preparation crosses Beijing midnight', async () => {
  const preparing = deferred<void>();
  const prepared = deferred<boolean>();
  const harness = createHarness({ now: '2026-12-07T15:59:59.900Z', hasApiKey: () => {
    preparing.resolve();
    return prepared.promise;
  } });
  const run = harness.startRun({ trigger: 'manual' });
  await preparing.promise;
  harness.setTime('2026-12-07T16:00:00.100Z');
  prepared.resolve(true);
  await run;
  assert.equal(harness.state.searchCalls[0].today, '2026-12-08');
  assert.equal((await harness.readLogs('2026-12-07', 1)).runs.length, 0);
  assert.equal((await harness.readLogs('2026-12-08', 1)).runs.length, 1);
});

test('a manual interruption is recorded without promising an automatic retry', async () => {
  const harness = createHarness({ config: { enabled: false }, existingRuns: [{
    id: 'manual-abandoned', trigger: 'manual', status: 'running', mode: 'auto_publish', startedAt: new Date('2026-12-07T00:00:00Z'),
    targets: [{ leaderId: 'leader-1', leaderName: 'Leader 1', leaderNameCn: null }], details: [],
  }] });
  await harness.tick();
  assert.equal(harness.run().status, 'interrupted');
  assert.match(harness.run().errorMessage, /手动任务不会自动补跑/);
  assert.equal(harness.state.searchCalls.length, 0);
});

test('a manual rotation does not consume the next scheduled batch', async () => {
  const harness = createHarness({ leaderCount: 4, config: { leadersPerRun: 2 }, now: '2026-12-06T23:40:00Z' });
  await harness.startRun({ trigger: 'manual' });
  await harness.tick('2026-12-07T00:05:00Z');
  assert.deepEqual(harness.state.searchCalls.map(call => call.leaderName), ['Leader 1', 'Leader 2', 'Leader 1', 'Leader 2']);
});

test('simultaneous manual triggers admit only one run', async () => {
  let completeSearch!: (result: { items: []; groundingSources: [] }) => void;
  const search = new Promise<{ items: []; groundingSources: [] }>(resolve => { completeSearch = resolve; });
  const harness = createHarness({ search: () => search });
  try {
    const requests = await Promise.allSettled([
      harness.startRun({ trigger: 'manual' }),
      harness.startRun({ trigger: 'manual' }),
    ]);
    assert.equal(requests.filter(request => request.status === 'fulfilled').length, 1);
    assert.equal(harness.state.runs.length, 1);
    assert.equal(harness.state.searchCalls.length, 1);
    assert.equal(harness.run().status, 'running');
  } finally {
    completeSearch({ items: [], groundingSources: [] });
    await harness.settle();
  }
  assert.equal(harness.run().status, 'completed');
});

test('a next-day retry keeps the original publication window and is logged on its actual day', async () => {
  let outage = true;
  const harness = createHarness({
    now: '2026-12-07T15:58:00Z',
    leaderCount: 3,
    config: { leadersPerRun: 2, lookbackDays: 5 },
    search: ({ leaderName }) => {
      if (outage && leaderName === 'Leader 2') throw new Error('provider unavailable');
      return { items: [], groundingSources: [] };
    },
  });
  await harness.tick();
  assert.equal(harness.config().roundRobinOffset ?? 0, 0);
  outage = false;
  await harness.tick('2026-12-08T00:05:00Z');
  assert.deepEqual(harness.state.searchCalls.slice(2).map(call => [call.leaderName, call.lookbackDays]), [['Leader 2', 6]]);
  assert.equal(harness.config().roundRobinOffset, 2);
  assert.equal((await harness.readLogs('2026-12-07', 1)).runs[0].id, harness.run().id);
  const { runs } = await harness.readLogs('2026-12-08', 1);
  assert.equal(runs.length, 1);
  assert.equal(runs[0].retryOfRunId, harness.run().id);
  assert.equal(runs[0].retryOfDate, '2026-12-07');
});

test('an audit insert failure leaves no published viewpoint or published count', async () => {
  const harness = createHarness({
    failCandidateInsert: true,
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': readableSource },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 0);
  assert.equal(harness.state.raws.length, 0);
  assert.equal(harness.state.candidates.length, 0);
  assert.equal(harness.run().itemsPublished, 0);
  assert.equal(harness.run().status, 'failed');
  assert.match(harness.run().details[0].error, /入库失败/);
});

test('the log does not report zero collected data after saving an item and then failing', async () => {
  const laterUrl = 'https://example.org/transcript';
  const other = item({
    sourceUrl: laterUrl,
    sourceTitle: 'Conference transcript',
    summary: 'Experiment on a manufacturing robot.',
    evidenceQuote: 'Factory robots completed the entire assembly task during the pilot.',
  });
  const harness = createHarness({
    failCandidateInsert: laterUrl,
    search: () => ({ items: [item(), other], groundingSources: [] }),
    sources: {
      'https://example.com/interview': readableSource,
      [laterUrl]: { rawText: `Leader 1: ${other.evidenceQuote}`, publishedAt: '2026-12-07' },
    },
  });
  await harness.tick();
  const [run] = (await harness.readLogs('2026-12-07')).runs;
  assert.equal(run.status, 'failed');
  assert.equal(run.itemsPublished, 1);
  assert.equal(run.details[0].published, 1);
  assert.doesNotMatch(run.errorMessage, /没有取到任何数据|检索失败/);
});

const pendingCandidate = {
  ...item(), leaderId: 'leader-1', id: 'candidate-awaiting-review', status: 'pending', sourceDateVerified: true,
};

test('P1 manual approval never promotes an old model date without explicit confirmation', async () => {
  const legacy = { ...pendingCandidate, sourceDateVerified: false, contentVerified: true, holdReason: null };
  const harness = createHarness({ existingCandidates: [legacy] });
  await assert.rejects(harness.approve(legacy.id), { code: 'invalid_date' });
  await assert.rejects(harness.approve(legacy.id, '2026-12-08'), { code: 'invalid_date' });
  assert.equal(harness.state.viewpoints.length, 0);
  await harness.approve(legacy.id, '2026-12-06');
  const [candidate] = harness.state.candidates;
  assert.equal(candidate.publishedAt, '2026-12-06');
  assert.equal(candidate.sourceDateVerified, true);
  assert.equal(candidate.reviewedByUid, 'fixture-admin');
  assert.equal(harness.state.viewpoints[0].publishedAt.toISOString().slice(0, 10), '2026-12-06');
});

test('P1 a new held candidate does not store the search model’s date as an original date', async () => {
  const harness = createHarness({
    search: () => ({ items: [item()], groundingSources: [] }),
    sources: { 'https://example.com/interview': { ...readableSource, publishedAt: '' } },
  });
  await harness.tick();
  const [held] = harness.state.candidates;
  assert.equal(held.publishedAt, '');
  assert.equal(held.sourceDateVerified, false);
  await assert.rejects(harness.approve(held.id), { code: 'invalid_date' });
});

test('P1 a confirmed original date is not replaced by a conflicting approval input', async () => {
  const harness = createHarness({ existingCandidates: [pendingCandidate] });
  await assert.rejects(harness.approve(pendingCandidate.id, '2026-12-06'), { code: 'invalid_date' });
  assert.equal(harness.state.viewpoints.length, 0);
});

test('P1 bulk approval reports individual dispositions and continues past a missing date', async () => {
  const first = { ...pendingCandidate, id: 'good-first' };
  const missingDate = { ...pendingCandidate, id: 'unverified', publishedAt: '', sourceDateVerified: false };
  const last = { ...pendingCandidate, ...item({
    sourceUrl: 'https://example.com/another-statement', evidenceQuote: 'Solar power overtook gas generation in the pilot region.',
  }), id: 'good-last' };
  const duplicate = { ...first, id: 'duplicate' };
  const harness = createHarness({ existingCandidates: [first, missingDate, last, duplicate] });
  const result = await harness.approveSelected([first.id, missingDate.id, last.id, duplicate.id, 'not-found', first.id]);
  assert.equal(result.approved, 2);
  assert.equal(result.duplicates, 1);
  assert.equal(result.skipped, 2);
  assert.equal(result.failed, 0);
  assert.deepEqual(Array.from(result.items, (entry: any) => `${entry.id}:${entry.status}:${entry.reason ?? ''}`), [
    'good-first:published:', 'unverified:skipped:invalid_date', 'good-last:published:', 'duplicate:duplicate:', 'not-found:skipped:candidate_missing',
  ]);
  assert.equal(harness.state.viewpoints.length, 2);
  assert.equal(harness.state.candidates.find(row => row.id === missingDate.id)?.status, 'pending');
});

test('P1 a per-item write failure does not hide successful batch entries', async () => {
  const first = { ...pendingCandidate, id: 'fail-this' };
  const last = { ...pendingCandidate, leaderId: 'leader-2', id: 'publish-this' };
  const harness = createHarness({ leaderCount: 2, existingCandidates: [first, last], failCandidateReview: first.id });
  const result = await harness.approveSelected([first.id, last.id]);
  assert.equal(result.approved, 1);
  assert.equal(result.failed, 1);
  assert.equal(result.items[0].reason, 'write_failed');
  assert.equal(harness.state.viewpoints[0].leaderId, 'leader-2');
  assert.equal(harness.state.candidates.find(row => row.id === first.id)?.status, 'pending');
});

test('manual approval rolls back the quote and source if its audit write fails', async () => {
  const harness = createHarness({ existingCandidates: [pendingCandidate], failCandidateReview: true });
  await assert.rejects(harness.approve(pendingCandidate.id), /simulated approval audit failure/);
  assert.equal(harness.state.viewpoints.length, 0);
  assert.equal(harness.state.raws.length, 0);
  assert.equal(harness.state.candidates[0].status, 'pending');
});

test('approval does not publish a candidate rejected while the approval was preparing', async () => {
  const entered = deferred<void>();
  const release = deferred<null>();
  const harness = createHarness({ existingCandidates: [pendingCandidate], embed: () => { entered.resolve(); return release.promise; } });
  const blocked = assert.rejects(harness.approve(pendingCandidate.id), { code: 'already_reviewed' });
  try {
    await entered.promise;
    await harness.reject(pendingCandidate.id);
  } finally {
    release.resolve(null);
  }
  await blocked;
  assert.equal(harness.state.candidates[0].status, 'rejected');
  assert.equal(harness.state.viewpoints.length, 0);
});

test('missing bulk selection changes nothing, even with 101 pending candidates', async () => {
  const candidates = Array.from({ length: 101 }, (_, i) => ({ ...pendingCandidate, id: `candidate-${i}` }));
  const harness = createHarness({ existingCandidates: candidates });
  const skipped = await harness.approveSelected([]);
  assert.equal(skipped.approved, 0);
  assert.equal(harness.state.candidates.filter(c => c.status === 'pending').length, 101);
  const selected = await harness.approveSelected(['candidate-100']);
  assert.equal(selected.approved, 1);
  assert.equal(harness.state.candidates.filter(c => c.status === 'approved').map(c => c.id).join(), 'candidate-100');
});

test('daily log pages use Beijing midnight, keep deterministic ordering and report off-page anomalies', async () => {
  const run = (id: string, date: string) => ({ id, startedAt: new Date(date), trigger: 'manual', status: 'completed',
    details: [], itemsDiscovered: 0, itemsPublished: 0, leadersFailed: 0, errorMessage: null });
  const harness = createHarness({ existingRuns: [
    run('outside-earlier', '2026-12-06T15:59:59.999Z'),
    { ...run('first-in-day', '2026-12-06T16:00:00Z'), status: 'failed', itemsDiscovered: 2, itemsPublished: 1 },
    ...Array.from({ length: 15 }, (_, index) => run(`tied-${String(index).padStart(2, '0')}`, '2026-12-07T03:00:00Z')),
    run('outside-later', '2026-12-07T16:00:00Z'),
  ] });
  const first = await harness.readLogs('2026-12-07', 1);
  assert.equal(first.runs.length, 15);
  assert.equal(first.runs[0].id, 'tied-14');
  assert.equal(first.hasNext, true);
  assert.deepEqual({ ...first.overview }, { count: 16, anomalies: 1, discovered: 2, output: 1, firstAnomalyPage: 2 });
  const second = await harness.readLogs('2026-12-07', 2);
  assert.equal(second.runs.map((item: any) => item.id).join(), 'first-in-day');
  assert.equal(second.hasNext, false);
  assert.deepEqual({ ...second.overview }, { ...first.overview });
});

test('logs show only the hostname and auto-publication uses a rechecked public link without credentials', async () => {
  const publicLink = 'https://example.com/interview?id=125';
  const privateQuery = `${publicLink}&token=not-for-logs#private-access`;
  const harness = createHarness({
    search: () => ({ items: [item({ sourceUrl: privateQuery })], groundingSources: [{ title: 'Suggested', uri: 'https://suggestion.example.org' }] }),
    sources: { [privateQuery]: readableSource, [publicLink]: readableSource },
  });
  await harness.tick();
  const log = harness.run().details[0];
  assert.equal(log.sourceChecks?.length, 1);
  assert.equal(log.sourceChecks[0].host, 'example.com');
  assert.equal(log.sourceChecks[0].outcome, 'verified');
  assert.doesNotMatch(JSON.stringify(log), /not-for-logs|private-access|suggestion\.example\.org/);
  assert.deepEqual(harness.state.readCalls, [publicLink]);
  assert.equal(harness.state.raws[0].sourceUrl, publicLink);
  assert.equal(harness.state.candidates[0].sourceUrl, publicLink);
});

test('a quote reachable only via a credentialed URL is not verified at its public citation', async () => {
  const privateQuery = 'https://example.com/interview?access_token=fixture-secret';
  const harness = createHarness({
    search: () => ({ items: [item({ sourceUrl: privateQuery })], groundingSources: [] }),
    sources: { [privateQuery]: readableSource },
  });
  await harness.tick();
  assert.equal(harness.state.viewpoints.length, 0);
  assert.equal(harness.state.candidates[0].sourceUrl, 'https://example.com/interview');
  assert.equal(harness.state.candidates[0].holdReason, 'source_unreadable');
});

test('an unverified model draft cannot suppress a verified publisher-feed quote at the same URL', async () => {
  const url = 'https://feed.example.com/leader-1';
  const h = createHarness({
    search: () => ({ items: [item({ sourceUrl: url, evidenceQuote: 'This invented statement never appeared on the source page.' })], groundingSources: [] }),
    leaderFeed: async () => ({ searched: true, candidates: [{
      url, speaker: 'Leader 1', quote: item().evidenceQuote, dateHint: '2026-12-07',
    }] }),
    sources: { [url]: readableSource },
  });
  await h.tick();
  assert.equal(h.run().itemsPublished, 1);
  assert.equal(h.state.viewpoints[0].evidenceQuote, item().evidenceQuote);
});

test('a model quote with a different numeric sign cannot inherit publisher-feed verification', async () => {
  const url = 'https://feed.example.com/leader-1';
  const quote = 'We expect capacity growth to be -10% before the end of next year.';
  const h = createHarness({
    search: () => ({ items: [item({ sourceUrl: url, evidenceQuote: quote.replace('-10%', '10%') })], groundingSources: [] }),
    leaderFeed: async () => ({ searched: true, candidates: [{
      url, speaker: 'Leader 1', quote, dateHint: '2026-12-07',
    }] }),
    sources: { [url]: { ...readableSource, rawText: `Leader 1: ${quote}` } },
  });
  await h.tick();
  assert.equal(h.run().itemsPublished, 1);
  assert.equal(h.state.viewpoints[0].evidenceQuote, quote);
});

test('a failed model search does not discard verified publisher-feed statements', async () => {
  const h = createHarness({
    now: '2026-12-07T00:15:00Z',
    leaders: [{ id: 'leader-1', name: 'Leader 1', company: 'Fixture Lab', title: 'Researcher' }],
    search: () => { throw new Error('search provider offline'); },
    leaderFeed: async () => ({ searched: true, candidates: [{
      url: 'https://feed.example.com/leader-1', speaker: 'Leader 1',
      quote: 'We expect capacity to double before the end of next year.', dateHint: '2026-12-07',
    }] }),
    sources: { 'https://feed.example.com/leader-1': {
      rawText: 'Leader 1: We expect capacity to double before the end of next year.',
      publishedAt: '2026-12-07',
    } },
  });
  await h.tick();
  assert.equal(h.run().status, 'completed');
  assert.equal(h.run().details[0].status, 'completed');
  assert.equal(h.state.candidates.length, 1);
  assert.equal(h.state.candidates[0].sourceUrl, 'https://feed.example.com/leader-1');
});

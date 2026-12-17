import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planTopicWindow, scheduledTopicDayReady, summarizeTopicCoverage } from '../src/lib/topicWatchPolicy.ts';
import { createTopicWatchScheduler, runTopicWatchTick, type TopicWorkerDeps } from '../src/lib/topicWatchScheduler.ts';
import type { TopicCandidateCompletion, TopicCandidateWork, TopicDailyAnalysis, TopicSourceResult, TopicWork } from '../src/types/topicWatch.ts';

const day = '2026-12-17';
const moment = new Date(`${day}T09:00:00+08:00`);
const window = (kind: 'official' | 'media') => ({ kind, from: '2026-12-15', to: day, gap: null });
const topic: TopicWork = { id: 'topic', ownerUid: 'owner', query: '比特币发展', aliases: [], excludes: [], enabled: true, version: 1, ruleKey: 'rule', createdAt: '', updatedAt: '', rulesChangedAt: null, runId: 'run', attemptId: 'attempt', day, trigger: 'daily', remaining: [window('official'), window('media')], leaseToken: 'lease', leaseUntil: new Date(moment.getTime() + 300_000) };
const makeResult = (kind: 'official' | 'media', searched: boolean): TopicSourceResult => ({ kind, searched, status: searched ? 'searched' : 'search_failed', needsRetry: !searched, discovered: 0, blocked: 0, reasons: {}, evidence: [] });

test('Beijing daily cutover, inclusive windows and clipped catch-up gap', () => {
  assert.equal(scheduledTopicDayReady(new Date(`${day}T08:59:00+08:00`)), false);
  assert.equal(scheduledTopicDayReady(moment), true);
  assert.equal(planTopicWindow('first', moment, null).from, '2026-12-11');
  assert.equal(planTopicWindow('daily', moment, day).from, '2026-12-15');
  assert.equal(planTopicWindow('daily', moment, null).from, '2026-12-11', 'a source without any checkpoint retains the seven-day window');
  assert.deepEqual(planTopicWindow('catchup', moment, '2026-12-02').gap, { from: '2026-12-02', to: '2026-12-10' });
});

test('success with no results, partial coverage and failed search are distinct', () => {
  assert.equal(summarizeTopicCoverage([makeResult('official', true), makeResult('media', true)]), 'completed');
  assert.equal(summarizeTopicCoverage([makeResult('official', true), makeResult('media', false)]), 'partial');
  assert.equal(summarizeTopicCoverage([makeResult('official', false), makeResult('media', false)]), 'failed');
});

function fixture(work: TopicWork | null) {
  const discovered: string[] = [];
  const results: TopicSourceResult[] = [];
  const deps: TopicWorkerDeps = {
    now: () => moment, isPeopleCrawlActive: async () => false,
    repo: { claimTopicWork: async () => work, canWriteTopicWork: async () => true, recordTopicSource: async (_work, result) => {
      results.push(result); return { accepted: true, inserted: result.evidence.length };
    }, finishTopicWork: async () => true },
    discover: async input => { discovered.push(input.kind); return { searched: true, candidates: [] }; },
    verify: async () => ({ reason: 'quote_unverified', limited: false }),
    classify: async () => [],
  };
  return { deps, discovered, results };
}

test('retry searches only unfinished categories and prevents costs during people crawl', async () => {
  const retry = fixture({ ...topic, remaining: [window('media')] });
  await runTopicWatchTick(moment, retry.deps);
  assert.deepEqual(retry.discovered, ['media']);
  assert.deepEqual(retry.results.map(result => result.status), ['searched']);
  const busy = fixture(topic);
  busy.deps.isPeopleCrawlActive = async () => true;
  await runTopicWatchTick(moment, busy.deps);
  assert.equal(busy.discovered.length, 0);
});

test('late results and stale work do not start a new external operation', async () => {
  const late = fixture(topic);
  late.deps.repo.canWriteTopicWork = async () => late.discovered.length === 0;
  await runTopicWatchTick(moment, late.deps);
  assert.deepEqual(late.discovered, ['official']);
  assert.deepEqual(late.results, []);
  const delayed = fixture(null);
  await runTopicWatchTick(moment, delayed.deps);
  assert.equal(delayed.discovered.length, 0);
});

test('a source read failure preserves the verified opinions in the same category', async () => {
  const run = fixture({ ...topic, remaining: [window('media')] });
  run.deps.discover = async () => ({ searched: true, candidates: [
    { url: 'https://example.com/one', speaker: 'Fixture Author', quote: 'Bitcoin uptake depends on reliable custody.' },
    { url: 'https://example.com/two', speaker: 'Fixture Guest', quote: 'A second relevant opinion was unavailable.' },
  ] });
  run.deps.verify = async candidate => {
    if (candidate.url.endsWith('two')) throw new Error('temporary source failure');
    return { evidence: { evidenceKey: 'fixture', canonicalUrl: candidate.url, sourceTitle: 'Fixture article',
      speaker: candidate.speaker, quote: candidate.quote, publishedDay: day, verifiedAt: moment.toISOString(), kind: 'media', context: candidate.quote } };
  };
  run.deps.classify = async () => [{ index: 0, relevant: true, summary: '采用依赖可靠的托管。' }];
  await runTopicWatchTick(moment, run.deps);
  assert.equal(run.results[0].status, 'read_limited');
  assert.equal(run.results[0].needsRetry, true);
  assert.equal(run.results[0].evidence[0].evidenceKey, 'fixture');
});

test('a crawl outputs its grounded summary in the same worker run', async () => {
  const run = fixture({ ...topic, remaining: [window('media')] });
  const quote = 'Bitcoin adoption depends on reliable custody.';
  let generated = 0, saved: TopicDailyAnalysis | undefined;
  run.deps.analysis = {
    repo: {
      readPendingTopicAnalysis: async () => ({ query: topic.query, day,
        current: [{ entryId: 'entry-1', speaker: 'Fixture Author', quote, publishedDay: day, kind: 'media' }],
        prior: [], truncated: false }),
      saveTopicAnalysis: async (_work, analysis) => { saved = analysis; return true; },
    },
    generate: async ({ evidence }) => {
      generated++;
      return { highlights: [{ aspect: '主要判断' as const, kind: 'judgment' as const,
        text: evidence[0].quote, indexes: [0] }] };
    },
  };
  await runTopicWatchTick(moment, run.deps);
  assert.equal(generated, 1);
  assert.equal(saved?.state, 'ready');
  assert.equal(saved?.lastGood?.highlights[0].text, quote);
});

test('saving a topic wakes the worker without waiting for the periodic minute tick', async t => {
  t.mock.method(globalThis, 'setInterval', () => ({ unref() {} }) as ReturnType<typeof setInterval>);
  const run = fixture(null);
  let claims = 0;
  run.deps.repo.claimTopicWork = async () => { claims++; return null; };
  const scheduler = createTopicWatchScheduler(run.deps, async () => 'ready' as const);
  scheduler.start();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(claims, 1, 'startup performs the normal initial check');
  scheduler.wake();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(claims, 2, 'topic setup wakes the same worker immediately');
});

test('search completion queues candidates and source reads run separately with candidate-level outcomes', async () => {
  const sourceResults: TopicSourceResult[] = [];
  const completions: TopicCandidateCompletion[] = [];
  let claims = 0, releases = 0;
  const queued: TopicCandidateWork = {
    ...topic, leaseToken: 'candidate-lease', leaseUntil: new Date(moment.getTime() + 300_000),
    candidates: [{ id: 'candidate-1', domain: 'example.org', url: 'https://example.org/read', quote: 'Bitcoin adoption depends on reliable custody.',
      speaker: 'Fixture Author', kind: 'media', from: '2026-12-15', to: day, attempts: 0 }],
  };
  const deps = fixture(null).deps;
  deps.repo = {
    claimTopicWork: async () => topic.remaining.length === 2 ? { ...topic, remaining: [window('media')] } : null,
    canWriteTopicWork: async () => true,
    recordTopicSource: async (_work, result) => { sourceResults.push(result); return { accepted: true, inserted: 0 }; },
    finishTopicWork: async () => true,
    claimTopicCandidateWork: async () => claims++ ? null : queued,
    canWriteTopicCandidateWork: async () => true,
    completeTopicCandidate: async (_work, _id, completion) => { completions.push(completion); return { accepted: true, inserted: 1 }; },
    releaseTopicCandidateWork: async () => { releases++; },
  };
  deps.discover = async () => ({ searched: true, candidates: queued.candidates.map(({ id: _id, attempts: _attempts, kind: _kind, from: _from, to: _to, ...candidate }) => candidate) });
  let verifications = 0;
  deps.verify = async candidate => {
    verifications++;
    return { evidence: { evidenceKey: 'queued-evidence', canonicalUrl: candidate.url, sourceTitle: 'Fixture',
      speaker: candidate.speaker, quote: candidate.quote, publishedDay: day, verifiedAt: moment.toISOString(),
      kind: 'media', context: candidate.quote } };
  };
  deps.classify = async () => [{ index: 0, relevant: true, summary: '采用受托管可靠性影响。' }];

  await runTopicWatchTick(moment, deps);

  assert.equal(sourceResults[0].status, 'searched');
  assert.equal(sourceResults[0].needsRetry, false, 'a candidate read is never reclassified as a failed search');
  assert.equal(sourceResults[0].candidates?.length, 1);
  assert.equal(verifications, 1);
  assert.equal(completions[0].state, 'verified');
  assert.equal(completions[0].domainOutcome, 'accessible');
  assert.equal(releases, 1);
  assert.equal(claims, 1, 'the candidate phase claims independently after the search lease is released');
});

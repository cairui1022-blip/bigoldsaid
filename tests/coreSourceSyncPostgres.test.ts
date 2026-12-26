import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { Pool } from 'pg';
import { CoreSourceSyncRepository } from '../src/db/coreSourceSyncRepository.ts';
import { createCoreSourceRuntime } from '../src/lib/coreSourceRuntime.ts';
import { runCoreSourceTick } from '../src/lib/coreSourceSyncScheduler.ts';
import type { DiscoveredItem } from '../src/types/coreSourceSync.ts';

const url = process.env.CORE_SOURCE_SYNC_TEST_DATABASE_URL;
const at = (day: number, minute = 15) => new Date(Date.UTC(2026, 11, day, 0, minute));
const item = (id: string): DiscoveredItem => ({
  platform: 'x', contentId: id, authorPlatformId: '42', sourceUrl: `https://x.com/i/status/${id}`,
  uploadedAt: at(25, 1).toISOString(), title: 'X 原帖', text: 'AI 文本',
});
async function withRepo(run: (pool: Pool, repo: CoreSourceSyncRepository, setClock: (now: Date) => void) => Promise<void>) {
  const name = `core_sync_test_${randomUUID().replaceAll('-', '')}`;
  const root = new Pool({ connectionString: url });
  const pool = new Pool({ connectionString: url, options: `-c search_path=${name}` });
  try {
    await root.query(`CREATE SCHEMA ${name}`);
    let currentTime = at(25);
    const repo = new CoreSourceSyncRepository(pool, () => currentTime);
    await repo.ensureReady();
    await run(pool, repo, now => { currentTime = now; });
  } finally {
    await pool.end();
    await root.query(`DROP SCHEMA IF EXISTS ${name} CASCADE`);
    await root.end();
  }
}
async function enable(pool: Pool) {
  await pool.query(`UPDATE core_sync_sources SET state='enabled', platform_id='42', verified=true, leader_id=$1 WHERE id='x-elon-musk'`, [randomUUID()]);
}

test('catalog contains all candidates but gives them no access by default', { skip: !url }, () => withRepo(async (pool, repo) => {
  await Promise.all([repo.ensureReady(), new CoreSourceSyncRepository(pool).ensureReady()]);
  const rows = (await pool.query(`SELECT platform, count(*)::int AS count, bool_and(state='unconfigured' AND platform_id IS NULL) AS inactive FROM core_sync_sources GROUP BY platform ORDER BY platform`)).rows;
  assert.deepEqual(rows, [{ platform: 'x', count: 13, inactive: true }, { platform: 'youtube', count: 4, inactive: true }]);
  assert.equal(await repo.enqueueDay('2026-12-25', ['x', 'youtube']), 0);
}));

test('double enqueue creates only one run; a partial write keeps the cursor and is deduplicated on replay', { skip: !url }, () => withRepo(async (pool, repo) => {
  await enable(pool);
  const other = new CoreSourceSyncRepository(pool);
  assert.equal((await Promise.all([repo.enqueueDay('2026-12-25', ['x']), other.enqueueDay('2026-12-25', ['x'])])).reduce((a, b) => a + b), 1);
  const lease = (await repo.claimDue(at(25), ['x']))!;
  assert.equal(lease.initialSince.toISOString(), '2026-12-22T00:15:00.000Z');
  assert.equal(await repo.commitDiscovery(lease, [item('50')], '50', false), true);
  await repo.enqueueDay('2026-12-26', ['x']);
  const next = (await repo.claimDue(at(26), ['x']))!;
  assert.equal(next.cursor, null);
  assert.equal(next.initialSince.toISOString(), lease.initialSince.toISOString());
  assert.equal(await repo.commitDiscovery(next, [item('50'), item('51')], '51', true), true);
  assert.equal((await pool.query(`SELECT count(*)::int AS n FROM core_sync_candidates`)).rows[0].n, 2);
  assert.equal((await pool.query(`SELECT cursor FROM core_sync_sources WHERE id='x-elon-musk'`)).rows[0].cursor, '51');
}));

test('a failed candidate write rolls back earlier inserts and the cursor', { skip: !url }, () => withRepo(async (pool, repo) => {
  await enable(pool);
  await repo.enqueueDay('2026-12-25', ['x']);
  const lease = (await repo.claimDue(at(25), ['x']))!;
  await assert.rejects(repo.commitDiscovery(lease, [item('50'), { ...item('51'), uploadedAt: 'not-a-date' }], '51', true));
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM core_sync_candidates')).rows[0].n, 0);
  assert.equal((await pool.query(`SELECT cursor FROM core_sync_sources WHERE id='x-elon-musk'`)).rows[0].cursor, null);
}));

test('stale lease cannot commit, and same-source next day cannot overtake an active lease', { skip: !url }, () => withRepo(async (pool, repo) => {
  await enable(pool);
  const other = new CoreSourceSyncRepository(pool, () => at(25));
  await repo.enqueueDay('2026-12-25', ['x']);
  await repo.enqueueDay('2026-12-26', ['x']);
  const stale = (await repo.claimDue(at(25), ['x']))!;
  assert.equal(await other.claimDue(at(25, 16), ['x']), null);
  const fresh = (await other.claimDue(at(25, 30), ['x']))!;
  assert.equal(fresh.runId, stale.runId);
  assert.notEqual(fresh.leaseToken, stale.leaseToken);
  assert.equal(await repo.commitDiscovery(stale, [item('99')], '99', true), false);
  assert.equal(await other.commitDiscovery(fresh, [item('50')], '50', true), true);
  const next = (await repo.claimDue(at(26), ['x']))!;
  assert.equal(next.cursor, '50');
}));

test('an expired worker cannot write before another worker reclaims the lease', { skip: !url }, () => withRepo(async (pool, repo, setClock) => {
  await enable(pool);
  await repo.enqueueDay('2026-12-25', ['x']);
  const expired = (await repo.claimDue(at(25), ['x']))!;
  setClock(at(25, 20));
  assert.equal(await repo.commitDiscovery(expired, [item('99')], '99', true), false);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM core_sync_candidates')).rows[0].n, 0);
  const current = (await repo.claimDue(at(25, 20), ['x']))!;
  assert.equal(current.cursor, null);
  assert.equal(await repo.commitDiscovery(current, [item('50')], '50', true), true);
  const candidate = (await repo.claimVerification(at(25, 21), ['x']))!;
  setClock(at(25, 26));
  assert.equal(await repo.finishVerification(candidate, { kind: 'out_of_scope' }, at(25, 26)), false);
  assert.equal((await repo.listCandidates(current.runId, 1))?.items[0].state, 'pending');
}));

test('failed candidate persistence preserves the longer provider hold across days', { skip: !url }, () => withRepo(async (pool, repo) => {
  await enable(pool);
  await runCoreSourceTick(at(25), { repo, enabled: ['x'], discover: async () => ({
    items: [{ ...item('51'), uploadedAt: 'not-a-date' }], nextCursor: null, complete: false,
    failure: { code: 'rate_limited', retryAfterMs: 86_400_000 + 300_000 },
  }) });
  const failed = (await repo.listRunLogs('2026-12-25', 1)).items[0];
  assert.equal(failed.failure, 'write_failed');
  assert.equal(new Date(failed.nextAt!).toISOString(), '2026-12-26T00:20:00.000Z');
  await repo.enqueueDay('2026-12-26', ['x']);
  assert.equal(await repo.claimDue(at(26, 19), ['x']), null);
  assert.equal((await repo.claimDue(at(26, 20), ['x']))?.day, '2026-12-25');
}));

test('enabled sources log configuration failures with no external request and recover that same day', { skip: !url }, () => withRepo(async (pool, repo) => {
  await enable(pool);
  await pool.query(`UPDATE core_sync_sources SET state='enabled', platform_id='UCfixture', verified=true WHERE id='youtube-openai'`);
  const common = { repo, clock: () => at(25), findLeader: async () => null };
  let requests = 0;
  const blocked = createCoreSourceRuntime({ ...common, env: { CORE_SOURCE_X_ENABLED: '1', CORE_SOURCE_X_DAILY_REQUEST_LIMIT: '5',
    CORE_SOURCE_YOUTUBE_ENABLED: '1', YOUTUBE_DATA_API_KEY: 'fixture' }, fetchImpl: async () => { requests++; return Response.json({}); } });
  await blocked.tick();
  await blocked.tick();
  assert.equal(requests, 0);
  const logs = await repo.listRunLogs('2026-12-25', 1);
  assert.deepEqual(logs.items.map(r => [r.sourceId, r.status, r.failure, r.attempt]), [
    ['x-elon-musk', 'failed', 'missing_credentials', 0], ['youtube-openai', 'failed', 'budget_unconfigured', 0],
  ]);
  const corrected = createCoreSourceRuntime({ ...common, env: { CORE_SOURCE_X_ENABLED: '1', CORE_SOURCE_X_DAILY_REQUEST_LIMIT: '5', X_BEARER_TOKEN: 'fixture' },
    fetchImpl: async () => { requests++; return Response.json({ meta: { result_count: 0 } }); } });
  await corrected.tick();
  const resumed = (await repo.listRunLogs('2026-12-25', 1)).items[0];
  assert.equal(requests, 1);
  assert.equal(resumed.id, logs.items[0].id);
  assert.equal(resumed.status, 'no_updates');
}));

test('overdue automatic transcript rechecks do not run after day three; manual recheck still works', { skip: !url }, () => withRepo(async (pool, repo) => {
  await pool.query(`UPDATE core_sync_sources SET state='enabled', platform_id='UCfixture', verified=true WHERE id='youtube-openai'`);
  await repo.enqueueDay('2026-12-25', ['youtube']);
  const discovery = (await repo.claimDue(at(25), ['youtube']))!;
  await repo.commitDiscovery(discovery, [{ ...item('50'), platform: 'youtube', authorPlatformId: 'UCfixture' }], 'video', true);
  const first = (await repo.claimVerification(at(25, 17), ['youtube']))!;
  await repo.finishVerification(first, { kind: 'missing_evidence', reason: 'missing_transcript' }, at(25, 17));
  assert.equal(await repo.claimVerification(at(29), ['youtube']), null);
  assert.equal((await repo.listCandidates(discovery.runId, 1))?.items[0].nextAt, null);
  assert.equal(await repo.scheduleRecheck(first.id, ['youtube'], at(29)), 'queued');
  assert.equal((await repo.claimVerification(at(29), ['youtube']))?.id, first.id);
}));

test('daily platform budget is atomic across workers and a provider hold applies across scheduled days', { skip: !url }, () => withRepo(async (pool, repo) => {
  await enable(pool);
  const other = new CoreSourceSyncRepository(pool);
  const one = await Promise.all([repo.reserveRequest('x', '2026-12-25', 1, 1), other.reserveRequest('x', '2026-12-25', 1, 1)]);
  assert.equal(one.filter(Boolean).length, 1);
  assert.equal(await repo.reserveRequest('youtube', '2026-12-25', 1, 0), false);
  assert.equal(await repo.reserveRequest('x', '2026-12-26', 1, 1), true);
  await repo.enqueueDay('2026-12-25', ['x']);
  const lease = (await repo.claimDue(at(25), ['x']))!;
  await repo.commitDiscovery(lease, [], null, false, 'rate_limited', null, at(26, 30));
  await repo.enqueueDay('2026-12-26', ['x']);
  assert.equal(await repo.claimDue(at(26), ['x']), null);
  assert.equal((await repo.claimDue(at(26, 31), ['x']))?.day, '2026-12-26');
}));

test('admin binding, history and manual retries retain a single original Beijing day', { skip: !url }, () => withRepo(async (pool, repo) => {
  const id = 'x-elon-musk';
  const leaderId = randomUUID();
  await pool.query('CREATE TABLE leaders(id uuid PRIMARY KEY)');
  const binding = { platformId: '42', handle: '@elonmusk', leaderId, confirmed: true as const };
  assert.deepEqual(await repo.updateSource(id, { state: 'enabled' }), { status: 'unverified' });
  assert.deepEqual(await repo.updateSource(id, { state: 'enabled', binding }), { status: 'invalid_binding' });
  await pool.query('INSERT INTO leaders VALUES($1)', [leaderId]);
  assert.equal((await repo.updateSource(id, { state: 'enabled', binding })).status, 'updated');
  assert.equal((await repo.updateSource('x-elad-gil', { binding })).status, 'binding_in_use');
  await repo.enqueueDay('2026-12-25', ['x']);
  const first = (await repo.claimDue(at(25), ['x']))!;
  assert.equal((await repo.updateSource(id, { binding: { ...binding, platformId: '44' } })).status, 'binding_locked');
  await repo.commitDiscovery(first, [item('50')], null, false, 'upstream');
  assert.equal(await repo.scheduleRetry(first.runId, [], at(26)), 'platform_disabled');
  const attempts = await Promise.all([repo.scheduleRetry(first.runId, ['x'], at(26)), repo.scheduleRetry(first.runId, ['x'], at(26))]);
  assert.deepEqual(attempts.sort(), ['already_queued', 'queued']);
  const retry = (await repo.claimDue(at(26)))!;
  assert.equal(retry.runId, first.runId);
  await repo.commitDiscovery(retry, [item('50')], '50', true);
  const candidate = (await repo.claimVerification(at(26)))!;
  assert.equal(await repo.finishVerification(candidate, { kind: 'missing_evidence', reason: 'source_unreadable' }, at(26)), true);
  assert.equal(await repo.scheduleRecheck(candidate.id, [], at(26)), 'platform_disabled');
  assert.equal(await repo.scheduleRecheck(candidate.id, ['x'], at(26)), 'queued');
  assert.equal(await repo.scheduleRecheck(candidate.id, ['x'], at(26)), 'already_queued');
  const recheck = (await repo.claimVerification(at(26)))!;
  const logs = await repo.listRunLogs('2026-12-25', 1);
  assert.equal(logs.total, 1);
  const run = logs.items[0];
  assert.equal(run.day, '2026-12-25');
  assert.equal(run.status, 'new_items');
  assert.equal(run.attempts.length, 2);
  assert.equal(new Date(run.attempts[0].startedAt).toISOString(), at(26).toISOString());
  assert.equal(run.candidates[0].uploadDay, '2026-12-25');
  assert.equal(run.candidates[0].ingestedDay, null);
  assert.equal(run.duplicates, 1);
  assert.equal(run.missing, 1);
  assert.equal((await repo.listRunLogs('2026-12-25', 2)).items.length, 0);
  assert.equal((await repo.updateSource(id, { state: 'paused' })).status, 'updated');
  assert.equal(await repo.finishVerification(recheck, { kind: 'out_of_scope' }, at(26)), false);
  assert.equal(await repo.claimVerification(at(26)), null);
  assert.equal((await repo.listRunLogs('2026-12-25', 1)).total, 1);
}));

test('core run overview locates an off-page failure while counting publications independently', { skip: !url }, () => withRepo(async (pool, repo) => {
  await pool.query(`INSERT INTO core_sync_sources(id,platform,name)
    SELECT 'fixture-' || lpad(n::text,2,'0'),'x','Fixture' FROM generate_series(1,21) n`);
  await pool.query(`INSERT INTO core_sync_runs(source_id,scheduled_day,status,discovered)
    SELECT id,'2026-12-25',CASE WHEN id='fixture-21' THEN 'partial' ELSE 'no_updates' END,
      CASE WHEN id='fixture-21' THEN 2 ELSE 0 END FROM core_sync_sources WHERE id LIKE 'fixture-%'`);
  await pool.query(`INSERT INTO core_sync_candidates(source_id,run_id,platform,content_id,author_platform_id,source_url,
    uploaded_at,title,body,discovered_at,state,published_count)
    SELECT source_id,id,'x','50','42','https://x.com/i/status/50',now(),'Fixture','Fixture',now(),'published',1
    FROM core_sync_runs WHERE source_id='fixture-21'`);
  const [first, second, empty] = await Promise.all([
    repo.listRunLogs('2026-12-25', 1), repo.listRunLogs('2026-12-25', 2), repo.listRunLogs('2026-12-26', 1),
  ]);
  assert.equal(first.items.length, 20);
  assert.ok(first.items.every(run => run.status === 'no_updates'));
  assert.equal(second.items[0].status, 'partial');
  assert.equal(second.items[0].published, 1);
  assert.deepEqual(first.overview, { count: 21, anomalies: 1, discovered: 2, output: 1, firstAnomalyPage: 2 });
  assert.deepEqual(second.overview, first.overview);
  assert.deepEqual(empty.overview, { count: 0, anomalies: 0, discovered: 0, output: 0, firstAnomalyPage: null });
}));

test('interrupted leases stop after four automatic attempts; manual verification cannot bypass a provider hold', { skip: !url }, () => withRepo(async (pool, repo) => {
  await enable(pool);
  await repo.enqueueDay('2026-12-25', ['x']);
  let last = (await repo.claimDue(at(25)))!;
  await repo.commitDiscovery(last, [item('80')], null, false, 'upstream', at(25, 21));
  for (const minute of [21, 27, 33]) last = (await repo.claimDue(at(25, minute)))!;
  assert.equal(last.attempt, 4);
  assert.equal(await repo.claimDue(at(25, 39)), null);
  let log = (await repo.listRunLogs('2026-12-25', 1)).items[0];
  assert.equal(log.status, 'partial');
  assert.equal(log.failure, 'interrupted');
  assert.equal(await repo.commitDiscovery(last, [], '100', true), false);
  assert.equal(await repo.claimDue(at(25, 45)), null);
  const candidate = (await repo.claimVerification(at(25, 39)))!;
  await repo.finishVerification(candidate, { kind: 'retryable', reason: 'rate_limited', nextAt: at(26), notBefore: at(26) }, at(25, 39));
  assert.equal(await repo.scheduleRecheck(candidate.id, ['x'], at(25, 40)), 'queued');
  assert.equal(await repo.claimVerification(at(25, 50)), null);
  let recheck = (await repo.claimVerification(at(26)))!;
  for (const minute of [21, 27, 33]) recheck = (await repo.claimVerification(at(26, minute)))!;
  assert.equal(recheck.attempt, 4);
  assert.equal(await repo.claimVerification(at(26, 39)), null);
  assert.equal(await repo.finishVerification(recheck, { kind: 'out_of_scope' }, at(26, 40)), false);
  log = (await repo.listRunLogs('2026-12-25', 1)).items[0];
  assert.equal(log.candidates[0].state, 'retryable');
  assert.equal(log.candidates[0].reason, 'interrupted');
}));

test('candidate details remain accessible beyond the first page, with a stable order', { skip: !url }, () => withRepo(async (pool, repo) => {
  await enable(pool);
  await repo.enqueueDay('2026-12-25', ['x']);
  const lease = (await repo.claimDue(at(25)))!;
  await repo.commitDiscovery(lease, Array.from({ length: 28 }, (_, i) => item(String(100 + i))), '127', true);
  const [first, second] = await Promise.all([repo.listCandidates(lease.runId, 1), repo.listCandidates(lease.runId, 2)]);
  const log = (await repo.listRunLogs('2026-12-25', 1)).items[0];
  assert.equal(first?.total, 28);
  assert.deepEqual(first?.items, log.candidates);
  assert.equal(second?.items.length, 3);
  assert.equal(new Set([...first!.items, ...second!.items].map(c => c.id)).size, 28);
  assert.equal(await repo.listCandidates(randomUUID(), 1), null);
}));

async function fixturePublicationTables(pool: Pool) {
  await pool.query(`CREATE TABLE raw_contents(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),leader_id uuid, platform text,source_url text UNIQUE,title text,raw_text text,published_at timestamptz,status text,created_by_uid text,created_at timestamptz DEFAULT now());
    CREATE TABLE atomic_viewpoints(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),leader_id uuid,raw_content_id uuid,summary text,evidence_quote text CHECK(evidence_quote <> 'rollback'),
      original_quote_fingerprint text, evidence_translation text,source_citation text,viewpoint_type text,domain_tag text,time_horizon text,target_year integer,reasoning_premise text,
      verification_status text,verification_note text,verification_evidence_url text,verified_at timestamptz,reviewed_by_uid text,archived_review_suppressed boolean,date_details jsonb,
      source_date_verified boolean,embedding jsonb,published_at timestamptz,video_timestamp_sec integer,screenshot_url text,created_at timestamptz DEFAULT now());`);
}

test('late evidence publishes once and keeps discovery progress; orphan publications roll back', { skip: !url }, () => withRepo(async (pool, repo) => {
  await fixturePublicationTables(pool);
  await enable(pool);
  await repo.enqueueDay('2026-12-25', ['x']);
  const discovery = (await repo.claimDue(at(25), ['x']))!;
  await repo.commitDiscovery(discovery, [item('50'), item('51'), item('52')], '52', true);
  const first = (await repo.claimVerification(at(25, 17), ['x']))!;
  const view = { leaderId: discovery.source.leaderId!, platform: 'x', sourceUrl: first.item.sourceUrl,
    sourceTitle: 'X', publishedAt: '2026-12-25', summary: 'Headline', evidenceQuote: 'We expect AI to improve scientific research in the coming years.',
    evidenceTranslation: null, domainTag: 'AI与世界模型', viewpointType: 'judgment', timeHorizon: 'none', targetYear: null, reasoningPremise: null,
    createdByUid: 'system_core_source_sync' };
  const result = { kind: 'verified' as const, evidenceUrl: first.item.sourceUrl, views: [view] };
  await assert.rejects(repo.finishVerification(first, { ...result, views: [view, { ...view, evidenceQuote: 'rollback' }] }, at(25, 17)),
    (error: unknown) => (error as { cause?: { code?: string } }).cause?.code === '23514');
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM atomic_viewpoints')).rows[0].count, 0);
  assert.equal(await repo.finishVerification(first, result, at(25, 18)), true);
  assert.equal(await repo.finishVerification(first, result, at(25, 18)), false);
  assert.equal((await pool.query('SELECT cursor FROM core_sync_sources WHERE id=$1', [discovery.source.id])).rows[0].cursor, '52');
  const posts = await pool.query('SELECT evidence_quote FROM atomic_viewpoints');
  assert.deepEqual(posts.rows, [{ evidence_quote: view.evidenceQuote }]);
}));

test('YouTube keeps a video found before its transcript and can publish after a scheduled recheck', { skip: !url }, () => withRepo(async (pool, repo) => {
  await fixturePublicationTables(pool);
  await pool.query(`UPDATE core_sync_sources SET state='enabled', platform_id='UCfixture', verified=true WHERE id='youtube-openai'`);
  await repo.enqueueDay('2026-12-25', ['youtube']);
  const discovery = (await repo.claimDue(at(25), ['youtube']))!;
  const video = { ...item('50'), platform: 'youtube' as const, contentId: 'pub12345678', authorPlatformId: 'UCfixture', sourceUrl: 'https://www.youtube.com/watch?v=pub12345678' };
  await repo.commitDiscovery(discovery, [video], video.contentId, true);
  const first = (await repo.claimVerification(at(25, 17), ['youtube']))!;
  await repo.finishVerification(first, { kind: 'missing_evidence', reason: 'missing_transcript' }, at(25, 17));
  assert.equal(await repo.claimVerification(at(25, 50), ['youtube']), null);
  const recheck = (await repo.claimVerification(at(26), ['youtube']))!;
  assert.equal(recheck.id, first.id);
  assert.equal(recheck.transcriptChecks, 1);
  const leaderId = randomUUID();
  const duplicate = 'Our AI system will improve the accuracy of complex code review.';
  const seed = await pool.query(`INSERT INTO raw_contents(source_url,raw_text) VALUES('https://youtu.be/pub12345678',$1) RETURNING id`, [duplicate]);
  await pool.query(`INSERT INTO atomic_viewpoints(leader_id,raw_content_id,evidence_quote,source_date_verified) VALUES($1,$2,$3,true)`, [leaderId, seed.rows[0].id, duplicate]);
  const newQuote = 'I expect AI systems can become more useful at mathematical reasoning.';
  const view = { leaderId, platform: 'youtube', sourceUrl: video.sourceUrl, sourceTitle: 'Video title', publishedAt: '2026-12-20', summary: 'Summary',
    evidenceQuote: duplicate, evidenceTranslation: null, domainTag: 'AI与世界模型', viewpointType: 'judgment', timeHorizon: 'none', targetYear: null,
    reasoningPremise: null, videoTimestampSec: 62 };
  await repo.finishVerification(recheck, { kind: 'verified', evidenceUrl: 'https://openai.com/transcript', views: [view, { ...view, evidenceQuote: newQuote }] }, at(26));
  const rows = await pool.query(`SELECT evidence_quote,video_timestamp_sec FROM atomic_viewpoints ORDER BY video_timestamp_sec NULLS FIRST`);
  assert.deepEqual(rows.rows, [{ evidence_quote: duplicate, video_timestamp_sec: null }, { evidence_quote: newQuote, video_timestamp_sec: 62 }]);
  assert.equal((await pool.query('SELECT published_count FROM core_sync_candidates')).rows[0].published_count, 1);
}));

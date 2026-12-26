import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import express from 'express';
import { Pool } from 'pg';
import { signSessionToken } from '../src/lib/authCrypto.ts';
import { TopicWatchRepository } from '../src/db/topicWatchRepository.ts';
import type { TopicEvidence, TopicSourceResult, TopicWork } from '../src/types/topicWatch.ts';

const dbUrl = process.env.TOPIC_WATCH_TEST_DATABASE_URL;
const schema = `topic_watch_ops_${randomUUID().replaceAll('-', '')}`;
const member = 'fixture-secret-owner';
const privateTitle = '私人测试话题：比特币发展';
const rawUpstreamError = 'https://example.com/sensitive-upstream-response';
const firstDay = '2026-06-26';
const secondDay = '2026-06-27';
const zeroDay = '2026-06-28';
const failureDay = '2026-06-29';
const bulkDay = '2026-06-25';
const referenceTick = new Date(`${firstDay}T09:00:00+08:00`);
let root: Pool | undefined;
let pool: Pool | undefined;
let repo: TopicWatchRepository | undefined;
let server: ReturnType<ReturnType<typeof express>['listen']>;
let origin: string;
let repoReads = 0;

before(async () => {
  if (dbUrl) {
    // Set the existing application pool before auth imports it. No fallback
    // to local .env or production SQL settings is allowed in this test.
    root = new Pool({ connectionString: dbUrl });
    await root.query(`CREATE SCHEMA "${schema}"`);
    pool = new Pool({ connectionString: dbUrl, options: `-c search_path=${schema}` });
    await pool.query(`CREATE TABLE users (
      id serial PRIMARY KEY, uid text NOT NULL UNIQUE, email text, phone text, password_hash text,
      auth_provider text NOT NULL, role text NOT NULL, display_name text, created_at timestamptz NOT NULL DEFAULT now()
    )`);
    await pool.query(`INSERT INTO users(uid, auth_provider, role) VALUES ($1, 'phone', 'user')`, [member]);
    global._postgresPool = pool;
    repo = new TopicWatchRepository(pool);
  }
  const { createTopicWatchAdminRouter } = await import('../src/routes/topicWatch.ts');
  const app = express();
  app.use('/api/admin/topic-watch', createTopicWatchAdminRouter({
    async listTopicOpsLogs(day, page) {
      repoReads++;
      if (day === failureDay) throw new Error(rawUpstreamError);
      return repo ? repo.listTopicOpsLogs(day, page) : { day, page, total: 0, attempts: 0, items: [] };
    },
    async getTopicOpsStats(day) {
      repoReads++;
      return { day, attempts: 0, verified: 0, rejected: 0, retrying: 0, restricted: 0,
        backlog: { pending: 0, retrying: 0, processing: 0 }, reasons: [], domains: [] };
    },
  }));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  origin = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (server) await new Promise<void>(done => server.close(() => done()));
  await pool?.end();
  await root?.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await root?.end();
});

function logs(query: string, caller: 'guest' | 'member' | 'admin' = 'admin') {
  const token = caller === 'guest' ? null : signSessionToken({
    uid: caller === 'member' ? member : 'fixture-admin', email: null, phone: null, name: null,
    // Auth must use the persisted phone user's role, not the role in the token.
    role: 'admin', authProvider: caller === 'member' ? 'phone' : 'admin_passcode',
  });
  return fetch(`${origin}/api/admin/topic-watch/logs?${query}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
}

test('newly enabled optional sources reopen only their unavailable current-day coverage', async () => {
  const policy = await import('../src/lib/topicWatchPolicy.ts') as unknown as {
    activateUnavailableTopicSources?: (rows: Array<Record<string, unknown>>, enabled: string[]) => Array<Record<string, unknown>>;
  };
  assert.equal(typeof policy.activateUnavailableTopicSources, 'function');
  const base = { from: '2026-12-15', to: '2026-12-17', gap: null, inserted: 0, duplicates: 0, blocked: 2, reasons: { unavailable: 1 } };
  const rows = [
    { ...base, kind: 'x', status: 'unavailable', searched: false, needsRetry: false, discovered: 0 },
    { ...base, kind: 'official', status: 'unavailable', searched: false, needsRetry: false, discovered: 0 },
    { ...base, kind: 'social', status: 'searched', searched: true, needsRetry: false, discovered: 3 },
  ];
  assert.deepEqual(policy.activateUnavailableTopicSources!(rows, ['x']), [
    { ...rows[0], status: 'pending', needsRetry: true, blocked: 0, reasons: {} },
    rows[1],
    rows[2],
  ]);
});

test('topic sync logs reject guests and invalid query parameters before reading storage', async () => {
  const before = repoReads;
  const guest = await logs(`date=${firstDay}&page=1`, 'guest');
  assert.equal(guest.status, 401);
  assert.equal(guest.headers.get('cache-control'), 'private, no-store');
  for (const query of ['date=2026-02-30&page=1', `date=${firstDay}&page=0`, `date=${firstDay}&page=1&page=2`, `date=${firstDay}&topic=should-not-be-read`]) {
    assert.equal((await logs(query)).status, 400);
  }
  assert.equal(repoReads, before);
});

test('topic health metrics validate dates and stay behind admin authentication', async () => {
  const url = `${origin}/api/admin/topic-watch/stats?date=${firstDay}`;
  assert.equal((await fetch(url)).status, 401);
  assert.equal((await fetch(`${origin}/api/admin/topic-watch/stats?date=2026-02-30`, {
    headers: { Authorization: `Bearer ${signSessionToken({ uid: 'fixture-admin', email: null, phone: null,
      name: null, role: 'admin', authProvider: 'admin_passcode' })}` },
  })).status, 400);
  const response = await fetch(url, { headers: { Authorization: `Bearer ${signSessionToken({
    uid: 'fixture-admin', email: null, phone: null, name: null, role: 'admin', authProvider: 'admin_passcode',
  })}` } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal((await response.json()).day, firstDay);
});

test('a valid member session cannot access topic operations', { skip: !dbUrl }, async () => {
  const before = repoReads;
  assert.equal((await logs(`date=${firstDay}&page=1`, 'member')).status, 403);
  assert.equal(repoReads, before);
});

test('operations distinguish no runs from a loading error without returning raw errors', async () => {
  const empty = await logs(`date=${zeroDay}`);
  assert.equal(empty.status, 200);
  assert.equal(empty.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await empty.json(), { day: zeroDay, page: 1, total: 0, attempts: 0, items: [],
    ...(dbUrl ? { overview: { count: 0, anomalies: 0, discovered: 0, output: 0, firstAnomalyPage: null } } : {}),
  });
  const broken = await logs(`date=${failureDay}`);
  assert.equal(broken.status, 503);
  const serialized = await broken.text();
  assert.match(serialized, /话题抓取日志/);
  assert.ok(!serialized.includes(rawUpstreamError));
});

test('the topic scheduler is off by default even when providers are selected', async t => {
  const old = { search: process.env.TOPIC_WATCH_SEARCH_PROVIDER, analysis: process.env.TOPIC_WATCH_ANALYSIS_PROVIDER, enabled: process.env.TOPIC_WATCH_WORKER_ENABLED };
  t.after(() => {
    for (const [key, value] of Object.entries({ TOPIC_WATCH_SEARCH_PROVIDER: old.search, TOPIC_WATCH_ANALYSIS_PROVIDER: old.analysis, TOPIC_WATCH_WORKER_ENABLED: old.enabled })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  });
  delete process.env.TOPIC_WATCH_WORKER_ENABLED;
  process.env.TOPIC_WATCH_SEARCH_PROVIDER = 'gemini';
  process.env.TOPIC_WATCH_ANALYSIS_PROVIDER = 'gemini';
  const { topicWatchAvailability } = await import('../src/lib/topicWatchScheduler.ts');
  assert.equal(await topicWatchAvailability(), 'worker_disabled');
});

test('只选供应商但没有凭据时不显示就绪，也不领取每日任务', async t => {
  const vars = ['TOPIC_WATCH_WORKER_ENABLED', 'TOPIC_WATCH_SEARCH_PROVIDER', 'TOPIC_WATCH_ANALYSIS_PROVIDER', 'GEMINI_API_KEY', 'GOOGLE_API_KEY', 'GOOGLE_GENAI_USE_VERTEXAI'] as const;
  const before = vars.map(key => [key, process.env[key]] as const);
  t.after(() => { for (const [key, value] of before) { if (value === undefined) delete process.env[key]; else process.env[key] = value; } });
  for (const key of vars) delete process.env[key];
  process.env.TOPIC_WATCH_WORKER_ENABLED = '1';
  process.env.TOPIC_WATCH_SEARCH_PROVIDER = 'gemini';
  process.env.TOPIC_WATCH_ANALYSIS_PROVIDER = 'gemini';
  const { startTopicWatchScheduler, topicWatchAvailability } = await import('../src/lib/topicWatchScheduler.ts');
  let claims = 0;
  const timer = t.mock.method(globalThis, 'setInterval', () => ({ unref() {} }) as ReturnType<typeof setInterval>);
  startTopicWatchScheduler({
    now: () => referenceTick,
    isPeopleCrawlActive: async () => false,
    repo: { claimTopicWork: async () => { claims++; return null; }, canWriteTopicWork: async () => false,
      recordTopicSource: async () => ({ accepted: false, inserted: 0 }), finishTopicWork: async () => false },
    discover: async () => { throw new Error('must not call upstream'); },
    verify: async () => { throw new Error('must not read sources'); },
    classify: async () => { throw new Error('must not call upstream'); },
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(claims, 0);
  assert.equal(await topicWatchAvailability(), 'search_unconfigured');
  assert.equal(timer.mock.callCount(), 1);
  process.env.GEMINI_API_KEY = 'deliberately-unused-fixture-key';
  assert.equal(await topicWatchAvailability(), 'ready');
});

const result = (kind: TopicSourceResult['kind'], status: TopicSourceResult['status'], evidence: TopicEvidence[] = []): TopicSourceResult => ({
  kind, status, searched: status !== 'search_failed', needsRetry: status !== 'searched',
  discovered: evidence.length + (status === 'read_limited' ? 1 : 0), blocked: status === 'read_limited' ? 1 : 0,
  reasons: status === 'read_limited' ? { timeout: 1 } : status === 'search_failed' ? { search_failed: 1 } : {}, evidence,
});

test('logs use actual Beijing start dates, project anonymous counters, page results and drop deleted details', { skip: !dbUrl }, async t => {
  const db = pool!, repository = repo!;
  const prior = process.env.TOPIC_WATCH_OPTIONAL_SOURCES;
  process.env.TOPIC_WATCH_OPTIONAL_SOURCES = 'x';
  t.after(() => { if (prior === undefined) delete process.env.TOPIC_WATCH_OPTIONAL_SOURCES; else process.env.TOPIC_WATCH_OPTIONAL_SOURCES = prior; });
  const topic = await repository.addTopic(member, { query: privateTitle, aliases: ['secret-keyword'], excludes: [] });
  const evidence: TopicEvidence = {
    evidenceKey: 'fixture-evidence-key', canonicalUrl: 'https://example.com/private-evidence', sourceTitle: 'Fixture source title',
    speaker: 'Fixture speaker', quote: 'Secret fixture quote, not an operations field.', summary: 'Fixture excerpt',
    publishedDay: firstDay, verifiedAt: referenceTick.toISOString(), kind: 'official',
  };
  async function finish(work: TopicWork, started: string, finished: string, results: TopicSourceResult[]) {
    for (const record of results) assert.equal((await repository.recordTopicSource(work, record)).accepted, true);
    assert.equal(await repository.finishTopicWork(work, new Date(finished)), true);
    await db.query('UPDATE topic_watch_attempts SET started_at=$2 WHERE id=$1', [work.attemptId, started]);
  }
  const first = (await repository.claimTopicWork(referenceTick))!;
  await finish(first, `${firstDay}T23:59:59+08:00`, `${secondDay}T00:00:01+08:00`, [result('official', 'searched', [evidence]), result('media', 'searched'), result('x', 'read_limited')]);
  const retry = (await repository.claimTopicWork(referenceTick))!;
  assert.equal(retry.day, firstDay);
  assert.equal(retry.runId, first.runId);
  assert.deepEqual(retry.remaining.map(item => item.kind), ['x']);
  await finish(retry, `${secondDay}T00:00:02+08:00`, `${secondDay}T00:00:03+08:00`, [result('x', 'searched')]);
  // If a malformed legacy record ever contains private context, the ops
  // projection must still return only known categories, reasons and numbers.
  await db.query(`UPDATE topic_watch_attempts SET coverage=jsonb_set(jsonb_set(coverage,
    '{2,rawError}', to_jsonb($2::text)), ARRAY['2','reasons',$2::text], '1'::jsonb) WHERE id=$1`, [first.attemptId, rawUpstreamError]);

  const other = await repository.addTopic(member, { query: '全失败夹具', aliases: [], excludes: [] });
  const failing = (await repository.claimTopicWork(referenceTick))!;
  await finish(failing, `${secondDay}T00:00:00+08:00`, `${secondDay}T00:00:01+08:00`, ['official', 'media', 'x'].map(kind => result(kind as TopicSourceResult['kind'], 'search_failed')));
  await repository.updateTopic(member, other.id, { enabled: false });
  await repository.addTopic(member, { query: '中断夹具', aliases: [], excludes: [] });
  const abandoned = (await repository.claimTopicWork(referenceTick))!;
  await db.query('UPDATE topic_watch_attempts SET started_at=$2 WHERE id=$1', [abandoned.attemptId, `${secondDay}T00:01:00+08:00`]);
  await db.query('UPDATE topic_watch_runs SET lease_until=$2 WHERE id=$1', [abandoned.runId, `${secondDay}T00:06:00+08:00`]);
  // The preceding fixtures placed actual starts on historical dates.
  await db.query(`INSERT INTO topic_watch_daily_usage(day, attempts) VALUES ($1,1),($2,3)
    ON CONFLICT(day) DO UPDATE SET attempts=EXCLUDED.attempts`, [firstDay, secondDay]);

  const beforeMidnight = await logs(`date=${firstDay}&page=1`);
  assert.equal(beforeMidnight.status, 200);
  const serialized = await beforeMidnight.text();
  for (const secret of [member, privateTitle, topic.id, first.runId, first.attemptId, 'secret-keyword', evidence.quote, evidence.speaker, evidence.canonicalUrl, rawUpstreamError]) {
    assert.ok(!serialized.includes(secret), `leaked a field outside the admin contract: ${secret}`);
  }
  assert.deepEqual(JSON.parse(serialized), { day: firstDay, page: 1, total: 1, attempts: 1,
    overview: { count: 1, anomalies: 1, discovered: 2, output: 1, firstAnomalyPage: 1 }, items: [{
    startedAt: '2026-06-26T15:59:59.000Z', finishedAt: '2026-06-26T16:00:01.000Z', status: 'partial',
    discovered: 2, inserted: 1, duplicates: 0, blocked: 1,
    coverage: [{ kind: 'official', status: 'searched', reasons: {} }, { kind: 'media', status: 'searched', reasons: {} }, { kind: 'x', status: 'read_limited', reasons: { timeout: 1 } }],
  }] });
  const afterMidnight = await (await logs(`date=${secondDay}&page=1`)).json();
  assert.equal(afterMidnight.total, 3);
  assert.deepEqual(afterMidnight.items.map((item: { status: string }) => item.status), ['cancelled', 'completed', 'failed']);
  assert.equal(afterMidnight.items[0].finishedAt, '2026-06-26T16:06:00.000Z');
  assert.equal(afterMidnight.items[1].inserted, 0);
  assert.deepEqual(afterMidnight.items[1].coverage, [{ kind: 'x', status: 'searched', reasons: {} }]);
  assert.equal(afterMidnight.items[2].coverage.every((source: { status: string }) => source.status === 'search_failed'), true);

  await db.query(`INSERT INTO topic_watch_attempts(id,run_id,started_at,status)
    SELECT gen_random_uuid(),$1,$2::timestamptz + number * interval '1 minute',CASE WHEN number=1 THEN 'failed' ELSE 'completed' END
    FROM generate_series(1,26) number`, [failing.runId, `${bulkDay}T10:00:00+08:00`]);
  const bulk = await (await logs(`date=${bulkDay}&page=1`)).json();
  const last = await (await logs(`date=${bulkDay}&page=2`)).json();
  assert.equal(bulk.total, 26);
  assert.equal(bulk.items.length, 25);
  assert.ok(bulk.items.every((item: { status: string }) => item.status === 'completed'));
  assert.equal(last.total, 26);
  assert.equal(last.items.length, 1);
  assert.equal(last.items[0].status, 'failed');
  assert.deepEqual(bulk.overview, { count: 26, anomalies: 1, discovered: 0, output: 0, firstAnomalyPage: 2 });
  assert.deepEqual(last.overview, bulk.overview);

  assert.equal(await repository.deleteTopic(member, topic.id), true);
  assert.deepEqual(await (await logs(`date=${firstDay}&page=1`)).json(), { day: firstDay, page: 1, total: 0, attempts: 1, items: [],
    overview: { count: 0, anomalies: 0, discovered: 0, output: 0, firstAnomalyPage: null },
  });
  const remaining = await (await logs(`date=${secondDay}&page=1`)).json();
  assert.equal(remaining.total, 2);
  assert.equal(remaining.attempts, 3);
});

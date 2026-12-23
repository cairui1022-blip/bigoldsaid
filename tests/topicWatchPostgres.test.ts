import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { Pool } from 'pg';
import { isAutoCrawlWorkerActive } from '../src/db/index.ts';
import { TopicWatchRepository } from '../src/db/topicWatchRepository.ts';
import { shiftTopicDay } from '../src/lib/topicWatchPolicy.ts';
import { publicationDate } from '../src/lib/publicationWindow.ts';
import type { TopicEvidence, TopicSourceResult } from '../src/types/topicWatch.ts';

const dbUrl = process.env.TOPIC_WATCH_TEST_DATABASE_URL;
const privateTopic = (query: string) => ({ query, aliases: [], excludes: [] });

// Never fall back to the application's environment or database URL.
async function withIsolatedSchema(run: (pool: Pool, repo: TopicWatchRepository) => Promise<void>) {
  const schema = `topic_watch_test_${randomUUID().replaceAll('-', '')}`;
  const root = new Pool({ connectionString: dbUrl });
  let pool: Pool | undefined;
  try {
    await root.query(`CREATE SCHEMA "${schema}"`);
    pool = new Pool({ connectionString: dbUrl, options: `-c search_path=${schema}` });
    await run(pool, new TopicWatchRepository(pool));
  } finally {
    await pool?.end();
    await root.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await root.end();
  }
}

test('topic work yields only to a running people crawl, not an idle scheduler lock', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async pool => {
    await pool.query('CREATE TABLE auto_crawl_runs (status text NOT NULL)');
    const worker = await pool.connect();
    try {
      await worker.query("INSERT INTO auto_crawl_runs(status) VALUES ('completed')");
      const locked = await worker.query<{ acquired: boolean }>('SELECT pg_try_advisory_lock(682147,2) AS acquired');
      assert.equal(locked.rows[0].acquired, true);
      assert.equal(await isAutoCrawlWorkerActive(pool), false, 'the schedule check lock alone is not a running crawl');

      await worker.query("UPDATE auto_crawl_runs SET status='running'");
      assert.equal(await isAutoCrawlWorkerActive(pool), true);
      await worker.query('SELECT pg_advisory_unlock(682147,2)');
      assert.equal(await isAutoCrawlWorkerActive(pool), false, 'a stale row from a dead worker does not pause topic work');
    } finally {
      await worker.query('SELECT pg_advisory_unlock(682147,2)').catch(() => undefined);
      worker.release();
    }
  });
});

test('incremental migration preserves existing data and enforces the account cap across connections', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    await pool.query('CREATE TABLE old_seed (value text); INSERT INTO old_seed VALUES (\'baseline\')');
    const otherProcess = new TopicWatchRepository(pool);
    await Promise.all([repo.ensureReady(), otherProcess.ensureReady()]);
    assert.equal((await pool.query('SELECT value FROM old_seed')).rows[0].value, 'baseline');
    for (const name of ['能源追踪', '金融科技', '比特币监管', '宏观利率']) await repo.addTopic('owner-a', privateTopic(name));
    const [{ id }] = await repo.listTopics('owner-a');
    await repo.updateTopic('owner-a', id, { enabled: false });
    const paused = await pool.query('SELECT version FROM topic_subscriptions WHERE id = $1', [id]);
    assert.equal(paused.rows[0].version, 2);
    const created = await Promise.allSettled([
      repo.addTopic('owner-a', privateTopic('黄金价格')),
      otherProcess.addTopic('owner-a', privateTopic('美国国债')),
    ]);
    assert.equal(created.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(created.find(result => result.status === 'rejected')?.reason.code, 'topic_limit');
    assert.equal((await repo.listTopics('owner-a')).length, 5);
    assert.equal((await repo.listTopics('owner-b')).length, 0);
    await assert.rejects(repo.addTopic('owner-a', { query: '　比特币监管　', aliases: [], excludes: [] }), { code: 'duplicate_rule' });
    assert.equal(await repo.deleteTopic('owner-b', id), false);
  });
});

const atNine = (day: string) => new Date(`${day}T09:00:00+08:00`);
const source = (kind: 'official' | 'media', searched: boolean, evidence: TopicEvidence[] = []): TopicSourceResult => ({
  kind, searched, status: searched ? 'searched' : 'search_failed', needsRetry: !searched,
  discovered: evidence.length, blocked: 0, reasons: searched ? {} : { search_failed: 1 }, evidence,
});
const original = (key: string, publishedDay: string): TopicEvidence => ({
  evidenceKey: key, canonicalUrl: 'https://example.com/original', sourceTitle: 'Fixture source', speaker: 'Fixture Author',
  quote: 'Bitcoin adoption depends on institutional custody.', summary: '采用取决于机构托管。',
  kind: 'official', publishedDay, verifiedAt: new Date().toISOString(),
});

test('当每日十次额度用完时，下一轮优先服务漏掉的话题', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const today = publicationDate(new Date());
    const yesterday = shiftTopicDay(today, -1);
    const topics = [];
    for (let i = 0; i < 11; i++) {
      const topic = await repo.addTopic(`owner-${i % 3}`, privateTopic(`容量回归话题 ${i}`));
      topics.push(topic);
      await pool.query(`UPDATE topic_subscriptions SET created_at=to_timestamp($2), updated_at=to_timestamp($2) WHERE id=$1`, [topic.id, 1000 + i]);
    }
    const firstTen: string[] = [];
    for (let i = 0; i < 10; i++) {
      const work = (await repo.claimTopicWork(atNine(yesterday)))!;
      assert.ok(work);
      firstTen.push(work.id);
      await repo.recordTopicSource(work, source('official', true));
      await repo.recordTopicSource(work, source('media', true));
      assert.equal(await repo.finishTopicWork(work, new Date()), true);
    }
    assert.equal(await repo.claimTopicWork(atNine(yesterday)), null);
    assert.deepEqual(firstTen, topics.slice(0, 10).map(topic => topic.id));
    // Physical attempt budgets come from PostgreSQL wall time. Move only the
    // fixture's previous day bucket rather than injecting a production clock.
    await pool.query('UPDATE topic_watch_daily_usage SET day=$1 WHERE day=$2', [yesterday, today]);
    const next = await repo.claimTopicWork(atNine(today));
    assert.equal(next?.id, topics[10].id);
    assert.equal(next?.trigger, 'first');
  });
});

test('a shared slot, replay, checkpoint-only retry and logical-day versus actual admission', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const day = publicationDate(new Date());
    const yesterday = shiftTopicDay(day, -1);
    const topic = await repo.addTopic('A', privateTopic('比特币发展'));
    const other = new TopicWatchRepository(pool);
    const contenders = await Promise.all([repo.claimTopicWork(atNine(yesterday)), other.claimTopicWork(atNine(yesterday))]);
    assert.equal(contenders.filter(Boolean).length, 1);
    const first = contenders.find(work => work)!;
    assert.equal(first.id, topic.id);
    const result = source('official', true, [original('one', yesterday)]);
    assert.deepEqual(await repo.recordTopicSource(first, result), { accepted: true, inserted: 1 });
    assert.equal(await repo.canWriteTopicWork(first), true);
    const liveFeed = await repo.listTopicEntries('A', { topicId: topic.id, scope: 'today', page: 1, keyword: '托管' });
    assert.deepEqual(liveFeed?.items.map(item => item.evidenceKey), ['one'], 'a committed entry is searchable before the rest of the run finishes');
    assert.deepEqual(await repo.recordTopicSource(first, result), { accepted: true, inserted: 0 });
    assert.equal((await pool.query('SELECT first_added_day, is_backfill FROM topic_watch_entries')).rows[0].first_added_day, day);
    assert.equal((await pool.query('SELECT is_backfill FROM topic_watch_entries')).rows[0].is_backfill, true);
    await repo.recordTopicSource(first, source('media', false));
    assert.equal(await repo.finishTopicWork(first, new Date()), true);
    await pool.query('UPDATE topic_watch_runs SET finished_at = clock_timestamp() - interval \'6 minutes\'');
    const retry = (await other.claimTopicWork(atNine(yesterday)))!;
    assert.ok(retry);
    assert.deepEqual(retry.remaining.map(entry => entry.kind), ['media']);
    assert.equal(await repo.canWriteTopicWork(first), false);
    assert.equal((await repo.recordTopicSource(first, result)).accepted, false);
    await other.recordTopicSource(retry, source('media', true));
    await other.finishTopicWork(retry, new Date());
    assert.equal(await repo.claimTopicWork(new Date(`${day}T08:59:59+08:00`)), null);
    const daily = (await repo.claimTopicWork(atNine(day)))!;
    assert.equal(daily.trigger, 'daily');
    const newer = original('two', day);
    assert.deepEqual(await repo.recordTopicSource(daily, source('official', true, [original('one', yesterday), newer])), { accepted: true, inserted: 1 });
    await repo.recordTopicSource(daily, source('media', true));
    await repo.finishTopicWork(daily, new Date());
    assert.equal((await pool.query('SELECT * FROM topic_watch_entries')).rowCount, 2);
    assert.equal((await pool.query('SELECT * FROM topic_watch_attempts')).rowCount, 3);
  });
});

test('a completed crawl keeps its pending summary eligible for one automatic retry', { skip: !dbUrl }, async t => {
  const priorOptional = process.env.TOPIC_WATCH_OPTIONAL_SOURCES;
  delete process.env.TOPIC_WATCH_OPTIONAL_SOURCES;
  t.after(() => {
    if (priorOptional === undefined) delete process.env.TOPIC_WATCH_OPTIONAL_SOURCES;
    else process.env.TOPIC_WATCH_OPTIONAL_SOURCES = priorOptional;
  });
  await withIsolatedSchema(async (pool, repo) => {
    const now = new Date();
    const day = publicationDate(now);
    const topic = await repo.addTopic('A', privateTopic('比特币发展'));
    const first = (await repo.claimTopicWork(now))!;
    await repo.recordTopicSource(first, source('official', true, [original('summary-evidence', day)]));
    await repo.recordTopicSource(first, source('media', true));
    assert.equal(await repo.saveTopicAnalysis(first, { day, state: 'failed', lastGood: null }), true);
    assert.equal(await repo.finishTopicWork(first, now), true);

    assert.equal((await repo.getTopicDay('A', topic.id, day))?.analysis.retryPending, true);
    const summaryRetry = (await repo.claimTopicWork(now))!;
    assert.equal(summaryRetry.id, topic.id);
    assert.equal(summaryRetry.runId, first.runId);
    assert.deepEqual(summaryRetry.remaining, []);
    const input = await repo.readPendingTopicAnalysis(summaryRetry);
    assert.equal(input?.current.length, 1);
    assert.equal(await repo.saveTopicAnalysis(summaryRetry, { day, state: 'failed', lastGood: null }), true);
    assert.equal(await repo.finishTopicWork(summaryRetry, now), true);

    assert.equal(await repo.claimTopicWork(now), null, 'the summary attempt cap prevents an endless retry');
    assert.equal((await repo.getTopicDay('A', topic.id, day))?.analysis.retryPending, false);
    assert.equal((await pool.query('SELECT attempts FROM topic_watch_runs WHERE id=$1', [first.runId])).rows[0].attempts, 2);
    assert.equal((await pool.query('SELECT attempts FROM topic_watch_analyses WHERE topic_id=$1 AND day=$2', [topic.id, day])).rows[0].attempts, 2);
  });
});

test('a summary after an exhausted crawl retry keeps its own retry opportunity', { skip: !dbUrl }, async t => {
  const priorOptional = process.env.TOPIC_WATCH_OPTIONAL_SOURCES;
  delete process.env.TOPIC_WATCH_OPTIONAL_SOURCES;
  t.after(() => {
    if (priorOptional === undefined) delete process.env.TOPIC_WATCH_OPTIONAL_SOURCES;
    else process.env.TOPIC_WATCH_OPTIONAL_SOURCES = priorOptional;
  });
  await withIsolatedSchema(async (pool, repo) => {
    const now = new Date();
    const day = publicationDate(now);
    const topic = await repo.addTopic('A', privateTopic('比特币发展'));
    const first = (await repo.claimTopicWork(now))!;
    await repo.recordTopicSource(first, source('official', false));
    await repo.recordTopicSource(first, source('media', false));
    await repo.finishTopicWork(first, now);
    await pool.query(`UPDATE topic_watch_runs SET finished_at=clock_timestamp()-interval '6 minutes' WHERE id=$1`, [first.runId]);

    const crawlRetry = (await repo.claimTopicWork(now))!;
    assert.equal(crawlRetry.runId, first.runId);
    await repo.recordTopicSource(crawlRetry, source('official', true, [original('after-crawl-retry', day)]));
    await repo.recordTopicSource(crawlRetry, source('media', true));
    assert.equal(await repo.saveTopicAnalysis(crawlRetry, { day, state: 'failed', lastGood: null }), true);
    await repo.finishTopicWork(crawlRetry, now);
    assert.equal((await pool.query('SELECT attempts FROM topic_watch_runs WHERE id=$1', [first.runId])).rows[0].attempts, 2);

    const summaryRetry = (await repo.claimTopicWork(now))!;
    assert.equal(summaryRetry.runId, first.runId);
    assert.deepEqual(summaryRetry.remaining, []);
    const sample = (await repo.readPendingTopicAnalysis(summaryRetry))!;
    const lastGood = { generatedAt: new Date().toISOString(), truncated: false,
      highlights: [{ aspect: '主要判断', kind: 'judgment' as const, text: sample.current[0].quote,
        evidenceIds: [sample.current[0].entryId] }] };
    assert.equal(await repo.saveTopicAnalysis(summaryRetry, { day, state: 'ready', lastGood }), true);
    await repo.finishTopicWork(summaryRetry, now);
    assert.equal(await repo.claimTopicWork(now), null);
  });
});

test('a restart rechecks the last searched day for later publications without re-adding known ones', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (_pool, repo) => {
    const today = publicationDate(new Date());
    const before = shiftTopicDay(today, -4);
    await repo.addTopic('A', privateTopic('比特币发展'));
    const first = (await repo.claimTopicWork(atNine(before)))!;
    const known = { ...original('already-seen', before), sourcePublishedAt: `${before}T08:00:00+08:00` };
    const late = { ...original('later-same-day', before), sourcePublishedAt: `${before}T18:00:00+08:00` };
    await repo.recordTopicSource(first, source('official', true, [known]));
    await repo.recordTopicSource(first, source('media', true));
    await repo.finishTopicWork(first, atNine(before));

    const resumed = (await repo.claimTopicWork(atNine(today)))!;
    for (const window of resumed.remaining) assert.equal(window.from, before, window.kind);
    const official = resumed.remaining.find(window => window.kind === 'official')!;
    const visible = [known, late].filter(item => item.publishedDay >= official.from && item.publishedDay <= official.to);
    assert.deepEqual(await repo.recordTopicSource(resumed, source('official', true, visible)), { accepted: true, inserted: 1 });
    await repo.recordTopicSource(resumed, source('media', true));
    await repo.finishTopicWork(resumed, atNine(today));
    const history = await repo.listTopicEntries('A', { scope: 'history', page: 1 });
    assert.deepEqual(history?.items.map(item => item.evidenceKey).sort(), ['already-seen', 'later-same-day']);
  });
});

test('pause, edit and delete revoke writes while a late worker cannot clear a new lease', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const now = new Date();
    const a = await repo.addTopic('A', privateTopic('比特币发展'));
    for (const change of ['pause', 'edit', 'delete']) {
      if (change === 'edit') await repo.updateTopic('A', a.id, { enabled: true });
      const running = (await repo.claimTopicWork(now))!;
      assert.ok(running);
      if (change === 'pause') await repo.updateTopic('A', a.id, { enabled: false });
      if (change === 'edit') await repo.updateTopic('A', a.id, { query: '比特币监管' });
      if (change === 'delete') await repo.deleteTopic('A', a.id);
      assert.equal((await repo.recordTopicSource(running, source('official', true, [original(change, running.day)]))).accepted, false);
      assert.equal(await repo.finishTopicWork(running, now), false);
    }
    assert.equal((await pool.query('SELECT * FROM topic_watch_attempts')).rowCount, 0);
    assert.equal((await pool.query('SELECT * FROM topic_watch_entries')).rowCount, 0);
    assert.equal((await pool.query('SELECT sum(attempts)::int AS count FROM topic_watch_daily_usage')).rows[0].count, 3);
  });
});

test('expired attempts stop running and a never-completed category keeps the missed window visible', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const now = new Date();
    const day = publicationDate(now);
    const oldDay = shiftTopicDay(day, -8);
    await repo.addTopic('A', privateTopic('比特币发展'));
    const old = (await repo.claimTopicWork(atNine(oldDay)))!;
    await repo.recordTopicSource(old, source('media', false));
    await pool.query('UPDATE topic_watch_runs SET lease_until=clock_timestamp()-interval \'1 second\'');
    await pool.query('UPDATE topic_watch_worker_slot SET lease_until=clock_timestamp()-interval \'1 second\'');
    const next = (await repo.claimTopicWork(atNine(day)))!;
    assert.equal((await pool.query('SELECT status FROM topic_watch_attempts WHERE id=$1', [old.attemptId])).rows[0].status, 'cancelled');
    assert.deepEqual(next.remaining.find(item => item.kind === 'media'), {
      kind: 'media', from: shiftTopicDay(day, -6), to: day, gap: { from: shiftTopicDay(oldDay, -6), to: shiftTopicDay(day, -7) },
    });
    assert.equal(await repo.finishTopicWork(old, now), false);
    assert.equal(await repo.canWriteTopicWork(next), true);
  });
});

test('feed groups evidence only within the same user and marks only the requested association', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (_pool, repo) => {
    const day = publicationDate(new Date());
    const one = await repo.addTopic('A', privateTopic('比特币发展'));
    const two = await repo.addTopic('A', privateTopic('比特币监管'));
    await repo.addTopic('B', privateTopic('比特币发展'));
    for (let i = 0; i < 3; i++) {
      const work = (await repo.claimTopicWork(atNine(day)))!;
      assert.ok(work);
      await repo.recordTopicSource(work, source('official', true, [original('shared', day)]));
      await repo.recordTopicSource(work, source('media', true));
      await repo.finishTopicWork(work, new Date());
    }
    const all = (await repo.listTopicEntries('A', { scope: 'today', page: 1 }))!;
    assert.equal(all.total, 1);
    assert.equal(all.items.length, 1);
    assert.equal(all.items[0].topics.length, 2);
    const { topicId, entryId } = all.items[0].topics.find(item => item.topicId === one.id)!;
    assert.equal(await repo.getTopicEntry('B', topicId, entryId), null);
    assert.equal(await repo.getTopicEntry('A', two.id, entryId), null);
    assert.equal(await repo.markTopicRead('B', [{ topicId, entryId }]), 0);
    assert.equal((await repo.getTopicEntry('A', topicId, entryId))?.isRead, false);
    assert.equal(await repo.markTopicRead('A', [{ topicId, entryId }]), 1);
    const unread = (await repo.listTopicEntries('A', { scope: 'unread', page: 1 }))!;
    assert.deepEqual(unread.items[0].topics.map(item => item.topicId), [two.id]);
    assert.equal(await repo.listTopicEntries('B', { scope: 'today', topicId, page: 1 }), null);
    assert.equal(await repo.getTopicDay('B', topicId, day), null);
  });
});

test('feed search covers all four evidence fields before pagination without leaking other accounts or splitting duplicate cards', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const day = publicationDate(new Date());
    const mine = await repo.addTopic('A', privateTopic('比特币发展'));
    const second = await repo.addTopic('A', privateTopic('比特币监管'));
    const other = await repo.addTopic('B', privateTopic('比特币发展'));
    async function seed(topicId: string, key: string, sequence: number, patch: Partial<TopicEvidence> = {}, firstAddedDay = day) {
      await pool.query(`INSERT INTO topic_watch_entries
        (id, topic_id, evidence_key, rule_key, evidence, first_added_at, first_added_day, is_backfill)
        VALUES ($1,$2,$3,'rule',$4::jsonb,to_timestamp($5),$6,false)`, [
        randomUUID(), topicId, key, JSON.stringify({ ...original(key, day), ...patch }), 1_800_000_000 + sequence, firstAddedDay,
      ]);
    }
    for (let i = 0; i < 26; i++) await seed(mine.id, `non-match-${i}`, 100 + i);
    await seed(mine.id, 'speaker', 4, { speaker: 'Desk ETF_%' });
    await seed(mine.id, 'summary', 3, { summary: 'ETF_% 已入池' });
    await seed(mine.id, 'quote', 2, { quote: 'We expect ETF_% to grow.' });
    await seed(mine.id, 'title', 1, { sourceTitle: '机构 ETF_% Report' });
    await seed(second.id, 'title', 0, { sourceTitle: 'Syndicated report' });
    await seed(mine.id, 'not-literal', 10, { speaker: 'Desk ETFAB' });
    await seed(other.id, 'private', 20, { speaker: 'ETF_%' });
    await seed(mine.id, 'prior', -1, { quote: 'Historical ETF_%' }, shiftTopicDay(day, -1));
    const query = { scope: 'today' as const, day, page: 1, keyword: 'etf_%' };
    const result = (await repo.listTopicEntries('A', query))!;
    assert.equal(result.total, 4);
    assert.deepEqual(result.items.map(item => item.evidenceKey), ['speaker', 'summary', 'quote', 'title']);
    assert.equal(result.items.at(-1)?.sourceTitle, '机构 ETF_% Report');
    assert.deepEqual(result.items.at(-1)?.topics.map(item => item.topicId), [mine.id, second.id]);
    assert.equal((await repo.listTopicEntries('A', { ...query, keyword: '机构 etf' }))?.total, 1);
    assert.equal((await repo.listTopicEntries('A', { ...query, topicId: second.id }))?.total, 0);
    assert.equal(await repo.listTopicEntries('A', { ...query, topicId: other.id }), null);
    assert.equal((await repo.listTopicEntries('A', { ...query, scope: 'history', day: undefined }))?.total, 5);
  });
});

test('perspective source reads are owner-scoped, range-scoped, and cache plans stay private', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const today = publicationDate(new Date());
    const oldDay = shiftTopicDay(today, -40);
    const first = await repo.addTopic('A', privateTopic('比特币观点'));
    const second = await repo.addTopic('B', privateTopic('比特币观点'));
    for (const [owner, topic] of [['A', first], ['B', second]] as const) {
      await pool.query(`INSERT INTO topic_watch_entries
        (id, topic_id, evidence_key, rule_key, evidence, first_added_at, first_added_day, is_backfill)
        VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,false)`, [
        randomUUID(), topic.id, `entry-${owner}`, 'rule', JSON.stringify({ ...original(`entry-${owner}`, today),
          canonicalUrl: `https://example.com/${owner}`, speaker: `Speaker ${owner}` }),
        new Date(), today,
      ]);
    }
    await pool.query(`INSERT INTO topic_watch_entries
      (id, topic_id, evidence_key, rule_key, evidence, first_added_at, first_added_day, is_backfill)
      VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,true)`, [
      randomUUID(), first.id, 'old', 'rule', JSON.stringify({ ...original('old', oldDay), canonicalUrl: 'https://example.com/old' }),
      new Date(), oldDay,
    ]);
    const recent = await repo.readTopicPerspectiveSource('A', first.id, shiftTopicDay(today, -6));
    assert.equal(recent?.entries.length, 1);
    assert.equal(recent?.totalEntries, 1);
    assert.equal(recent?.entries[0].speaker, 'Speaker A');
    assert.equal(await repo.readTopicPerspectiveSource('B', first.id, null), null);
    assert.equal((await repo.readTopicPerspectiveSource('A', first.id, null))?.totalEntries, 2);
    const plan = { generatedAt: new Date().toISOString(), groups: [] };
    assert.equal(await repo.saveTopicPerspectivePlan('A', first.id, '7d', 'hash-a', plan), true);
    assert.deepEqual(await repo.getTopicPerspectivePlan('A', first.id, '7d', 'hash-a'), plan);
    assert.equal(await repo.getTopicPerspectivePlan('A', first.id, '7d', 'stale'), null);
    assert.equal(await repo.getTopicPerspectivePlan('B', first.id, '7d', 'hash-a'), null);
    assert.equal(await repo.saveTopicPerspectivePlan('B', first.id, '7d', 'hash-a', plan), false);
  });
});

test('failed analysis preserves a prior snapshot, evidence access and a distinct search status', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const day = publicationDate(new Date());
    const previous = shiftTopicDay(day, -1);
    const topic = await repo.addTopic('A', privateTopic('比特币发展'));
    assert.equal((await repo.getTopicDay('A', topic.id, day))?.analysis.state, 'waiting');
    const work = (await repo.claimTopicWork(atNine(previous)))!;
    const sourceTime = `${previous}T07:30:00+08:00`;
    await repo.recordTopicSource(work, source('official', true, [{ ...original('one', previous), sourcePublishedAt: sourceTime }]));
    await repo.recordTopicSource(work, source('media', false));
    const sample = (await repo.readPendingTopicAnalysis(work))!;
    assert.equal(sample.day, day);
    assert.equal(sample.current[0].sourcePublishedAt, sourceTime);
    const lastGood = { generatedAt: new Date().toISOString(), truncated: false,
      highlights: [{ aspect: '长期发展', kind: 'judgment' as const, text: sample.current[0].quote, evidenceIds: [sample.current[0].entryId] }] };
    assert.equal(await repo.saveTopicAnalysis(work, { day, state: 'ready', lastGood: { ...lastGood,
      highlights: [{ ...lastGood.highlights[0], evidenceIds: ['00000000-0000-4000-8000-000000000099'] }] } }), false);
    assert.equal(await repo.saveTopicAnalysis(work, { day, state: 'ready', lastGood }), true);
    await repo.finishTopicWork(work, new Date());
    const next = (await repo.claimTopicWork(atNine(day)))!;
    await repo.recordTopicSource(next, source('media', true, [original('two', day)]));
    assert.equal(await repo.saveTopicAnalysis(work, { day, state: 'failed', lastGood: null }), false);
    assert.equal(await repo.saveTopicAnalysis(next, { day, state: 'failed', lastGood: null }), true);
    const result = (await repo.getTopicDay('A', topic.id, day))!;
    assert.equal(result.analysis.state, 'failed');
    assert.deepEqual(result.analysis.lastGood, lastGood);
    assert.equal((await repo.listTopicEntries('A', { scope: 'history', page: 1 }))?.total, 2);
    assert.equal((await repo.getTopicEntry('A', topic.id, sample.current[0].entryId))?.quote, sample.current[0].quote);
    await pool.query(`UPDATE topic_watch_runs SET lease_until=clock_timestamp()-interval '1 second' WHERE id=$1`, [next.runId]);
    assert.equal(await repo.saveTopicAnalysis(next, { day, state: 'failed', lastGood: null }), false);
  });
});

test('queued verification updates the discovering run and clears the verifying state', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const now = new Date();
    const day = publicationDate(now);
    const topic = await repo.addTopic('A', privateTopic('比特币发展'));
    const first = (await repo.claimTopicWork(now))!;
    const candidates = ['verified', 'duplicate', 'rejected'].map(name => ({
      url: `https://example.com/${name}`, speaker: 'Fixture Author',
      quote: `Bitcoin adoption depends on reliable custody (${name}).`,
    }));
    await repo.recordTopicSource(first, {
      ...source('official', true), discovered: candidates.length, candidates,
    });
    await repo.recordTopicSource(first, source('media', true));
    assert.deepEqual(
      (await pool.query<{ run_id: string }>('SELECT run_id FROM topic_watch_candidates')).rows.map(row => row.run_id),
      candidates.map(() => first.runId),
    );
    assert.equal(await repo.finishTopicWork(first, now), true);

    let progress = (await repo.getTopicDay('A', topic.id, day))!;
    assert.equal(progress.sync.state, 'verifying');
    assert.equal(progress.sync.pendingCandidates, 3);
    assert.equal(progress.sync.latest?.inserted, 0);

    const work = (await repo.claimTopicCandidateWork(now))!;
    const byUrl = new Map(work.candidates.map(candidate => [candidate.url, candidate]));
    const verified = byUrl.get('https://example.com/verified')!;
    assert.deepEqual(await repo.completeTopicCandidate(work, verified.id, {
      state: 'verified', domainOutcome: 'accessible',
      evidence: { ...original('candidate-verified', day), canonicalUrl: verified.url },
    }), { accepted: true, inserted: 1 });
    progress = (await repo.getTopicDay('A', topic.id, day))!;
    assert.equal(progress.sync.latest?.inserted, 1);
    assert.equal(progress.sync.pendingCandidates, 2);

    const duplicate = byUrl.get('https://example.com/duplicate')!;
    assert.deepEqual(await repo.completeTopicCandidate(work, duplicate.id, {
      state: 'verified', domainOutcome: 'accessible',
      evidence: { ...original('candidate-verified', day), canonicalUrl: duplicate.url },
    }), { accepted: true, inserted: 0 });
    progress = (await repo.getTopicDay('A', topic.id, day))!;
    assert.equal(progress.sync.latest?.duplicates, 1);
    assert.equal(progress.sync.pendingCandidates, 1);

    const rejected = byUrl.get('https://example.com/rejected')!;
    assert.deepEqual(await repo.completeTopicCandidate(work, rejected.id, {
      state: 'rejected', reason: 'not_relevant', domainOutcome: 'accessible',
    }), { accepted: true, inserted: 0 });
    await repo.releaseTopicCandidateWork(work);
    progress = (await repo.getTopicDay('A', topic.id, day))!;
    assert.equal(progress.sync.state, 'completed');
    assert.equal(progress.sync.pendingCandidates, 0);
    assert.equal(progress.sync.latest?.blocked, 1);
  });
});

test('a historical day reports its own result instead of the current queue or pause', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (_pool, repo) => {
    const day = publicationDate(new Date()), yesterday = shiftTopicDay(day, -1);
    const topic = await repo.addTopic('A', privateTopic('跨日采集'));
    const old = (await repo.claimTopicWork(atNine(yesterday)))!;
    await repo.recordTopicSource(old, source('official', true));
    await repo.recordTopicSource(old, source('media', true));
    await repo.finishTopicWork(old, atNine(yesterday));
    const current = (await repo.claimTopicWork(atNine(day)))!;
    await repo.recordTopicSource(current, { ...source('official', true), discovered: 1, candidates: [{
      url: 'https://example.com/today-original', speaker: 'Fixture Author', quote: 'Bitcoin adoption depends on reliable custody.',
    }] });
    await repo.recordTopicSource(current, source('media', true));
    await repo.finishTopicWork(current, atNine(day));
    assert.equal((await repo.getTopicDay('A', topic.id, day))?.sync.state, 'verifying');
    const historical = (await repo.getTopicDay('A', topic.id, yesterday))!;
    assert.equal(historical.sync.state, 'completed');
    assert.equal(historical.sync.pendingCandidates, 0);
    assert.equal(historical.analysis.state, 'empty');
    const earlier = (await repo.getTopicDay('A', topic.id, shiftTopicDay(yesterday, -1)))!;
    assert.equal(earlier.sync.state, 'not_run');
    assert.equal(earlier.sync.latest, null);
    await repo.updateTopic('A', topic.id, { enabled: false });
    assert.deepEqual((await repo.getTopicDay('A', topic.id, yesterday))?.sync, historical.sync);
    assert.equal((await repo.getTopicDay('A', topic.id, day))?.sync.pendingCandidates, 1);
  });
});

test('a verified topic with no remaining daily usage reports an analysis deferral', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const now = new Date(), day = publicationDate(now);
    const topic = await repo.addTopic('A', privateTopic('每日总结额度'));
    const work = (await repo.claimTopicWork(now))!;
    await repo.recordTopicSource(work, source('official', true, [original('budget-evidence', day)]));
    await repo.recordTopicSource(work, source('media', true));
    await repo.finishTopicWork(work, now);
    await pool.query('UPDATE topic_watch_daily_usage SET attempts=10 WHERE day=$1', [day]);
    assert.equal(await repo.claimTopicWork(now), null);
    const { sync, analysis } = (await repo.getTopicDay('A', topic.id, day))!;
    assert.equal(sync.state, 'completed');
    assert.equal(sync.latest?.inserted, 1);
    assert.equal(sync.waitReason, null);
    assert.equal(analysis.retryPending, false);
    assert.equal(Reflect.get(analysis, 'waitReason'), 'budget');
  });
});

test('schema upgrade links pre-existing candidates to the run that created them', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const now = new Date();
    await repo.addTopic('A', privateTopic('比特币发展'));
    const first = (await repo.claimTopicWork(now))!;
    await repo.recordTopicSource(first, {
      ...source('official', true), discovered: 1, candidates: [{
        url: 'https://example.com/legacy', speaker: 'Fixture Author',
        quote: 'Bitcoin adoption depends on reliable custody.',
      }],
    });
    await pool.query('ALTER TABLE topic_watch_candidates DROP COLUMN run_id');
    await new TopicWatchRepository(pool).ensureReady();
    assert.equal((await pool.query<{ run_id: string }>('SELECT run_id FROM topic_watch_candidates')).rows[0].run_id, first.runId);
  });
});

test('source search completion queues candidate reads, retries them without search quota, and circuits restricted domains', { skip: !dbUrl }, async () => {
  await withIsolatedSchema(async (pool, repo) => {
    const now = new Date();
    const day = publicationDate(now);
    const topic = await repo.addTopic('A', privateTopic('比特币发展'));
    const first = (await repo.claimTopicWork(now))!;
    const candidate = { url: 'https://restricted.example.org/article', speaker: 'Fixture Author',
      quote: 'Bitcoin adoption depends on reliable custody.' };
    await repo.recordTopicSource(first, { ...source('official', true), discovered: 1, candidates: [candidate] });
    assert.equal((await pool.query(`SELECT state, attempts FROM topic_watch_candidates`)).rows[0].state, 'pending');
    assert.equal((await repo.getTopicOpsStats(day)).backlog.pending, 1);
    assert.equal(await repo.finishTopicWork(first, now), true);

    const retry = await repo.claimTopicCandidateWork(now);
    assert.ok(retry);
    assert.deepEqual(retry.candidates.map(item => item.url), [candidate.url]);
    const firstAttempt = await repo.completeTopicCandidate(retry, retry.candidates[0].id, {
      state: 'retrying', reason: 'timeout', domainOutcome: 'transient',
    });
    assert.deepEqual(firstAttempt, { accepted: true, inserted: 0 });
    await repo.releaseTopicCandidateWork(retry);
    assert.equal((await pool.query(`SELECT attempts FROM topic_watch_daily_usage`)).rows[0].attempts, 1, 'candidate retry did not spend a search attempt');
    await pool.query(`UPDATE topic_watch_candidates SET next_attempt_at=clock_timestamp()-interval '1 second'`);

    for (let attempt = 0; attempt < 2; attempt++) {
      const restricted = await repo.claimTopicCandidateWork(now);
      assert.ok(restricted);
      await repo.completeTopicCandidate(restricted, restricted.candidates[0].id, {
        state: 'retrying', reason: 'access_denied', domainOutcome: 'restricted',
      });
      await repo.releaseTopicCandidateWork(restricted);
      await pool.query(`UPDATE topic_watch_candidates SET next_attempt_at=clock_timestamp()-interval '1 second'`);
    }
    assert.equal(await repo.claimTopicCandidateWork(now), null, 'two consecutive restrictions open the domain breaker');
    const health = (await pool.query(`SELECT consecutive_restricted, blocked_until>clock_timestamp() AS blocked FROM topic_watch_domain_health WHERE domain=$1`,
      ['restricted.example.org'])).rows[0];
    assert.deepEqual(health, { consecutive_restricted: 2, blocked: true });

    await pool.query(`UPDATE topic_watch_domain_health SET blocked_until=clock_timestamp()-interval '1 second'`);
    await pool.query(`UPDATE topic_watch_candidates SET next_attempt_at=clock_timestamp()-interval '1 second'`);
    const final = await repo.claimTopicCandidateWork(now);
    assert.ok(final);
    const evidence = original('queued-candidate', day);
    assert.deepEqual(await repo.completeTopicCandidate(final, final.candidates[0].id, {
      state: 'verified', domainOutcome: 'accessible', evidence,
    }), { accepted: true, inserted: 1 });
    await repo.releaseTopicCandidateWork(final);
    assert.equal((await repo.listTopicEntries('A', { scope: 'history', page: 1 }))?.items[0].evidenceKey, evidence.evidenceKey);
    const stats = await repo.getTopicOpsStats(day);
    assert.equal(stats.attempts, 4);
    assert.equal(stats.verified, 1);
    assert.deepEqual(stats.domains[0], {
      domain: 'restricted.example.org', attempts: 4, accessible: 1, verified: 1, restricted: 2, transient: 1,
      readableRate: 0.25, breakerActive: false, blockedUntil: null,
    });
  });
});

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { Pool } from 'pg';
import { CoreSourceSyncRepository } from '../src/db/coreSourceSyncRepository.ts';
import type { DiscoveredItem } from '../src/types/coreSourceSync.ts';

const url = process.env.CORE_SOURCE_SYNC_TEST_DATABASE_URL;
const at = (day: number, minute = 15) => new Date(Date.UTC(2026, 11, day, 0, minute));
const item = (id: string): DiscoveredItem => ({
  platform: 'x', contentId: id, authorPlatformId: '42', sourceUrl: `https://x.com/i/status/${id}`,
  uploadedAt: at(25, 1).toISOString(), title: 'X 原帖', text: 'AI 文本',
});
async function withRepo(run: (pool: Pool, repo: CoreSourceSyncRepository) => Promise<void>) {
  const name = `core_sync_test_${randomUUID().replaceAll('-', '')}`;
  const root = new Pool({ connectionString: url });
  const pool = new Pool({ connectionString: url, options: `-c search_path=${name}` });
  try {
    await root.query(`CREATE SCHEMA ${name}`);
    const repo = new CoreSourceSyncRepository(pool);
    await repo.ensureReady();
    await run(pool, repo);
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
  const other = new CoreSourceSyncRepository(pool);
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

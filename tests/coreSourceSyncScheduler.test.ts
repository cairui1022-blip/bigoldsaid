import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCoreSourceRuntime } from '../src/lib/coreSourceRuntime.ts';
import { nextCoreRetryAt, runCoreSourceTick } from '../src/lib/coreSourceSyncScheduler.ts';
import type { CorePlatform, DiscoveryLease } from '../src/types/coreSourceSync.ts';

const now = new Date('2026-12-25T00:15:00Z');
const initial = new Date('2026-12-22T00:15:00Z');
const retry = (attempt: number, wait = 0) => nextCoreRetryAt(now, attempt, 'rate_limited', wait)?.toISOString() ?? null;

test('retry policy has three spaced retries and honors the longer provider delay', () => {
  assert.deepEqual([1, 2, 3, 4].map(n => retry(n)), ['2026-12-25T00:30:00.000Z', '2026-12-25T01:15:00.000Z', '2026-12-25T03:15:00.000Z', null]);
  assert.equal(retry(1, 86_400_000), '2026-12-26T00:15:00.000Z');
  assert.equal(nextCoreRetryAt(now, 1, 'unauthorized'), null);
  assert.equal(nextCoreRetryAt(now, 1, 'missing_credentials'), null);
});

function fixture() {
  const queued: { day: string; platforms: CorePlatform[] }[] = [];
  const completed: { id: string; complete: boolean; next: string | null; reason?: string }[] = [];
  const leases: DiscoveryLease[] = ['x-good', 'x-slower'].map(id => ({ source: { id, platform: 'x', name: id, leaderId: 'leader', platformId: '42', handle: null, verified: true, state: 'enabled' }, day: '2026-12-25', runId: id, cursor: '51', initialSince: initial, leaseToken: 'lease', attempt: 1 }));
  return { queued, completed, deps: {
    enabled: ['x'] as CorePlatform[],
    repo: {
      enqueueDay: async (day: string, platforms: CorePlatform[]) => { queued.push({ day, platforms }); return 2; },
      // Fresh sources have no queued records until the scheduled threshold.
      claimDue: async () => queued.length ? leases.pop() ?? null : null,
      commitDiscovery: async (lease: DiscoveryLease, _items: unknown, _cursor: unknown, complete: boolean, reason?: string, next?: Date | null) => {
        completed.push({ id: lease.runId, complete, reason, next: next?.toISOString() ?? null }); return true;
      },
      markDiscoveryFailure: async () => assert.fail('no write failure expected'),
    },
    discover: async (lease: DiscoveryLease) => {
      assert.equal(lease.cursor, '51');
      assert.equal(lease.initialSince.toISOString(), '2026-12-22T00:15:00.000Z');
      return lease.source.id === 'x-good' ? { items: [], nextCursor: '51', complete: true } :
        { items: [], nextCursor: null, complete: false, failure: { code: 'rate_limited' as const, retryAfterMs: 86_400_000 } };
    },
  } };
}

test('08:15 Beijing dispatches all eligible sources; one rate limit does not stop the next source', async () => {
  const { queued, completed, deps } = fixture();
  await runCoreSourceTick(new Date('2026-12-25T00:14:59Z'), deps);
  assert.equal(queued.length, 0);
  assert.equal(completed.length, 0);
  await runCoreSourceTick(now, deps);
  assert.deepEqual(queued, [{ day: '2026-12-25', platforms: ['x'] }]);
  assert.deepEqual(completed.map(r => [r.id, r.complete, r.next]), [['x-slower', false, '2026-12-26T00:15:00.000Z'], ['x-good', true, null]]);
});

test('late start catches up, and disabled platforms never claim or call out', async () => {
  const { queued, completed, deps } = fixture();
  await runCoreSourceTick(new Date('2026-12-25T02:00:00Z'), { ...deps, enabled: [] });
  assert.equal(queued.length, 0); assert.equal(completed.length, 0);
  await runCoreSourceTick(new Date('2026-12-25T02:00:00Z'), deps);
  assert.equal(queued.at(-1)?.day, '2026-12-25');
  assert.equal(completed.length, 2);
});

const videoChannel = `UC${'a'.repeat(22)}`;
const videoId = 'abcdefghijk';
function runtimeFixture(env: NodeJS.ProcessEnv, permit = true) {
  let leaseUsed = false;
  let checks = 0;
  let schemas = 0;
  const requests: string[] = [];
  const stored: unknown[] = [];
  const source = { id: 'youtube-openai', platform: 'youtube' as const, name: 'OpenAI', handle: null, leaderId: null, platformId: videoChannel, verified: true, state: 'enabled' as const };
  const runtime = createCoreSourceRuntime({
    env, clock: () => now, findLeader: async () => null,
    repo: {
      async ensureReady() { schemas++; },
      async enqueueDay() { return 1; },
      async recordBlockedDay() {},
      async claimDue() { if (leaseUsed) return null; leaseUsed = true; return { source, runId: 'id', day: '2026-12-25', cursor: null, initialSince: initial, attempt: 1, leaseToken: 'lease' }; },
      async commitDiscovery(_lease, items) { stored.push(...items); return true; },
      async markDiscoveryFailure() { return true; },
      async reserveRequest() { return permit; },
      async claimVerification(_time, platforms) { assert.deepEqual(platforms, ['youtube']); checks++; return null; },
      async finishVerification() { return assert.fail('no verification lease'); },
    },
    fetchImpl: async input => {
      const url = new URL(String(input)); requests.push(url.pathname);
      if (url.pathname.endsWith('/channels')) return Response.json({ items: [{ id: videoChannel, contentDetails: { relatedPlaylists: { uploads: 'uploads' } } }] });
      if (url.pathname.endsWith('/playlistItems')) return Response.json({ items: [{ contentDetails: { videoId } }] });
      if (url.pathname.endsWith('/videos')) return Response.json({ items: [{ id: videoId, snippet: { channelId: videoChannel,
        liveBroadcastContent: 'none', title: 'Fixture video', publishedAt: '2026-12-24T00:00:00Z' }, status: { privacyStatus: 'public', uploadStatus: 'processed' } }] });
      return assert.fail('unexpected provider request');
    },
  });
  return { runtime, requests, stored, counters: () => ({ checks, schemas }) };
}

test('fixed-source runtime is opt-in and even opted-in platforms cannot spend without a credential, quota or reservation', async () => {
  for (const env of [{}, { CORE_SOURCE_YOUTUBE_ENABLED: '1', YOUTUBE_DATA_API_KEY: 'fixture' },
    { CORE_SOURCE_YOUTUBE_ENABLED: '1', CORE_SOURCE_YOUTUBE_DAILY_REQUEST_LIMIT: '10' }]) {
    const { runtime, counters, requests } = runtimeFixture(env);
    await runtime.tick();
    assert.deepEqual(runtime.availability, { collect: [], publish: [] });
    assert.deepEqual(counters(), { checks: 0, schemas: env.CORE_SOURCE_YOUTUBE_ENABLED === '1' ? 1 : 0 });
    assert.deepEqual(requests, []);
  }
  const blocked = runtimeFixture({ CORE_SOURCE_YOUTUBE_ENABLED: '1', YOUTUBE_DATA_API_KEY: 'fixture', CORE_SOURCE_YOUTUBE_DAILY_REQUEST_LIMIT: '10' }, false);
  await blocked.runtime.tick();
  assert.deepEqual(blocked.requests, []);
});

test('YouTube trial discovers privately with no verification; enabling release is separate and X stays inactive', async () => {
  const env = { CORE_SOURCE_YOUTUBE_ENABLED: '1', YOUTUBE_DATA_API_KEY: 'fixture', CORE_SOURCE_YOUTUBE_DAILY_REQUEST_LIMIT: '10' };
  const { runtime, counters, requests, stored } = runtimeFixture(env);
  await runtime.tick();
  assert.deepEqual(runtime.availability, { collect: ['youtube'], publish: [] });
  assert.equal(counters().checks, 0);
  assert.deepEqual(requests, ['/youtube/v3/channels', '/youtube/v3/playlistItems', '/youtube/v3/videos']);
  assert.equal(stored.length, 1);
  const release = runtimeFixture({ ...env, CORE_SOURCE_YOUTUBE_PUBLISH_ENABLED: '1' });
  await release.runtime.tick();
  assert.deepEqual(release.runtime.availability.publish, ['youtube']);
  assert.equal(release.counters().checks, 1);
});

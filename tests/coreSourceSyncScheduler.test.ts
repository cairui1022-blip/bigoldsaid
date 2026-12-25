import assert from 'node:assert/strict';
import { test } from 'node:test';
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

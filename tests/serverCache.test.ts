import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cachedPublicRead, invalidatePublicReadCache } from '../src/lib/serverCache.ts';

test('a public read does not serve older data beyond a minute when another process writes', async (t) => {
  let now = 10_000;
  t.mock.method(Date, 'now', () => now);
  t.after(invalidatePublicReadCache);
  let source = 'before publication';
  const load = async () => source;
  assert.equal(await cachedPublicRead('feed', load), 'before publication');

  source = 'after publication';
  now += 60_000;
  // No in-process invalidation was possible; only the cache expiration can expose the write.
  assert.equal(await cachedPublicRead('feed', load), 'after publication');
});

test('an in-flight stale refresh cannot win over a post-publication reload', async (t) => {
  t.after(invalidatePublicReadCache);
  let finishRefresh!: (value: string) => void;
  const heldRefresh = new Promise<string>(resolve => { finishRefresh = resolve; });
  assert.equal(await cachedPublicRead('briefing', async () => 'before publication', 0, 15_000), 'before publication');
  assert.equal(await cachedPublicRead('briefing', () => heldRefresh), 'before publication');

  invalidatePublicReadCache();
  assert.equal(await cachedPublicRead('briefing', async () => 'after publication'), 'after publication');
  finishRefresh('database snapshot before publication');
  await heldRefresh;
  assert.equal(await cachedPublicRead('briefing', async () => assert.fail('new cache was overwritten')), 'after publication');
});

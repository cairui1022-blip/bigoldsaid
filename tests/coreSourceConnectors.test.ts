import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCoreSourceConnector } from '../src/lib/coreSourceConnectors.ts';
import type { CoreSource } from '../src/types/coreSourceSync.ts';

const now = new Date('2026-12-25T00:15:00Z');
const window = { cursor: null, now, initialSince: new Date('2026-12-22T00:15:00Z'), maxPages: 3 };
const x: CoreSource = { id: 'x-elon-musk', platform: 'x', name: 'Elon Musk', handle: '@elonmusk', platformId: '42', leaderId: 'leader', verified: true, state: 'enabled' };
const channel: CoreSource = { ...x, platform: 'youtube', id: 'youtube-openai', name: 'OpenAI', platformId: 'UCabcdefghijklmnopqrstuv', handle: null, leaderId: null };
const body = (object: unknown) => new Response(JSON.stringify(object), { status: 200 });
const post = (id: string, author = '42', relation?: string) => ({ id, author_id: author, text: 'A public AI observation', created_at: '2026-12-24T21:00:00Z', referenced_tweets: relation ? [{ id: '20', type: relation }] : undefined });

test('X routes to a stable user timeline; only authored original, reply and quote text survive', async () => {
  const calls: URL[] = [];
  const connect = createCoreSourceConnector('x', { credential: 'fixture', fetchImpl: async (input, init) => {
    const url = new URL(String(input)); calls.push(url);
    assert.equal(init?.headers && new Headers(init.headers).get('authorization'), 'Bearer fixture');
    return body({ data: [post('49'), post('50', '42', 'retweeted'), post('51', '42', 'quoted'), post('52','42','replied_to'), post('53','1')], meta: { result_count: 5, newest_id: '53' } });
  } });
  const result = await connect.discover(x, window);
  assert.equal(result.complete, true);
  assert.equal(calls[0].origin, 'https://api.x.com');
  assert.equal(calls[0].pathname, '/2/users/42/tweets');
  assert.equal(calls[0].searchParams.get('start_time'), '2026-12-22T00:15:00Z');
  assert.deepEqual(result.items.map(i => i.contentId), ['49', '51', '52']);
  assert.equal(result.nextCursor, '52');
});

test('X does not declare a truncated timeline complete or move its cursor', async () => {
  const connect = createCoreSourceConnector('x', { credential: 'fixture', fetchImpl: async input => {
    assert.equal(new URL(String(input)).searchParams.get('since_id'), '42');
    return body({ data: [post('52')], meta: { result_count: 1, next_token: 'still-more' } });
  } });
  const result = await connect.discover(x, { ...window, cursor: '42', maxPages: 1 });
  assert.equal(result.complete, false);
  assert.equal(result.nextCursor, null);
  assert.equal(result.failure?.code, 'incomplete');
  assert.equal(result.items[0]?.contentId, '52');
});

test('missing credentials sends no requests, and rate limit headers are safe to record', async () => {
  const missing = await createCoreSourceConnector('x', { fetchImpl: async () => assert.fail('credential-less request') }).discover(x, window);
  assert.equal(missing.failure?.code, 'missing_credentials');
  const limited = await createCoreSourceConnector('x', { credential: 'fixture', fetchImpl: async () => new Response('fixture secret', { status: 429, headers: { 'Retry-After': '7200' } }) }).discover(x, window);
  assert.deepEqual(limited.failure, { code: 'rate_limited', retryAfterMs: 7_200_000 });
  assert.equal(JSON.stringify(limited).includes('fixture'), false);
});

test('YouTube reads the uploads of the bound channel and confirms public, already published video IDs', async () => {
  const publicId = 'pub12345678', privateId = 'prv12345678', preview = 'sch12345678', other = 'otr12345678';
  const stamp = '2026-12-24T22:00:00Z';
  const requested: string[] = [];
  const connector = createCoreSourceConnector('youtube', { credential: 'fixture', fetchImpl: async input => {
    const url = new URL(String(input)); assert.equal(url.origin, 'https://www.googleapis.com');
    const endpoint = url.pathname.split('/').at(-1)!; requested.push(endpoint);
    if (endpoint === 'channels') {
      assert.equal(url.searchParams.get('id'), channel.platformId);
      return body({ items: [{ id: channel.platformId, contentDetails: { relatedPlaylists: { uploads: 'UUabcdefghijklmnopqrstuv' } } }] });
    }
    if (endpoint === 'playlistItems') {
      assert.equal(url.searchParams.get('playlistId'), 'UUabcdefghijklmnopqrstuv');
      return body({ items: [publicId, privateId, publicId, preview, other].map(videoId => ({ contentDetails: { videoId, videoPublishedAt: stamp } })) });
    }
    assert.equal(endpoint, 'videos');
    assert.equal(url.searchParams.get('id')?.split(',').length, 4);
    return body({ items: [publicId, privateId, preview, other].map(id => ({ id,
      snippet: { channelId: id === other ? 'UCother' : channel.platformId, publishedAt: stamp, title: id, liveBroadcastContent: id === preview ? 'upcoming' : 'none' },
      status: { privacyStatus: id === privateId ? 'private' : 'public', uploadStatus: 'processed' } })) });
  } });
  const result = await connector.discover(channel, window);
  assert.equal(result.complete, true);
  assert.deepEqual(requested, ['channels', 'playlistItems', 'videos']);
  assert.deepEqual(result.items.map(i => i.sourceUrl), [`https://www.youtube.com/watch?v=${publicId}`]);
  assert.equal(result.nextCursor, publicId);
});

test('unverified old playlist entries do not end the first scan before a later public upload', async () => {
  const prv = 'prv12345678', upcoming = 'sch12345678', recent = 'new12345678';
  const old = '2025-12-24T22:00:00Z';
  const connector = createCoreSourceConnector('youtube', { credential: 'fixture', fetchImpl: async input => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/channels')) return body({ items: [{ id: channel.platformId, contentDetails: { relatedPlaylists: { uploads: 'uploads' } } }] });
    if (url.pathname.endsWith('/playlistItems')) {
      const token = url.searchParams.get('pageToken');
      const rows = token === null ? [prv] : token === 'second' ? [prv, upcoming] : [recent];
      return body({ items: rows.map(videoId => ({ contentDetails: { videoId, videoPublishedAt: old } })),
        nextPageToken: token === null ? 'second' : token === 'second' ? 'third' : undefined });
    }
    return body({ items: url.searchParams.get('id')!.split(',').map(id => ({ id, snippet: { channelId: channel.platformId,
      publishedAt: id === recent ? '2026-12-24T22:00:00Z' : old, title: id, liveBroadcastContent: id === upcoming ? 'upcoming' : 'none' },
      status: { uploadStatus: 'processed', privacyStatus: id === prv ? 'private' : 'public' } })) });
  } });
  const result = await connector.discover(channel, window);
  assert.equal(result.complete, true);
  assert.deepEqual(result.items.map(i => i.contentId), [recent]);
  const limited = await connector.discover(channel, { ...window, maxPages: 2 });
  assert.equal(limited.complete, false);
  assert.equal(limited.nextCursor, null);
});

test('YouTube missing its earlier playlist checkpoint retains partial results but never advances', async () => {
  const connector = createCoreSourceConnector('youtube', { credential: 'fixture', fetchImpl: async input => {
    const endpoint = new URL(String(input)).pathname.split('/').at(-1);
    if (endpoint === 'channels') return body({ items: [{ id: channel.platformId, contentDetails: { relatedPlaylists: { uploads: 'uploads' } } }] });
    if (endpoint === 'playlistItems') return body({ items: [] });
    assert.fail('empty playlist must not call videos');
  } });
  const result = await connector.discover(channel, { ...window, cursor: 'old12345678' });
  assert.equal(result.complete, false);
  assert.equal(result.nextCursor, null);
  assert.equal(result.failure?.code, 'incomplete');
});

test('YouTube overlap uses the frozen first-run window and only rebuilds a lost checkpoint after complete pagination', async () => {
  const anchor = 'old12345678', recent = 'new12345678', ancient = 'anc12345678';
  let ids = [anchor, ancient];
  let nextPageToken: string | undefined;
  const connector = createCoreSourceConnector('youtube', { credential: 'fixture', fetchImpl: async input => {
    const endpoint = new URL(String(input)).pathname.split('/').at(-1);
    if (endpoint === 'channels') return body({ items: [{ id: channel.platformId, contentDetails: { relatedPlaylists: { uploads: 'uploads' } } }] });
    if (endpoint === 'playlistItems') return body({ items: ids.map(videoId => ({ contentDetails: { videoId } })), nextPageToken });
    return body({ items: ids.map(id => ({ id, snippet: { channelId: channel.platformId, liveBroadcastContent: 'none', title: id,
      publishedAt: id === ancient ? '2025-12-24T22:00:00Z' : '2026-12-24T22:00:00Z' }, status: { uploadStatus: 'processed', privacyStatus: 'public' } })) });
  } });
  const w = { ...window, cursor: anchor };
  assert.deepEqual(await connector.discover(channel, w), { items: [], nextCursor: anchor, complete: true });
  ids = [recent, ancient];
  nextPageToken = 'more';
  const partial = await connector.discover(channel, { ...w, maxPages: 1 });
  assert.equal(partial.complete, false);
  assert.deepEqual(partial.items.map(item => item.contentId), [recent]);
  nextPageToken = undefined;
  const rebuilt = await connector.discover(channel, w);
  assert.equal(rebuilt.checkpointRecovered, true);
  assert.equal(rebuilt.nextCursor, recent);
  assert.deepEqual(rebuilt.items.map(item => item.contentId), [recent]);
});

test('YouTube verification checks the bound channel when it re-reads a public video description', async () => {
  let authorized = true;
  let budget = 0;
  const connector = createCoreSourceConnector('youtube', { credential: 'fixture', reserveRequest: async () => { budget++; return true; }, fetchImpl: async input => {
    const url = new URL(String(input));
    assert.equal(url.pathname, '/youtube/v3/videos');
    assert.equal(url.searchParams.get('id'), 'pub12345678');
    return body({ items: [{ id: 'pub12345678', snippet: { channelId: authorized ? channel.platformId : 'other', liveBroadcastContent: 'none',
      description: 'Updated https://openai.com/transcript' }, status: { uploadStatus: 'processed', privacyStatus: 'public' } }] });
  } });
  assert.equal(await connector.readVideoDescription(channel, 'pub12345678', now), 'Updated https://openai.com/transcript');
  authorized = false;
  assert.equal(await connector.readVideoDescription(channel, 'pub12345678', now), null);
  assert.equal(budget, 2);
});

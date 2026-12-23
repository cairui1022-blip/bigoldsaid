import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { test, before, after } from 'node:test';
import express from 'express';
import { signSessionToken } from '../src/lib/authCrypto.ts';
import { publicationDate } from '../src/lib/publicationWindow.ts';
import { createTopicWatchRouter } from '../src/routes/topicWatch.ts';
import type { TopicFeedQuery, TopicInput, TopicPerspectivePlan, TopicPerspectiveRange, TopicSubscription } from '../src/types/topicWatch.ts';

// Treat the database as an external dependency in this HTTP test. The SQL repository
// has its own PostgreSQL test with concurrent transactions.
const rows = new Map<string, TopicSubscription[]>();
const byOwner = (uid: string) => {
  if (!rows.has(uid)) rows.set(uid, []);
  return rows.get(uid)!;
};
const perspectiveCache = new Map<string, { hash: string; plan: TopicPerspectivePlan }>();
let perspectiveGenerations = 0;
let workerWakes = 0;
const perspectiveEntries = [
  { speaker: 'Alice', quote: 'Bitcoin price target is 100,000 USD by December.' },
  { speaker: 'Bob', quote: 'Bitcoin price target is 102,000 USD by December.' },
].map((item, index) => ({
  evidenceKey: `perspective-${index}`, canonicalUrl: `https://example.com/p${index}`, sourceTitle: 'Fixture',
  speaker: item.speaker, quote: item.quote, summary: item.quote, publishedDay: '2026-12-16',
  verifiedAt: '2026-12-17T01:00:00.000Z', kind: 'media' as const,
  firstAddedAt: `${publicationDate(new Date())}T0${index + 1}:00:00.000Z`, firstAddedDay: publicationDate(new Date()), isBackfill: false, isRead: false,
  topics: [] as { topicId: string; query: string; entryId: string; usesCurrentRule: boolean }[],
}));
let feedRead: { uid: string; query: TopicFeedQuery } | undefined;
const repo = {
  async listTopics(uid: string) { return byOwner(uid); },
  async listTopicEntries(uid: string, query: TopicFeedQuery) {
    feedRead = { uid, query };
    return { items: [], page: query.page, total: 0 };
  },
  async getTopicEntry() { return null; },
  async getTopicDay() { return null; },
  async markTopicRead() { return 0; },
  async readTopicPerspectiveSource(uid: string, topicId: string) {
    const topic = byOwner(uid).find(item => item.id === topicId);
    return topic ? { query: topic.query, totalEntries: perspectiveEntries.length,
      entries: perspectiveEntries.map((item, index) => ({ ...item, topics: [{ topicId, query: topic.query,
        entryId: randomUUID(), usesCurrentRule: true }], evidenceKey: `${item.evidenceKey}-${index}` })) } : null;
  },
  async getTopicPerspectivePlan(uid: string, topicId: string, range: TopicPerspectiveRange, hash: string) {
    if (!byOwner(uid).some(item => item.id === topicId)) return null;
    const cached = perspectiveCache.get(`${topicId}:${range}`);
    return cached?.hash === hash ? cached.plan : null;
  },
  async saveTopicPerspectivePlan(uid: string, topicId: string, range: TopicPerspectiveRange, hash: string, plan: TopicPerspectivePlan) {
    if (!byOwner(uid).some(item => item.id === topicId)) return false;
    perspectiveCache.set(`${topicId}:${range}`, { hash, plan });
    return true;
  },
  async addTopic(uid: string, input: TopicInput) {
    const timestamp = '2026-12-17T01:00:00.000Z';
    const topic = { ...input, id: randomUUID(), enabled: true, createdAt: timestamp, updatedAt: timestamp, rulesChangedAt: null };
    byOwner(uid).push(topic);
    return topic;
  },
  async updateTopic(uid: string, id: string, patch: Partial<TopicInput & { enabled: boolean }>) {
    const row = byOwner(uid).find(item => item.id === id);
    return row ? Object.assign(row, patch) : null;
  },
  async deleteTopic(uid: string, id: string) {
    const index = byOwner(uid).findIndex(item => item.id === id);
    if (index < 0) return false;
    byOwner(uid).splice(index, 1);
    return true;
  },
};

const app = express();
app.use(express.json());
let server: ReturnType<typeof app.listen>;
let base: string;
before(async () => {
  app.use('/api/topics', createTopicWatchRouter(repo, () => 'worker_disabled', async () => {
    perspectiveGenerations++;
    return { groups: [{ label: '目标价接近', indexes: [0, 1] }] };
  }, () => { workerWakes++; }));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  base = `http://127.0.0.1:${address.port}/api/topics`;
});
after(() => new Promise<void>(resolve => server ? server.close(() => resolve()) : resolve()));

function request(method: string, owner?: string, path = '', input?: unknown) {
  const headers = new Headers(input === undefined ? undefined : { 'Content-Type': 'application/json' });
  if (owner) headers.set('Authorization', `Bearer ${signSessionToken({
    uid: owner, email: null, phone: null, name: null, role: 'admin', authProvider: 'admin_passcode',
  })}`);
  return fetch(`${base}${path}`, { method, headers, body: input === undefined ? undefined : JSON.stringify(input) });
}

test('guest cannot list or create topics', async () => {
  assert.equal((await request('GET')).status, 401);
  assert.equal((await request('POST', undefined, '', { query: '比特币价格' })).status, 401);
});

test('topic mutations and reads stay with the authenticated owner', async () => {
  const wakesBeforeCreate = workerWakes;
  const created = await request('POST', 'owner-a', '', { query: ' 比特币的价格 / 发展预测 ' });
  assert.equal(created.status, 201);
  assert.equal(workerWakes, wakesBeforeCreate + 1, 'saving an enabled topic wakes the crawler immediately');
  assert.equal(created.headers.get('cache-control'), 'private, no-store');
  const { topic } = await created.json();
  assert.equal(topic.query, '比特币的价格 / 发展预测');
  assert.deepEqual(topic.aliases, []);
  assert.equal('ownerUid' in topic, false);
  assert.equal('version' in topic, false);
  const other = await request('GET', 'owner-b');
  assert.deepEqual((await other.json()).topics, []);
  assert.equal((await request('PATCH', 'owner-b', `/${topic.id}`, { enabled: false })).status, 404);
  assert.equal((await request('DELETE', 'owner-b', `/${topic.id}`)).status, 404);
  const mine = await request('GET', 'owner-a');
  assert.equal(mine.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await mine.json(), { topics: [topic], availability: 'worker_disabled' });
  const wakesBeforePause = workerWakes;
  const paused = await request('PATCH', 'owner-a', `/${topic.id}`, { enabled: false });
  assert.equal((await paused.json()).topic.enabled, false);
  assert.equal(workerWakes, wakesBeforePause, 'pausing does not request a crawl');
  const resumed = await request('PATCH', 'owner-a', `/${topic.id}`, { enabled: true });
  assert.equal((await resumed.json()).topic.enabled, true);
  assert.equal(workerWakes, wakesBeforePause + 1, 'resuming requests an immediate crawl');
  assert.equal((await request('DELETE', 'owner-a', `/${topic.id}`)).status, 204);
});

test('invalid input is rejected without trusting owner fields', async () => {
  for (const body of [
    { query: '  ' }, { query: '币'.repeat(121) }, { query: '比特币', aliases: Array(9).fill('BTC') },
    { query: '比特币', ownerUid: 'owner-a' },
  ]) {
    assert.equal((await request('POST', 'invalids', '', body)).status, 400);
  }
  assert.ok((await request('POST', 'invalids', '', { query: '币'.repeat(120) })).ok);
});

test('private feed routes validate dates and evidence pairs without exposing ownership', async () => {
  const id = randomUUID();
  assert.equal((await request('GET', undefined, '/feed')).status, 401);
  assert.equal((await request('GET', 'reader', '/feed?day=2026-02-30')).status, 400);
  assert.equal((await request('GET', 'reader', `/${id}/day?day=2026-02-30`)).status, 400);
  assert.equal((await request('GET', 'reader', `/${id}/entries/${randomUUID()}`)).status, 404);
  assert.equal((await request('POST', 'reader', '/read', { items: [{ topicId: id, entryId: 'not-an-id' }] })).status, 400);
  const result = await request('GET', 'reader', '/feed?scope=unread');
  assert.equal(result.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await result.json(), { items: [], page: 1, total: 0 });
});

test('feed search forwards the literal keyword and scope only for the signed-in owner', async () => {
  const topicId = randomUUID();
  const query = new URLSearchParams({ topicId, scope: 'history', page: '2', keyword: '  机构 ETF_%  ' });
  const found = await request('GET', 'search-owner', `/feed?${query}`);
  assert.equal(found.status, 200);
  assert.equal(found.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(feedRead, { uid: 'search-owner', query: { topicId, scope: 'history', page: 2, keyword: '机构 ETF_%' } });
  assert.equal((await request('GET', 'search-owner', '/feed?keyword=%20%20')).status, 200);
  for (const raw of [`keyword=${encodeURIComponent('字'.repeat(121))}`, 'keyword=abc%00', 'keyword=A&keyword=B']) {
    assert.equal((await request('GET', 'search-owner', `/feed?${raw}`)).status, 400);
  }
  assert.equal((await request('GET', undefined, `/feed?${query}`)).status, 401);
});

test('perspective comparison validates range/ownership, counts verified people, and reuses the exact-input cache', async () => {
  const created = await request('POST', 'perspective-owner', '', { query: '比特币价格预测' });
  const { topic } = await created.json();
  assert.equal((await request('GET', undefined, `/${topic.id}/perspectives`)).status, 401);
  assert.equal((await request('GET', 'perspective-owner', `/${topic.id}/perspectives?range=year`)).status, 400);
  assert.equal((await request('GET', 'other-owner', `/${topic.id}/perspectives?range=7d`)).status, 404);
  const first = await request('GET', 'perspective-owner', `/${topic.id}/perspectives?range=7d`);
  assert.equal(first.status, 200);
  assert.equal(first.headers.get('cache-control'), 'private, no-store');
  const page = await first.json();
  assert.equal(page.counts.speakers, 2);
  assert.equal(page.counts.statements, 2);
  assert.equal(page.groups[0].speakerCount, 2);
  assert.equal(page.groups[0].statementCount, 2);
  assert.equal(page.semanticState, 'ready');
  const before = perspectiveGenerations;
  const second = await request('GET', 'perspective-owner', `/${topic.id}/perspectives?range=7d`);
  assert.equal(second.status, 200);
  assert.equal(perspectiveGenerations, before);
});

import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, mock, test } from 'node:test';
import express from 'express';
import { db } from '../src/db/index.ts';
import { signSessionToken } from '../src/lib/authCrypto.ts';
import { createCoreSourceSyncAdminRouter } from '../src/routes/coreSourceSync.ts';

const id = '00000000-0000-4000-8000-000000000001';
let wakes = 0;
let scheduled = false;
let logsArgs: unknown[] = [];
const app = express();
app.use(express.json());
app.use(createCoreSourceSyncAdminRouter({
  async ensureReady() {},
  async listSources() { return []; },
  async listCandidates(_id, page) { return { page, total: 0, items: [] }; },
  async updateSource() { return { status: 'unverified' }; },
  async listRunLogs(...args) { logsArgs = args; return { items: [], total: 0, page: args[1] }; },
  async scheduleRetry(_id, platforms) {
    if (!platforms.includes('x')) return 'platform_disabled';
    if (scheduled) return 'already_queued';
    scheduled = true; return 'queued';
  },
  async scheduleRecheck() { throw new Error('upstream credential example-secret'); },
}, () => { wakes++; }, () => ({ collect: ['x'], publish: ['x'] })));
const server = app.listen(0, '127.0.0.1');
let base: string;
before(async () => { if (!server.listening) await once(server, 'listening'); const address = server.address(); assert.ok(address && typeof address === 'object'); base = `http://127.0.0.1:${address.port}`; });
after(() => new Promise<void>(resolve => server.close(() => resolve())));
function request(path: string, role: 'admin' | 'user' | null = 'admin', method = 'GET', body?: unknown) {
  return fetch(base + path, { method, headers: {
    ...(role ? { Authorization: `Bearer ${signSessionToken({ uid: id, role, email: null, phone: null, name: null, authProvider: role === 'admin' ? 'admin_passcode' : 'phone' })}` } : {}),
    ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
  }, body: body === undefined ? undefined : JSON.stringify(body) });
}

test('admin API requires authorization and avoids caching private data', async () => {
  const select = mock.method(db, 'select', () => ({ from: () => ({ where: () => ({ limit: async () => [{ uid: id, role: 'user' }] }) }) }));
  try {
    assert.equal((await request('/sources', null)).status, 401);
    assert.equal((await request(`/runs/${id}/retry`, 'user', 'POST', {})).status, 403);
  } finally { select.mock.restore(); }
  const result = await request('/sources');
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await result.json(), { sources: [], collect: ['x'], publish: ['x'] });
});

test('admin API validates exact dates, scalar pages and patch fields', async () => {
  for (const query of ['date=2026-02-30', 'date=2026-12-25&page=0', 'date=2026-12-25&page=1&page=2', 'date=2026-12-25&foo=1']) {
    assert.equal((await request(`/logs?${query}`)).status, 400);
  }
  assert.equal((await request('/logs?date=2026-12-25&page=2')).status, 200);
  assert.deepEqual(logsArgs, ['2026-12-25', 2]);
  assert.equal((await request('/sources/x-elon-musk', 'admin', 'PATCH', { cursor: '42' })).status, 400);
  assert.equal((await request('/sources/x-elon-musk', 'admin', 'PATCH', { state: 'enabled' })).status, 409);
  assert.equal((await request('/runs/bad/retry', 'admin', 'POST', {})).status, 400);
});

test('admin API queues only once and never returns raw dependency failures', async () => {
  const first = await request(`/runs/${id}/retry`, 'admin', 'POST', {});
  const second = await request(`/runs/${id}/retry`, 'admin', 'POST', {});
  assert.deepEqual(await first.json(), { status: 'queued' });
  assert.deepEqual(await second.json(), { status: 'already_queued' });
  assert.equal(wakes, 1);
  const result = await request(`/candidates/${id}/recheck`, 'admin', 'POST', {});
  assert.equal(result.status, 503);
  assert.doesNotMatch(await result.text(), /example-secret/);
});

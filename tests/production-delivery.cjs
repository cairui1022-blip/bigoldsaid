// Run after the production build: node --test tests/production-delivery.cjs
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { readFileSync, readdirSync } = require('node:fs');
const { request } = require('node:http');
const { resolve } = require('node:path');
const { gunzipSync } = require('node:zlib');
const { after, before, test } = require('node:test');
const express = require('express');
const { Pool } = require('pg');

const dist = resolve(__dirname, '../dist');
const portraitName = 'portrait_jensen_huang_1795855778701';
const portraitUrl = `/assets/portraits/${portraitName}.jpg`;
let server;
let html;

before(async () => {
  html = readFileSync(resolve(dist, 'index.html'), 'utf8');
  Object.assign(process.env, {
    NODE_ENV: 'production', HOST: '127.0.0.1', PORT: '0', DOTENV_CONFIG_PATH: '/dev/null',
    AUTH_SESSION_SECRET: 'fixture-only-production-delivery-session-secret',
  });
  const listen = express.application.listen;
  express.application.listen = function (...args) {
    // Use the production routes without scheduling DB warm-up or a crawl.
    server = Reflect.apply(listen, this, args.slice(0, -1));
    return server;
  };
  try {
    await import('../server.ts');
    if (!server.listening) await once(server, 'listening');
  } finally {
    express.application.listen = listen;
  }
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
});

function get(path, headers = {}, method = 'GET', body) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port: server.address().port, path, headers, method }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('error', reject);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end(body);
  });
}

async function authorization(role) {
  const { signSessionToken } = await import('../src/lib/authCrypto.ts');
  return { Authorization: `Bearer ${signSessionToken({
    uid: 'fixture-delivery-session', email: null, phone: null, name: 'Fixture', role,
    authProvider: role === 'admin' ? 'admin_passcode' : 'phone',
  })}` };
}

test('fixed-source admin is wired before the SPA fallback and defaults to no active platforms', async (t) => {
  const blocked = () => { throw new Error('No real database or provider allowed'); };
  t.mock.method(globalThis, 'fetch', blocked);
  t.mock.method(Pool.prototype, 'connect', async () => ({ query: async () => ({ rows: [] }), release() {} }));
  t.mock.method(Pool.prototype, 'query', async (query) => {
    assert.match(query, /FROM core_sync_sources/);
    return { rows: [] };
  });
  const path = '/api/admin/core-source-sync/sources';
  assert.equal((await get(path)).status, 401);
  const response = await get(path, await authorization('admin'));
  assert.equal(response.status, 200);
  assert.equal(response.headers['cache-control'], 'private, no-store');
  assert.deepEqual(JSON.parse(response.body), { sources: [], collect: [], publish: [] });
});

test('health responds without accessing the database', async (t) => {
  const blocked = () => { throw new Error('Database must not be used by the health probe'); };
  const query = t.mock.method(Pool.prototype, 'query', blocked);
  const connect = t.mock.method(Pool.prototype, 'connect', blocked);
  const result = await get('/api/health');
  assert.equal(result.status, 200);
  assert.deepEqual(JSON.parse(result.body), { ok: true });
  assert.equal(query.mock.callCount() + connect.mock.callCount(), 0);
});

test('public API validators span encodings and change when the public read is invalidated', async (t) => {
  // Return the upstream seed fingerprint without contacting even a local database.
  t.mock.method(Pool.prototype, 'connect', async () => ({ query: async () => ({ rows: [] }), release() {} }));
  t.mock.method(Pool.prototype, 'query', async (query, params) => {
    if (/from "system_settings"/i.test(query.text) && params?.[0] === 'seed_schema_fingerprint') {
      return { rows: [['2026-12-08-recent-quarter-wave-1']] };
    }
    if (/select "id" from "leaders"/i.test(query.text)) return { rows: [['fixture-leader']] };
    assert.fail(`Unexpected SQL: ${query.text}`);
  });
  const { cachedPublicRead, invalidatePublicReadCache } = await import('../src/lib/serverCache.ts');
  t.after(invalidatePublicReadCache);
  const name = 'Fixture leader '.repeat(90);
  await cachedPublicRead('leaders:all', async () => [{ id: 'fixture-leader', name, viewpointCount: 1 }]);
  const path = '/api/leaders';
  const plain = await get(path, { 'Accept-Encoding': 'gzip;q=0, *;q=1' });
  const compressed = await get(path, { 'Accept-Encoding': 'gzip' });
  assert.equal(plain.status, 200);
  assert.equal(plain.headers['content-encoding'], undefined);
  assert.equal(compressed.headers['content-encoding'], 'gzip');
  assert.deepEqual(gunzipSync(compressed.body), plain.body);
  assert.match(plain.headers['cache-control'], /\bpublic\b.*\bno-cache\b/);
  assert.match(plain.headers.vary, /Accept-Encoding/i);
  assert.match(plain.headers.vary, /Authorization/i);
  assert.ok(plain.headers.etag);
  assert.equal(compressed.headers.etag, plain.headers.etag);
  const conditional = { 'Accept-Encoding': 'gzip', 'If-None-Match': plain.headers.etag };
  const unchanged = await get(path, conditional);
  assert.equal(unchanged.status, 304);
  assert.equal(unchanged.body.length, 0);

  // The same invalidation is issued by auto-crawl after a publication transaction commits.
  invalidatePublicReadCache();
  await cachedPublicRead('leaders:all', async () => [{ id: 'fixture-leader', name, viewpointCount: 2 }]);
  const updated = await get(path, { 'If-None-Match': plain.headers.etag });
  assert.equal(updated.status, 200);
  assert.notEqual(updated.headers.etag, plain.headers.etag);
  assert.equal(JSON.parse(updated.body).leaders[0].viewpointCount, 2);

  for (const headers of [await authorization('admin'), { Cookie: 'fixture=present' }]) {
    const privateRead = await get(path, headers);
    assert.equal(privateRead.status, 200);
    assert.match(privateRead.headers['cache-control'], /\bprivate\b.*\bno-store\b/);
  }
});

test('crawl logs are restricted to administrators and validate the Beijing date and page', async (t) => {
  // Phone sessions resolve roles from the database. Only this fixture lookup is allowed.
  t.mock.method(Pool.prototype, 'query', async (query, params) => {
    assert.match(query.text, /from "users"/i);
    assert.equal(params[0], 'fixture-delivery-session');
    return { rows: [[1, params[0], null, '+14155550199', null, 'phone', 'user', 'Fixture', '2026-12-07T01:00:00Z']] };
  });
  const path = '/api/admin/auto-crawl/logs';
  assert.equal((await get(path)).status, 401);
  assert.equal((await get(path, await authorization('user'))).status, 403);
  const headers = await authorization('admin');
  for (const query of ['?date=2026-02-30', '?date=2026-12-07&date=2026-12-08', '?page=0', '?page=1.5', '?page=10001']) {
    const result = await get(path + query, headers);
    assert.equal(result.status, 400, query);
    assert.match(result.headers['cache-control'], /no-store/);
  }
});

test('the batch endpoint rejects empty or omitted selection before any database access', async () => {
  const headers = await authorization('admin');
  for (const body of ['{}', '{"ids":[]}']) {
    const result = await get('/api/admin/auto-crawl/candidates/approve-all', {
      ...headers, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body),
    }, 'POST', body);
    assert.equal(result.status, 400);
  }
});

test('manual crawl approval rejects a non-calendar original date before accessing the database', async (t) => {
  const blocked = () => { throw new Error('Database must not be used for invalid date input'); };
  const query = t.mock.method(Pool.prototype, 'query', blocked);
  const connect = t.mock.method(Pool.prototype, 'connect', blocked);
  const headers = await authorization('admin');
  for (const confirmedSourceDate of ['2026-02-30', '2026-12-07T00:00:00Z', null]) {
    const body = JSON.stringify({ confirmedSourceDate });
    const result = await get('/api/admin/auto-crawl/candidates/00000000-0000-4000-8000-000000000010/approve', {
      ...headers, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body),
    }, 'POST', body);
    assert.equal(result.status, 400);
    assert.deepEqual(JSON.parse(result.body), { error: '请填写有效的原文发布日期。' });
  }
  assert.equal(query.mock.callCount() + connect.mock.callCount(), 0);
});

test('crawl actions do not return or log unexpected database messages', async (t) => {
  const diagnostic = 'unhandled SQL detail: 不存在 fixture-db-credential';
  t.mock.method(Pool.prototype, 'query', async () => { throw new Error(diagnostic); });
  t.mock.method(Pool.prototype, 'connect', async () => { throw new Error(diagnostic); });
  const logs = t.mock.method(console, 'error', () => {});
  const headers = { ...await authorization('admin'), 'Content-Type': 'application/json', 'Content-Length': 2 };
  for (const path of ['/run', '/candidates/00000000-0000-4000-8000-000000000010/approve']) {
    const result = await get('/api/admin/auto-crawl' + path, headers, 'POST', '{}');
    assert.equal(result.status, 500);
    assert.doesNotMatch(result.body.toString(), /fixture-db-credential|failed query|unhandled SQL detail/i);
  }
  assert.doesNotMatch(logs.mock.calls.flatMap(call => call.arguments.map(String)).join('\n'), /fixture-db-credential/);
});

test('cloud notebook reads require auth and never masquerade as an empty library', async () => {
  const result = await get('/api/notebooks');
  assert.equal(result.status, 401);
  assert.equal(JSON.parse(result.body).notebooks, undefined);
});

function mainAsset(ext) {
  return html.match(new RegExp(`(?:src|href)="(/assets/index-[^"]+\\.${ext})"`))[1];
}

for (const [ext, mime] of [['js', /javascript/], ['css', /text\/css/]]) {
  test(`fingerprinted ${ext} negotiates gzip and caches each variant immutably`, async () => {
    const path = mainAsset(ext);
    const identity = await get(path);
    const gzip = await get(path, { 'Accept-Encoding': 'br, gzip' });
    const refused = await get(path, { 'Accept-Encoding': 'gzip;q=0, *;q=1' });
    for (const result of [identity, gzip, refused]) {
      assert.equal(result.status, 200);
      assert.match(result.headers['content-type'], mime);
      assert.match(result.headers['cache-control'], /max-age=31536000/);
      assert.match(result.headers['cache-control'], /immutable/);
      assert.match(result.headers.vary, /Accept-Encoding/i);
    }
    assert.equal(gzip.headers['content-encoding'], 'gzip');
    assert.ok(gzip.body.equals(readFileSync(resolve(dist, `.${path}.gz`))), 'serve the prebuilt gzip file');
    assert.ok(gunzipSync(gzip.body).equals(identity.body), 'gzip must decode to the final uncompressed asset');
    assert.equal(identity.headers['content-encoding'], undefined);
    assert.equal(refused.headers['content-encoding'], undefined);
    assert.ok(refused.body.equals(identity.body), 'clients that reject gzip must get the uncompressed asset');
    assert.notEqual(gzip.headers.etag, identity.headers.etag);
    const head = await get(path, { 'Accept-Encoding': 'gzip' }, 'HEAD');
    assert.equal(head.headers['content-length'], String(gzip.body.length));
    assert.equal(head.body.length, 0);
    assert.equal((await get(path, { 'Accept-Encoding': 'gzip', 'If-None-Match': gzip.headers.etag })).status, 304);
  });
}

test('an admin deep link returns revalidatable HTML, never an immutable cache entry', async () => {
  for (const path of ['/', '/index.html', '/admin?tab=ai-settings']) {
    const response = await get(path);
    assert.equal(response.status, 200);
    assert.match(response.headers['content-type'], /text\/html/);
    assert.match(response.headers['cache-control'], /\bno-cache\b/);
    assert.equal(response.body.toString(), html);
    assert.equal((await get(path, { 'If-None-Match': response.headers.etag })).status, 304);
  }
});

test('a missing client chunk is a non-cacheable 404, not the application HTML', async () => {
  const response = await get('/assets/StaleChunk-aBc123_0.js', { 'Accept-Encoding': 'gzip' });
  assert.equal(response.status, 404);
  assert.match(response.headers['cache-control'], /no-store/);
  assert.doesNotMatch(response.body.toString(), /<div id="root">/i);
});

test('the existing avatar URL negotiates WebP or a resized JPEG, not the original upload', async () => {
  const modern = await get(portraitUrl, { Accept: 'image/webp,image/*;q=0.8' });
  const jpeg = await get(portraitUrl, { Accept: 'image/webp;q=0,image/*' });
  const unknown = await get(portraitUrl, { Accept: '*/*' });
  assert.equal(modern.status, 200);
  assert.equal(jpeg.status, 200);
  assert.equal(modern.headers['content-type'], 'image/webp');
  assert.equal(jpeg.headers['content-type'], 'image/jpeg');
  for (const result of [modern, jpeg, unknown]) assert.match(result.headers.vary, /\bAccept\b/i);
  assert.deepEqual(unknown.body, jpeg.body);
  assert.notEqual(modern.headers.etag, jpeg.headers.etag);
  const publicDir = resolve(__dirname, '../public/assets/portraits');
  for (const name of readdirSync(publicDir).filter(file => file.endsWith('.jpg'))) {
    const path = resolve(dist, 'assets/portraits', name);
    assert.equal(readFileSync(path).readUInt16BE(0), 0xffd8, name);
    const webp = readFileSync(path.replace(/\.jpg$/, '.webp'));
    assert.equal(webp.toString('ascii', 0, 4), 'RIFF', name);
    assert.equal(webp.toString('ascii', 8, 12), 'WEBP', name);
  }
  assert.ok(modern.body.length < 30_000);
  assert.ok(jpeg.body.length < 30_000);
});

test('previously uncovered leaders receive credited photos that the production build serves', async () => {
  const { resolveLeaderPortrait } = await import('../src/db/leaderPortraits.ts');
  const names = [
    'Albert Bourla', 'Alex Karp', 'Alexandr Wang', 'Aravind Srinivas', 'Bill Ackman',
    'Brian Armstrong', 'Charlie Munger', 'Jeff Bezos', 'Jennifer Doudna', 'Joe Dominguez',
    'Ken Griffin', 'Larry Culp', 'Marc Andreessen', 'Michael Saylor', 'Palmer Luckey',
    'Peter Thiel', 'Rodney Brooks', 'Roland Busch',
  ];
  const sharp = require('sharp');
  for (const name of names) {
    const { url, credit } = resolveLeaderPortrait(name, null);
    assert.match(url ?? '', /^\/assets\/portraits\/[a-z0-9-]+\.jpg$/, name);
    assert.equal(credit?.kind, 'photo', name);
    assert.ok(credit.author && credit.license && credit.url.startsWith('https://'), name);
    for (const format of ['webp', 'jpeg']) {
      const response = await get(url, { Accept: `image/${format}` });
      assert.equal(response.status, 200, `${name}: ${url}`);
      assert.equal(response.headers['content-type'], `image/${format}`, name);
      const { info } = await sharp(response.body).raw().toBuffer({ resolveWithObject: true });
      assert.ok(info.width >= 128 && info.width <= 256, `${name}: ${info.width}px wide`);
      assert.ok(info.height >= 128 && info.height <= 256, `${name}: ${info.height}px tall`);
    }
  }
});

test('a bundled photo does not replace an administrator-set avatar or undo an explicit removal', async () => {
  const { resolveLeaderPortrait } = await import('../src/db/leaderPortraits.ts');
  const customUrl = 'https://example.com/admin-avatar.jpg';
  assert.deepEqual(resolveLeaderPortrait('Jeff Bezos', customUrl), { url: customUrl, credit: null });
  assert.deepEqual(resolveLeaderPortrait('Jeff Bezos', ''), { url: null, credit: null });
});

test('the production build still serves existing unbundled source image URLs', async () => {
  const path = '/src/assets/images/kristalina_georgieva_portrait_1796139636650.jpg';
  const response = await get(path, { Accept: 'image/webp,image/*' });
  assert.equal(response.status, 200);
  assert.equal(response.headers['content-type'], 'image/jpeg');
  assert.deepEqual(response.body, readFileSync(resolve(__dirname, '..', `.${path}`)));
});

test('a portrait URL resolved from a legacy database row serves optimized JPEG and WebP', async () => {
  const { resolveLeaderPortrait } = await import('../src/db/leaderPortraits.ts');
  const storedUrl = '/src/assets/images/kristalina_georgieva_portrait_1796139636650.jpg';
  const { url } = resolveLeaderPortrait('Kristalina Georgieva', storedUrl);
  assert.ok(url);
  const original = readFileSync(resolve(__dirname, '..', `.${storedUrl}`));
  for (const format of ['jpeg', 'webp']) {
    const response = await get(url, { Accept: `image/${format}` });
    assert.equal(response.status, 200, `production must serve ${url}`);
    assert.equal(response.headers['content-type'], `image/${format}`);
    assert.match(response.headers.vary, /\bAccept\b/i);
    assert.ok(response.body.length > 0 && response.body.length < original.length / 10);
  }
});

test('an empty legacy portrait uses its existing illustration rather than an empty response', async () => {
  const { resolveLeaderPortrait } = await import('../src/db/leaderPortraits.ts');
  const storedUrl = '/src/assets/images/vitalik_buterin_portrait_1796139639805.jpg';
  const { url } = resolveLeaderPortrait('Vitalik Buterin', storedUrl);
  assert.ok(url);
  const illustration = '/assets/portraits/vitalik-buterin-illustration.jpg';
  for (const format of ['jpeg', 'webp']) {
    const headers = { Accept: `image/${format}` };
    const [actual, fallback] = await Promise.all([get(url, headers), get(illustration, headers)]);
    assert.equal(actual.status, 200);
    assert.equal(actual.headers['content-type'], `image/${format}`);
    assert.ok(actual.body.length > 0);
    assert.deepEqual(actual.body, fallback.body);
  }
  const old = await get(storedUrl);
  assert.equal(old.status, 200);
  assert.deepEqual(old.body, (await get(illustration)).body);
});

test('JSON delivery also honors a rejected gzip encoding', async () => {
  const plain = await get('/api/prompts-spec', { 'Accept-Encoding': 'gzip;q=0' });
  const compressed = await get('/api/prompts-spec', { 'Accept-Encoding': 'gzip' });
  assert.equal(plain.headers['content-encoding'], undefined);
  assert.equal(compressed.headers['content-encoding'], 'gzip');
  assert.match(plain.headers.vary, /Accept-Encoding/i);
  assert.deepEqual(plain.body, gunzipSync(compressed.body));
});

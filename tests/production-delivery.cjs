// Run after the production build: node --test tests/production-delivery.cjs
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { readFileSync, readdirSync } = require('node:fs');
const { request } = require('node:http');
const { resolve } = require('node:path');
const { gunzipSync } = require('node:zlib');
const { after, before, test } = require('node:test');
const express = require('express');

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

function get(path, headers = {}, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port: server.address().port, path, headers, method }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('error', reject);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}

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

import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import test from 'node:test';
import express from 'express';
import { createPool } from '../src/db/index.ts';
import { getGeminiClient } from '../src/lib/gemini.ts';

const leaderId = '00000000-0000-4000-8000-000000000001';
const rawId = '00000000-0000-4000-8000-000000000002';
const viewpointId = '00000000-0000-4000-8000-000000000003';
const date = '2026-12-07T00:00:00.000Z';
const quote = 'Grid interconnection is the biggest bottleneck for new data centers.';
const summary = '电网接入是数据中心的主要瓶颈';

test('the clipper validates and reserves quota first, then saves text even if embeddings cannot be reserved', async t => {
  Object.assign(process.env, {
    NODE_ENV: 'production', HOST: '127.0.0.1', PORT: '0', DOTENV_CONFIG_PATH: '/dev/null',
    AUTH_SESSION_SECRET: 'fixture-only-session-for-clipper-routing-test',
    GEMINI_API_KEY: 'fixture-gemini-key', GOOGLE_GENAI_USE_VERTEXAI: 'false',
    ADMIN_PASSCODE: 'fixture-clipper-passcode', AI_MEMBER_DAILY_UNITS: '1', AI_INSTANCE_DAILY_UNITS: '10',
  });
  const pool = createPool();
  const person = [leaderId, 'Fixture Leader', null, 'Researcher', 'Lab', '科技', 'FL', 'blue', null, null, [], [], null, date];
  let inserted = false;
  const dbQuery = t.mock.method(pool, 'query', async ({ text }: { text: string }, args: unknown[] = []) => {
    // Fixture at the driver boundary: keep the actual Drizzle transaction, row mapping and ingestion code.
    if (text.startsWith('select "id" from "leaders" limit')) return { rows: [[leaderId]] };
    if (text.includes(' from "leaders" order by ')) return { rows: [person] };
    if (text.startsWith('insert into "raw_contents"') && args.includes(quote)) {
      return { rows: [[rawId, leaderId, 'manual', args[2], args[3], quote, date, 'processed', args[7], date]] };
    }
    if (text.startsWith('insert into "atomic_viewpoints"') && args.includes(quote)) {
      inserted = true;
      return { rows: [[viewpointId]] };
    }
    if (text.includes(' from "atomic_viewpoints" inner join "leaders"') && args.includes(viewpointId) && inserted) {
      return { rows: [[
        viewpointId, leaderId, rawId, summary, quote, null, null, null, null, 'judgment', '能源', 'none', null,
        '并网周期影响扩建', 'pending', null, null, null, null, false, false, null, date, date,
        leaderId, 'Fixture Leader', null, 'Researcher', 'Lab', 'FL', 'blue', null, null,
        rawId, 'manual', 'https://example.com/interview', 'Fixture interview', quote,
      ]] };
    }
    // Other seed/status/lookup operations start from an empty fixture.
    return { rows: [] };
  });
  const dbEntry = t.mock.method(pool, 'connect', async () => ({ query: dbQuery, release() {} }));
  const models = getGeminiClient().models;
  const extract = t.mock.method(models, 'generateContent', async () => ({ text: JSON.stringify({ is_noise: false, viewpoints: [{
    summary, evidence_quote: quote, viewpoint_type: 'judgment', domain_tag: '能源', time_horizon: 'none', reasoning_premise: '并网周期影响扩建',
  }] }) }));
  const embed = t.mock.method(models, 'embedContent', async () => ({ embeddings: [{ values: [0.5] }] }));
  const listen = express.application.listen;
  let server!: Server;
  t.mock.method(express.application, 'listen', function (this: express.Application, ...args: unknown[]) {
    // Boot the real HTTP routes but skip the on-listen scheduler and DB warm-up.
    server = Reflect.apply(listen, this, args.slice(0, -1));
    return server;
  });
  await import('../server.ts');
  t.after(() => new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve())));
  if (!server.listening) await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const login = await fetch(`${base}/api/admin/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: 'fixture-clipper-passcode' }),
  });
  assert.equal(login.status, 200);
  const { token } = await login.json();
  const ingest = (input: { rawText?: string; sourceUrl?: string }) => fetch(`${base}/api/clipper/ingest`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ leaderId, ...input }),
  });
  assert.equal((await ingest({ sourceUrl: 'not a published URL' })).status, 400);
  const result = await ingest({ sourceUrl: 'https://example.com/interview' });
  assert.equal(result.status, 429);
  assert.match(result.headers.get('cache-control') ?? '', /no-store/);
  assert.match((await result.json()).error, /额度/);
  assert.equal(dbEntry.mock.callCount(), 0);
  assert.equal(dbQuery.mock.callCount(), 0);
  assert.equal(extract.mock.callCount(), 0);

  // The rejected links cost nothing. Text uses the one remaining unit and publishes without a vector.
  const accepted = await ingest({ rawText: quote, sourceUrl: 'https://example.com/interview' });
  const saved = await accepted.json();
  assert.equal(accepted.status, 201, JSON.stringify(saved));
  assert.equal(saved.rawContentId, rawId);
  assert.deepEqual(saved.viewpoints.map((vp: { evidenceQuote: string }) => vp.evidenceQuote), [quote]);
  assert.equal(extract.mock.callCount(), 1);
  assert.equal(embed.mock.callCount(), 0);
  const databaseCalls = dbQuery.mock.callCount();
  assert.equal((await ingest({ rawText: 'This is a different transcript.' })).status, 429);
  assert.equal(dbQuery.mock.callCount(), databaseCalls);
  assert.equal(extract.mock.callCount(), 1);
});

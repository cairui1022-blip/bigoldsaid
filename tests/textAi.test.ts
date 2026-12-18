import assert from 'node:assert/strict';
import { Resolver } from 'node:dns/promises';
import { EventEmitter } from 'node:events';
import https from 'node:https';
import test, { type TestContext } from 'node:test';
import type { GenerateContentParameters } from '@google/genai';
import { createPool } from '../src/db/index.ts';
import { generateDeepSeekContent, getDeepSeekApiKey, saveDeepSeekApiKey } from '../src/lib/deepseek.ts';
import { discoverLeaderPublicVoicesWithSearch, fetchContentFromUrlWithAi, getGeminiClient, hasTextAi } from '../src/lib/gemini.ts';
import { createHarness } from './autoCrawlHarness.ts';

const page = 'https://example.com/interview';
const deepSeekText = 'This is the original transcript returned by DeepSeek.';

function env(t: TestContext, name: string, value?: string) {
  const old = process.env[name];
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
  t.after(() => {
    if (old === undefined) delete process.env[name];
    else process.env[name] = old;
  });
}

async function fixture(t: TestContext, gemini = false) {
  env(t, 'AUTH_SESSION_SECRET', 'only-for-unit-testing-not-a-real-session-secret');
  env(t, 'GEMINI_API_KEY', gemini ? 'test-gemini-key-not-real' : undefined);
  env(t, 'GOOGLE_API_KEY');
  env(t, 'GOOGLE_GENAI_USE_VERTEXAI');
  const state = { stored: null as string | null, reads: 0, failRead: false, readGate: null as Promise<void> | null, onRead: undefined as (() => void) | undefined };
  t.mock.method(createPool(), 'query', async (query: { text: string }, args: unknown[]) => {
    assert.equal(args[0], 'deepseek_api_key');
    if (query.text.startsWith('select ')) {
      state.reads++;
      if (state.failRead) throw new Error('internal settings database error');
      const snapshot = state.stored;
      state.onRead?.();
      await state.readGate;
      return { rows: snapshot ? [[snapshot]] : [] };
    }
    if (query.text.startsWith('insert ')) {
      state.stored = String(args[1]);
      return { rows: [] };
    }
    if (query.text.startsWith('delete ')) {
      state.stored = null;
      return { rows: [] };
    }
    throw new Error('Unexpected settings query');
  });
  let calls = 0;
  const provider = t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, 'https://api.deepseek.com/models');
    return Response.json({ data: [{ id: 'deepseek-flash' }] });
  });
  await saveDeepSeekApiKey(null);
  return { state, chat(respond: (attempt: number, options: RequestInit) => Response | Promise<Response>, tool: string | (string | undefined)[] = 'deepseek_read_url') {
    provider.mock.mockImplementation(async (url: Parameters<typeof fetch>[0], options?: RequestInit) => {
      assert.equal(typeof url, 'string');
      if (String(url).endsWith('/models')) return Response.json({ data: [{ id: 'deepseek-flash' }] });
      assert.equal(url, 'https://api.deepseek.com/chat/completions');
      assert.equal(JSON.parse(String(options?.body)).tools?.[0]?.type, typeof tool === 'string' ? tool : tool[calls]);
      return respond(++calls, options ?? {});
    });
    return () => calls;
  } };
}

const discoveryInput = {
  leaderName: 'Fixture Leader', company: 'Fixture Lab', title: 'Researcher',
  today: '2026-12-07', lookbackDays: 1, domainTags: ['能源'],
};

function discoveryResponse(text: string, searchStatus?: 'completed' | 'failed') {
  return Response.json({ choices: [{ finish_reason: 'stop', message: { content: text,
    ...(searchStatus && { server_tool_calls: [{ index: 0, calls: [{ index: 0, id: 'fixture-web-search',
      status: searchStatus, type: 'deepseek_web_search', kind: 'search', action: { type: 'search', queries: ['fixture leader'] },
      ...(searchStatus === 'completed' ? { sources: [] } : { error: { code: 'fixture-error' } }),
    }] }] }),
  } }] });
}

function verifiedRead() {
  return Response.json({ choices: [{ finish_reason: 'stop', message: {
    content: deepSeekText,
    server_tool_calls: [{ calls: [{ status: 'completed', type: 'deepseek_read_url', page: { url: page, title: 'Interview' } }] }],
  } }] });
}

function geminiTranscript(t: TestContext, retrievedUrl: string | null = page) {
  return t.mock.method(getGeminiClient().models, 'generateContent', async (params: GenerateContentParameters) => {
    assert.equal(typeof params.contents, 'string');
    assert.ok(String(params.contents).endsWith(page));
    assert.deepEqual(params.config?.tools, [{ urlContext: {} }]);
    return {
      text: 'This transcript was returned by the configured Gemini fallback.',
      candidates: [{ urlContextMetadata: { urlMetadata: [{
        retrievedUrl: retrievedUrl ?? page,
        urlRetrievalStatus: retrievedUrl ? 'URL_RETRIEVAL_STATUS_SUCCESS' : 'URL_RETRIEVAL_STATUS_ERROR',
      }] } }],
    };
  });
}

test('DeepSeek web search preserves authoritative source snippets for exact candidate binding', async t => {
  const f = await fixture(t);
  await saveDeepSeekApiKey('fake-provider-key');
  f.chat(() => Response.json({ choices: [{ finish_reason: 'stop', message: { content: 'Sources found.', server_tool_calls: [{
    calls: [{
      status: 'completed', type: 'deepseek_web_search', action: { type: 'search' },
      sources: [{ url: 'https://example.com/report', title: 'Market report', site_name: 'Example', snippet: 'Avery said the outlook improved.', published_at: '2026-12-17T08:00:00+08:00' }],
    }],
  }] } }] }), 'deepseek_web_search');
  const key = await getDeepSeekApiKey();
  assert.ok(key);
  const response = await generateDeepSeekContent(key, {
    contents: 'Search public reporting.', config: { tools: [{ googleSearch: {} }] },
  }, 5_000);
  assert.equal(response.webSearchCompleted, true);
  assert.deepEqual(response.webSearchSources, [{
    url: 'https://example.com/report', title: 'Market report', siteName: 'Example',
    snippet: 'Avery said the outlook improved.', publishedAt: '2026-12-17T08:00:00+08:00',
  }]);
});

test('retries a rate-limited DeepSeek read instead of dropping the request', async t => {
  const f = await fixture(t);
  await saveDeepSeekApiKey('fake-provider-key');
  const calls = f.chat(n => n === 1 ? Response.json({}, { status: 429 }) : verifiedRead());
  assert.equal(await fetchContentFromUrlWithAi(page), deepSeekText);
  assert.equal(calls(), 2);
});

test('two upstream failures fall back to Gemini and keep the requested URL tool', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  const calls = f.chat(() => Response.json({}, { status: 503 }));
  const fallback = geminiTranscript(t);
  assert.match(await fetchContentFromUrlWithAi(page), /Gemini fallback/);
  assert.equal(calls(), 2);
  assert.equal(fallback.mock.callCount(), 1);
});

test('an invalid upstream key goes straight to the configured fallback', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  const calls = f.chat(() => Response.json({}, { status: 401 }));
  geminiTranscript(t);
  assert.match(await fetchContentFromUrlWithAi(page), /Gemini fallback/);
  assert.equal(calls(), 1);
});

test('a removed DeepSeek key is not sent again by a pending retry', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  const calls = f.chat(async attempt => {
    if (attempt !== 1) return verifiedRead();
    await saveDeepSeekApiKey(null);
    return Response.json({}, { status: 503 });
  });
  geminiTranscript(t);
  assert.match(await fetchContentFromUrlWithAi(page), /Gemini fallback/);
  assert.equal(calls(), 1);
});

test('blank or malformed discovery output falls back to a usable Gemini result', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  const calls = f.chat(attempt => discoveryResponse(attempt === 1 ? '  ' : 'not a search result'), 'deepseek_web_search');
  const generate = t.mock.method(getGeminiClient().models, 'generateContent', async () => ({
    text: '[]',
    candidates: [{ groundingMetadata: { groundingChunks: [{ web: { uri: page, title: 'Search was completed' } }] } }],
  }));
  for (let request = 0; request < 2; request++) {
    const result = await discoverLeaderPublicVoicesWithSearch(discoveryInput);
    assert.deepEqual(result, { items: [], groundingSources: [{ uri: page, title: 'Search was completed' }] });
  }
  assert.equal(calls(), 2, 'do not retry malformed results with the same provider');
  assert.equal(generate.mock.callCount(), 2);
});

test('one grounded search requests targeted X permalinks and first-party sources for a known handle', async t => {
  const f = await fixture(t);
  await saveDeepSeekApiKey('fake-provider-key');
  const calls = f.chat((_n, options) => {
    const prompt = JSON.parse(String(options.body)).messages.map((message: { content: string }) => message.content).join('\n');
    assert.match(prompt, /site:x\.com\/Fixture_1\/status/i);
    assert.match(prompt, /site:twitter\.com\/Fixture_1\/status/i);
    assert.match(prompt, /优先.*官网.*逐字稿/);
    assert.match(prompt, /2026-11-30 至 2026-12-07/);
    assert.match(prompt, /主页.*不.*原帖/);
    return discoveryResponse('[]', 'completed');
  }, 'deepseek_web_search');
  await discoverLeaderPublicVoicesWithSearch({ ...discoveryInput, xHandle: ' @Fixture_1 ', lookbackDays: 8 });
  assert.equal(calls(), 1);
});

test('missing or invalid X handle does not create an account-targeted query', async t => {
  const f = await fixture(t);
  await saveDeepSeekApiKey('fake-provider-key');
  const injected = 'bad/handle?fixture';
  const calls = f.chat((_n, options) => {
    const body = String(options.body);
    assert.ok(!body.includes(injected));
    assert.doesNotMatch(body, /site:(?:x|twitter)\.com\//);
    return discoveryResponse('[]', 'completed');
  }, 'deepseek_web_search');
  for (const xHandle of [undefined, injected]) await discoverLeaderPublicVoicesWithSearch({ ...discoveryInput, xHandle });
  assert.equal(calls(), 2);
});

test('search results with missing or malformed date hints remain available for source verification', async t => {
  const f = await fixture(t);
  await saveDeepSeekApiKey('fake-provider-key');
  const record = {
    sourceTitle: 'Interview', sourceUrl: page, summary: 'Capacity is expected to double.',
    evidenceQuote: 'We expect capacity to double.', timeHorizon: '1m', targetYear: null,
  };
  f.chat(() => discoveryResponse(JSON.stringify([
    { ...record, publishedAt: null }, { ...record, publishedAt: '2026-02-30' },
  ]), 'completed'), 'deepseek_web_search');
  const { items } = await discoverLeaderPublicVoicesWithSearch(discoveryInput);
  assert.deepEqual(items.map(item => [item.publishedAt, item.timeHorizon, item.targetYear]), [
    ['', '1m', null], ['', '1m', null],
  ]);
});

test('people discovery supplements a search-result URL with the grounded, dated publisher’s actual attributed words', async t => {
  const f = await fixture(t);
  await saveDeepSeekApiKey('fake-provider-key');
  const quote = 'We expect capacity to double before the end of next year.';
  const shell = 'https://www.google.com/search?q=fixture';
  const draft = { sourceTitle: 'Search overview', sourceUrl: shell, summary: 'Old search summary without a real quote.', evidenceQuote: 'An unverified rewrite about capacity.' };
  const reads: string[] = [];
  t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
  t.mock.method(https, 'get', (url: URL, _options: object, receive: (response: EventEmitter) => void) => {
    reads.push(url.href);
    assert.equal(url.href, page);
    const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
    receive(response);
    queueMicrotask(() => {
      response.emit('data', Buffer.from(`<html><head><meta property="article:published_time" content="2026-12-07"><title>Original interview</title></head><body><article><p>Fixture Leader said, “${quote}”</p></article></body></html>`));
      response.emit('end');
    });
    return new EventEmitter();
  });
  const calls = f.chat((attempt, request) => {
    if (attempt === 1) return Response.json({ choices: [{ finish_reason: 'stop', message: {
      content: JSON.stringify([draft]), server_tool_calls: [{ calls: [{ status: 'completed', type: 'deepseek_web_search', action: { type: 'search' },
        sources: [{ url: shell, title: draft.sourceTitle }, { url: page, title: 'Original interview' }] }] }],
    } }] });
    assert.ok(String(request.body).includes(quote));
    return discoveryResponse(JSON.stringify([{ ...draft, sourceIndex: 0, evidenceQuote: quote },
      { ...draft, sourceIndex: 0, evidenceQuote: 'An invented market prediction.' },
      { ...draft, sourceIndex: 999, evidenceQuote: quote }]));
  }, ['deepseek_web_search', undefined]);
  const { items } = await discoverLeaderPublicVoicesWithSearch(discoveryInput);
  assert.equal(calls(), 2);
  assert.deepEqual(reads, [page]);
  assert.equal(items[0].sourceUrl, page, 'the search model cannot choose an arbitrary URL');
  assert.equal(items[0].publishedAt, '2026-12-07');
  assert.equal(items[0].evidenceQuote, quote);
  assert.ok(!items.some(item => item.evidenceQuote === 'An invented market prediction.'));
});

test('an empty DeepSeek result requires a completed web search, but not a source URL', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  f.chat(attempt => discoveryResponse('[]', attempt === 1 ? undefined : attempt === 2 ? 'failed' : 'completed'), 'deepseek_web_search');
  const fallback = t.mock.method(getGeminiClient().models, 'generateContent', async () => ({
    text: '[]', candidates: [{ groundingMetadata: { webSearchQueries: ['fixture leader recent statements'] } }],
  }));
  for (let expectedFallbacks = 1; expectedFallbacks <= 2; expectedFallbacks++) {
    assert.deepEqual(await discoverLeaderPublicVoicesWithSearch(discoveryInput), { items: [], groundingSources: [] });
    assert.equal(fallback.mock.callCount(), expectedFallbacks);
  }
  assert.deepEqual(await discoverLeaderPublicVoicesWithSearch(discoveryInput), { items: [], groundingSources: [] });
  assert.equal(fallback.mock.callCount(), 2, 'a completed search can have zero sources');
});

test('a server-side search yielding only malformed candidates fails over instead of reporting zero hits', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  f.chat(() => discoveryResponse('[{}]', 'completed'), 'deepseek_web_search');
  const fallback = t.mock.method(getGeminiClient().models, 'generateContent', async () => ({
    text: '[]', candidates: [{ groundingMetadata: { webSearchQueries: ['fixture leader recent statements'] } }],
  }));
  assert.equal((await discoverLeaderPublicVoicesWithSearch(discoveryInput)).items.length, 0);
  assert.equal(fallback.mock.callCount(), 1);
});

test('an ungrounded Gemini answer does not consume the scheduled daily slot', async t => {
  await fixture(t, true);
  let searchExecuted = false;
  t.mock.method(getGeminiClient().models, 'generateContent', async () => ({
    text: '[]', candidates: searchExecuted ? [{ groundingMetadata: { webSearchQueries: ['fixture leader'] } }] : [{}],
  }));
  const harness = createHarness({ search: params => discoverLeaderPublicVoicesWithSearch({ ...discoveryInput, ...params }) });
  await harness.tick();
  await harness.settle();
  assert.equal(harness.run().status, 'failed');
  assert.equal(harness.run().leadersScanned, 0);
  assert.equal(harness.config().lastScheduledDate, undefined);
  searchExecuted = true;
  await harness.tick('2026-12-07T00:20:00Z');
  await harness.settle();
  assert.equal(harness.run(1).status, 'completed');
  assert.equal(harness.run(1).retryOfRunId, harness.run().id);
});

test('blank responses from both providers leave the scheduled crawl free to retry that day', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  let outage = true;
  f.chat(() => discoveryResponse(outage ? '' : '[]', outage ? undefined : 'completed'), 'deepseek_web_search');
  const generate = t.mock.method(getGeminiClient().models, 'generateContent', async () => ({ text: '' }));
  const harness = createHarness({ search: params => discoverLeaderPublicVoicesWithSearch({ ...discoveryInput, ...params }) });
  await harness.tick();
  await harness.settle();
  assert.equal(harness.run().status, 'failed');
  assert.equal(harness.run().leadersScanned, 0);
  assert.equal(generate.mock.callCount(), 1);
  outage = false;
  await harness.tick('2026-12-07T00:20:00Z');
  await harness.settle();
  assert.equal(harness.run(1).status, 'completed', 'an explicit empty search result is a valid scan');
  assert.equal(harness.run(1).leadersScanned, 1);
  assert.equal(generate.mock.callCount(), 1, 'a valid empty result from DeepSeek needs no fallback');
});

test('retries a DeepSeek connection failure, but not an invalid request', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  const calls = f.chat(n => {
    if (n === 1) throw new TypeError('fetch failed');
    return Response.json({}, { status: 400 });
  });
  geminiTranscript(t);
  assert.match(await fetchContentFromUrlWithAi(page), /Gemini fallback/);
  assert.equal(calls(), 2);
});

test('a timed-out primary attempt can retry without consuming the time reserved for Gemini', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  let now = 1000;
  let attemptTimeout = 0;
  let signal: AbortController;
  t.mock.method(performance, 'now', () => now);
  t.mock.method(AbortSignal, 'timeout', (ms: number) => {
    attemptTimeout = ms;
    signal = new AbortController();
    return signal.signal;
  });
  const calls = f.chat(n => {
    assert.ok(attemptTimeout > 0 && attemptTimeout < 35_000);
    now += attemptTimeout;
    if (n === 1) {
      signal.abort();
      throw signal.signal.reason;
    }
    return Response.json({}, { status: 503 });
  });
  const fallback = geminiTranscript(t);
  assert.match(await fetchContentFromUrlWithAi(page), /Gemini fallback/);
  assert.equal(calls(), 2);
  const [{ arguments: [params] }] = fallback.mock.calls;
  const geminiTimeout = params.config?.httpOptions?.timeout ?? 0;
  assert.ok(geminiTimeout > 0 && geminiTimeout <= 36000 - now);
});

test('Gemini fallback does not return text if the URL tool could not read the original page', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  f.chat(() => Response.json({}, { status: 401 }));
  geminiTranscript(t, null);
  assert.equal(await fetchContentFromUrlWithAi(page), '');
});

test('successful retrieval of an unrelated URL is not treated as reading the requested transcript', async t => {
  await fixture(t, true);
  geminiTranscript(t, 'https://example.com/another-interview');
  assert.equal(await fetchContentFromUrlWithAi(page), '');
});

test('DeepSeek output without a completed URL read is never treated as source text', async t => {
  const f = await fixture(t, true);
  await saveDeepSeekApiKey('fake-provider-key');
  f.chat(() => Response.json({ choices: [{ finish_reason: 'stop', message: { content: deepSeekText } }] }));
  const fallback = geminiTranscript(t);
  assert.equal(await fetchContentFromUrlWithAi(page), '');
  assert.equal(fallback.mock.callCount(), 0);
});

test('an invalid upstream key is not retried without a fallback', async t => {
  const f = await fixture(t);
  await saveDeepSeekApiKey('fake-provider-key');
  const calls = f.chat(() => Response.json({}, { status: 401 }));
  await assert.rejects(fetchContentFromUrlWithAi(page), { code: 'AUTH_ERROR' });
  assert.equal(calls(), 1);
});

test('a damaged stored key makes the availability check false, while settings can report the reason', async t => {
  const { state } = await fixture(t);
  state.stored = 'encrypted-with-old-secret';
  assert.equal(await hasTextAi(), false);
  await assert.rejects(getDeepSeekApiKey(), { code: 'AUTH_ERROR' });
  await assert.rejects(fetchContentFromUrlWithAi(page), { code: 'AUTH_ERROR' });
});

test('a settings database read failure does not block Gemini', async t => {
  const { state } = await fixture(t, true);
  state.failRead = true;
  geminiTranscript(t);
  assert.equal(await hasTextAi(), true);
  assert.match(await fetchContentFromUrlWithAi(page), /Gemini fallback/);
});

test('an unreadable stored key does not prevent a working Gemini request', async t => {
  const { state } = await fixture(t, true);
  state.stored = 'encrypted-with-old-secret';
  geminiTranscript(t);
  assert.equal(await hasTextAi(), true);
  assert.match(await fetchContentFromUrlWithAi(page), /Gemini fallback/);
});

test('a settings database read failure is not cached and does not break the status check', async t => {
  const { state } = await fixture(t);
  state.failRead = true;
  assert.equal(await hasTextAi(), false);
  await assert.rejects(getDeepSeekApiKey(), { message: '暂时无法读取 DeepSeek 配置，请稍后重试。' });
  state.failRead = false;
  assert.equal(await getDeepSeekApiKey(), null);
  assert.equal(state.reads, 3);
});

test('coalesces cache misses and sees another instance’s update after the TTL', async t => {
  const { state } = await fixture(t);
  let now = 1_000;
  t.mock.method(performance, 'now', () => now);
  await saveDeepSeekApiKey('fake-first-key');
  assert.notEqual(state.stored, 'fake-first-key');
  assert.deepEqual(await Promise.all([getDeepSeekApiKey(), getDeepSeekApiKey()]), ['fake-first-key', 'fake-first-key']);
  assert.equal(state.reads, 1);
  state.stored = null;
  assert.equal(await getDeepSeekApiKey(), 'fake-first-key');
  now += 31_000;
  assert.equal(await getDeepSeekApiKey(), null);
  assert.equal(await getDeepSeekApiKey(), null);
  assert.equal(state.reads, 2);
});

test('saving and removing a key invalidate positive and negative cached reads immediately', async t => {
  await fixture(t);
  assert.equal(await getDeepSeekApiKey(), null);
  await saveDeepSeekApiKey('fake-first-key');
  assert.equal(await getDeepSeekApiKey(), 'fake-first-key');
  await saveDeepSeekApiKey('fake-replacement-key');
  assert.equal(await getDeepSeekApiKey(), 'fake-replacement-key');
  await saveDeepSeekApiKey(null);
  assert.equal(await getDeepSeekApiKey(), null);
});

test('an in-flight lookup cannot restore a key removed while that lookup was pending', async t => {
  const { state } = await fixture(t);
  await saveDeepSeekApiKey('fake-first-key');
  let unblock!: () => void;
  state.readGate = new Promise<void>(resolve => { unblock = resolve; });
  const started = new Promise<void>(resolve => { state.onRead = resolve; });
  const pending = getDeepSeekApiKey();
  await started;
  assert.equal(state.reads, 1);
  await saveDeepSeekApiKey(null);
  state.readGate = null;
  unblock();
  assert.equal(await pending, null);
  assert.equal(await getDeepSeekApiKey(), null);
});

test('a settings snapshot that arrives after the TTL cannot renew a remotely removed key', async t => {
  const { state } = await fixture(t);
  let now = 1_000;
  t.mock.method(Date, 'now', () => now);
  t.mock.method(performance, 'now', () => now);
  await saveDeepSeekApiKey('fake-removed-key');
  let unblock!: () => void;
  state.readGate = new Promise<void>(resolve => { unblock = resolve; });
  const started = new Promise<void>(resolve => { state.onRead = resolve; });
  const delayed = getDeepSeekApiKey();
  await started;
  state.stored = null; // Simulate another instance deleting the setting with no local invalidation signal.
  now += 31_000;
  state.readGate = null;
  const fresh = getDeepSeekApiKey();
  unblock();
  assert.deepEqual(await Promise.all([delayed, fresh]), [null, null]);
  assert.equal(state.reads, 2, 'an expired pending snapshot cannot keep newer requests tied to it');
  assert.equal(await getDeepSeekApiKey(), null);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import {
  discoverConnectedTopicCandidates, extractOpinionQuote, parseLabeledTranscript, parseXConnectorPayload,
} from '../src/lib/topicWatchConnectors.ts';
import { publicCrawlCitationUrl } from '../src/lib/sourceEvidence.ts';
import { discoverTopicCandidatesFromAllSources } from '../src/lib/topicWatchDiscoveryRouter.ts';

test('official podcast transcripts with voice labels are parsed without inventing speakers', () => {
  const vtt = `WEBVTT

1
00:00:00.000 --> 00:00:04.000
<v Alice>Bitcoin will reach 100,000 USD by December if ETF demand rises.

2
00:00:05.000 --> 00:00:08.000
<v Bob>I disagree with that forecast.`;
  assert.deepEqual(parseLabeledTranscript(vtt), [
    { speaker: 'Alice', text: 'Bitcoin will reach 100,000 USD by December if ETF demand rises.' },
    { speaker: 'Bob', text: 'I disagree with that forecast.' },
  ]);
  assert.deepEqual(parseLabeledTranscript('Alice: Bitcoin adoption depends on reliable custody.\n\nINTRO\n\nBob: I disagree.'), [
    { speaker: 'Alice', text: 'Bitcoin adoption depends on reliable custody.' },
    { speaker: 'Bob', text: 'I disagree.' },
  ]);
});

test('transcript and social quotes are selected from a matching complete statement', () => {
  const terms = ['bitcoin'];
  assert.equal(extractOpinionQuote('BITCOIN is still volatile. Other commentary follows.', terms), 'BITCOIN is still volatile.');
  assert.equal(extractOpinionQuote('Alice said, “Bitcoin will rise by December.”', terms), undefined,
    'a relayed quotation is not converted into the speaker’s own view');
  assert.equal(extractOpinionQuote('This paragraph is unrelated. No price opinion is stated.', terms), undefined);
});

test('X connector payload must match the cited status id and author shape', () => {
  const id = '1893144426282004601';
  assert.deepEqual(parseXConnectorPayload({
    status: { id, text: 'Bitcoin demand is broadening.', created_timestamp: 1_800_000_000,
      author: { name: 'Public Analyst', screen_name: 'PublicAnalyst' } },
  }, id), {
    screen: 'PublicAnalyst', name: 'Public Analyst', text: 'Bitcoin demand is broadening.', publishedAt: new Date(1_800_000_000_000),
  });
  assert.equal(parseXConnectorPayload({ status: { id: '20', text: 'Wrong post', author: { name: 'A', screen_name: 'a' } } }, id), null);
  assert.equal(parseXConnectorPayload({ status: { id, text: 'Bad author', author: { name: 'A', screen_name: 'not a handle' } } }, id), null);
});

test('vxtwitter top-level tweet payload is read without trusting a different status id', () => {
  assert.deepEqual(parseXConnectorPayload({
    tweetID: '20', tweetURL: 'https://twitter.com/jack/status/20', text: 'just setting up my twttr',
    date_epoch: 1_142_974_214, user_name: 'Jack Dorsey', user_screen_name: 'jack',
  }, '20'), {
    screen: 'jack', name: 'Jack Dorsey', text: 'just setting up my twttr', publishedAt: new Date(1_142_974_214_000),
  });
  assert.equal(parseXConnectorPayload({
    tweetID: '21', tweetURL: 'https://twitter.com/jack/status/21', text: 'Wrong post',
    date_epoch: 1_142_974_214, user_name: 'Jack Dorsey', user_screen_name: 'jack',
  }, '20'), null);
});

test('compressed public source bodies stay within the same decompressed size limit', async () => {
  const reader = await import('../src/lib/readPublicSource.ts') as unknown as {
    decodePublicResponse?: (body: Buffer, encoding: string, limit: number) => Buffer;
  };
  assert.equal(typeof reader.decodePublicResponse, 'function');
  const body = Buffer.from('WEBVTT\n\nAlice: Bitcoin demand is broadening.\n');
  const compressed = gzipSync(body);
  assert.equal(reader.decodePublicResponse!(compressed, 'gzip', body.length).toString('utf8'), body.toString('utf8'));
  assert.throws(() => reader.decodePublicResponse!(compressed, 'gzip', body.length - 1), /too large/iu);
  assert.throws(() => reader.decodePublicResponse!(body, 'zstd', body.length * 10), /encoding/iu);
});

test('Apple Podcasts episode identifiers survive citation URL sanitization', () => {
  assert.equal(publicCrawlCitationUrl('https://podcasts.apple.com/us/podcast/show/id1050462261?i=1000806095592&tracking=x')?.href,
    'https://podcasts.apple.com/us/podcast/show/id1050462261?i=1000806095592');
});

test('Apple transcript discovery turns a long Chinese topic into concise search terms', async () => {
  const originalFetch = globalThis.fetch;
  const requested: string[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    assert.equal(url.hostname, 'itunes.apple.com');
    assert.equal(url.pathname, '/search');
    requested.push(url.searchParams.get('term') ?? '');
    return new Response(JSON.stringify({ results: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  try {
    const result = await discoverConnectedTopicCandidates({
      query: '比特币的价格/发展预测', aliases: ['比特币价格 2026'], kind: 'transcript', from: '2026-12-16', to: '2026-12-16',
    });
    assert.equal(result.searched, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.ok(requested.length <= 4);
  assert.ok(requested.includes('比特币'));
  assert.ok(requested.includes('比特币价格'));
  assert.ok(!requested.includes('比特币的价格/发展预测'));
});

test('a zero-result dedicated source search may fall back only to discovery of supported public links', async () => {
  const originalFetch = globalThis.fetch;
  const priorProvider = process.env.TOPIC_WATCH_SEARCH_PROVIDER;
  delete process.env.TOPIC_WATCH_SEARCH_PROVIDER;
  globalThis.fetch = (async () => { throw new Error('test_network_disabled'); }) as typeof fetch;
  try {
    let aiCalls = 0;
    const result = await discoverTopicCandidatesFromAllSources({
      query: 'Bitcoin forecast', aliases: ['BTC'], kind: 'x', from: '2026-12-16', to: '2026-12-16',
    }, {
      connected: async () => ({ searched: true, candidates: [] }),
      ai: async () => {
        aiCalls++;
        return { searched: true as const, candidates: [
          { url: 'https://x.com/public/status/20', quote: 'Bitcoin demand is broadening now.', speaker: 'Public Analyst' },
          { url: 'https://example.org/not-a-post', quote: 'Bitcoin demand is broadening now.', speaker: 'Public Analyst' },
        ] };
      },
    });
    assert.equal(aiCalls, 1);
    assert.deepEqual(result.candidates.map(candidate => candidate.url), ['https://x.com/public/status/20']);
  } finally {
    globalThis.fetch = originalFetch;
    if (priorProvider === undefined) delete process.env.TOPIC_WATCH_SEARCH_PROVIDER;
    else process.env.TOPIC_WATCH_SEARCH_PROVIDER = priorProvider;
  }
});

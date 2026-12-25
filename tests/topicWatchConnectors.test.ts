import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import {
  discoverAgentReachSocialCandidates,
  discoverConnectedTopicCandidates, discoverFeedTopicCandidates, discoverLeaderFeedCandidates, extractOpinionQuote,
  parseLabeledTranscript, parseXConnectorPayload, readConnectedTopicSource,
} from '../src/lib/topicWatchConnectors.ts';
import { AgentReachError, buildAgentReachArgs, parseAgentReachEnvelope, type AgentReachInvoke } from '../src/lib/agentReachBridge.ts';
import { publicCrawlCitationUrl } from '../src/lib/sourceEvidence.ts';
import { discoverTopicCandidatesFromAllSources } from '../src/lib/topicWatchDiscoveryRouter.ts';

test('a leader feed scan only returns statements the feed itself attributes to that person', async () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Tech Daily</title>
    <item><title>Shopify chief on AI agents</title><link>https://tech.example.com/shopify-ai</link>
    <pubDate>2026-12-17 09:00:00 +0800</pubDate><description><![CDATA[
      <p>Tobi Lütke said the dominance of doom framing has made founders too defensive about building.</p>
      <p>Other founders attended, and Lütke was mentioned in passing.</p>]]></description></item>
    <item><title>Older piece</title><link>https://tech.example.com/older</link>
    <pubDate>2026-11-01 09:00:00 +0800</pubDate><description>Tobi Lütke said an old remark.</description></item>
  </channel></rss>`;
  const result = await discoverLeaderFeedCandidates(
    { leaderName: 'Tobi Lütke', leaderNameCn: null, from: '2026-12-16', to: '2026-12-17' },
    { fetch: async () => ({ body: xml, mime: 'application/rss+xml' }) },
  );
  assert.equal(result.searched, true);
  assert.deepEqual(result.candidates.map(item => [item.url, item.speaker, item.dateHint]), [[
    'https://tech.example.com/shopify-ai', 'Tobi Lütke', '2026-12-17',
  ]]);
});

test('RSS feeds turn dated, on-topic items into publisher candidates without inventing speakers', async () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Bitcoin Desk</title>
    <item><title>Bitcoin outlook: analysts debate the next range</title><link>https://feeds.example.com/bitcoin-outlook</link>
    <pubDate>2026-12-17 09:00:00 +0800</pubDate><description><![CDATA[
      <p>Bitcoin could hold above 100 while institutional demand grows, said Ari Vale, chief strategist at Northwind.</p>
      <p>Other commentary follows without a named view.</p>]]></description></item>
    <item><title>Unrelated chip news</title><link>https://feeds.example.com/chips</link>
    <pubDate>2026-12-17 10:00:00 +0800</pubDate><description>Nothing about the tracked subject.</description></item>
    <item><title>Old Bitcoin piece</title><link>https://feeds.example.com/old</link>
    <pubDate>2026-11-02 10:00:00 +0800</pubDate><description>Bitcoin could hold above 100 while institutional demand grows.</description></item>
  </channel></rss>`;
  const candidates = await discoverFeedTopicCandidates(
    { query: 'Bitcoin price', aliases: ['BTC'], kind: 'media', from: '2026-12-16', to: '2026-12-17' },
    { fetch: async () => ({ body: xml, mime: 'application/rss+xml' }) },
  );
  assert.equal(candidates.searched, true);
  assert.deepEqual(candidates.candidates.map(item => [item.url, item.speaker, item.dateHint]), [[
    'https://feeds.example.com/bitcoin-outlook', 'Ari Vale, chief strategist at Northwind', '2026-12-17',
  ]]);
});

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

test('the official X lookup rejects retweet metadata even if the returned text lacks an RT prefix', async t => {
  const saved = process.env.X_BEARER_TOKEN;
  process.env.X_BEARER_TOKEN = 'fixture-token';
  t.after(() => { if (saved === undefined) delete process.env.X_BEARER_TOKEN; else process.env.X_BEARER_TOKEN = saved; });
  const text = 'Bitcoin demand is broadening among institutional investors.';
  t.mock.method(globalThis, 'fetch', async (url: URL) => {
    if (url.hostname !== 'api.x.com') return Response.json({ tweet: { id: '12345', text, created_timestamp: 1_800_000_000,
      author: { name: 'Public Analyst', screen_name: 'publicanalyst' } } });
    return Response.json({ data: { id: '12345', text, author_id: '12', created_at: '2026-12-17T08:00:00Z',
      referenced_tweets: [{ type: 'retweeted', id: '43210' }] },
    includes: { users: [{ id: '12', name: 'Public Analyst', username: 'publicanalyst' }] } });
  });
  await assert.rejects(readConnectedTopicSource(new URL('https://x.com/publicanalyst/status/12345')), /unsupported_format/u);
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

test('official discovery queues only registered publisher links for original-source checking', async () => {
  const result = await discoverTopicCandidatesFromAllSources({
    query: 'Bitcoin financial stability', aliases: [], kind: 'official', from: '2026-12-15', to: '2026-12-17',
  }, { ai: async () => ({ searched: true, candidates: [
    { url: 'https://www.imf.org/en/Publications/fixture', quote: 'Digital assets need a clear regulatory perimeter.', speaker: 'International Monetary Fund' },
    { url: 'https://publisher.org/rewrites/imf', quote: 'Digital assets need a clear regulatory perimeter.', speaker: 'International Monetary Fund' },
  ] }), feeds: async () => ({ searched: true, candidates: [] }) });
  assert.deepEqual(result.candidates.map(candidate => candidate.url), ['https://www.imf.org/en/Publications/fixture']);
});

test('publisher feeds still supply media candidates when the model search is unavailable', async () => {
  const result = await discoverTopicCandidatesFromAllSources({
    query: 'Bitcoin price', aliases: ['BTC'], kind: 'media', from: '2026-12-16', to: '2026-12-17',
  }, {
    ai: async () => { throw new Error('search was rate limited'); },
    feeds: async () => ({ searched: true, candidates: [
      { url: 'https://www.ithome.com/0/000/000.htm', quote: 'Bitcoin could hold above 100 while institutional demand grows.', speaker: 'Ari Vale' },
    ] }),
  });
  assert.deepEqual(result.candidates.map(candidate => candidate.url), ['https://www.ithome.com/0/000/000.htm']);
});

test('first forum hits do not prevent discovery from other supported public discussions', async () => {
  const result = await discoverTopicCandidatesFromAllSources({
    query: 'Bitcoin adoption', aliases: ['BTC'], kind: 'social', from: '2026-12-15', to: '2026-12-17',
  }, {
    connected: async () => ({ searched: true, candidates: [
      { url: 'https://news.ycombinator.com/item?id=42', quote: 'Bitcoin was mentioned in passing by the author.', speaker: 'forum-a' },
    ] }),
    ai: async () => ({ searched: true, candidates: [
      { url: 'https://lemmy.world/comment/91', quote: 'Bitcoin adoption depends on ease of self-custody.', speaker: 'forum-b' },
      { url: 'https://publisher.org/rewrites/adoption', quote: 'Bitcoin adoption depends on ease of self-custody.', speaker: 'forum-b' },
    ] }),
  });
  assert.deepEqual(result.candidates.map(candidate => candidate.url), ['https://news.ycombinator.com/item?id=42', 'https://lemmy.world/comment/91']);
});

test('forum search keeps verified-read candidates when supplemental search fails, without doubling covered routes', async () => {
  const input = { query: 'Bitcoin adoption', aliases: [], kind: 'social' as const, from: '2026-12-15', to: '2026-12-17' };
  const candidates = [
    { url: 'https://news.ycombinator.com/item?id=42', quote: 'Bitcoin adoption depends on usable custody.', speaker: 'forum-a' },
    { url: 'https://lemmy.world/comment/91', quote: 'Custody is a barrier to broader Bitcoin adoption.', speaker: 'forum-b' },
  ];
  let aiCalls = 0;
  const ai = async () => { aiCalls++; throw new Error('supplemental search unavailable'); };
  for (const subset of [candidates.slice(0, 1), candidates]) {
    assert.deepEqual(await discoverTopicCandidatesFromAllSources(input, {
      connected: async () => ({ searched: true, candidates: subset }), ai,
    }), { searched: true, candidates: subset });
  }
  assert.equal(aiCalls, 1);
});

test('Agent-Reach platforms enter AI fallback only while the Agent-Reach switch is enabled', async () => {
  const priorEnabled = process.env.AGENT_REACH_ENABLED;
  const priorPython = process.env.AGENT_REACH_PYTHON;
  try {
    delete process.env.AGENT_REACH_ENABLED;
    delete process.env.AGENT_REACH_PYTHON;
    const candidates = [
      { url: 'https://github.com/acme/model/issues/42', quote: 'Bitcoin may rise this year.', speaker: 'Alice' },
      { url: 'https://news.ycombinator.com/item?id=42', quote: 'Bitcoin may rise this year.', speaker: 'Bob' },
    ];
    const disabled = await discoverTopicCandidatesFromAllSources({
      query: 'Bitcoin forecast', aliases: [], kind: 'social', from: '2026-12-17', to: '2026-12-17',
    }, {
      connected: async () => ({ searched: true, candidates: [] }),
      ai: async () => ({ searched: true as const, candidates }),
    });
    assert.deepEqual(disabled.candidates.map(candidate => candidate.url), ['https://news.ycombinator.com/item?id=42']);

    process.env.AGENT_REACH_ENABLED = '1';
    process.env.AGENT_REACH_PYTHON = '/usr/bin/python3';
    const enabled = await discoverTopicCandidatesFromAllSources({
      query: 'Bitcoin forecast', aliases: [], kind: 'social', from: '2026-12-17', to: '2026-12-17',
    }, {
      connected: async () => ({ searched: true, candidates: [] }),
      ai: async () => ({ searched: true as const, candidates }),
    });
    assert.deepEqual(enabled.candidates.map(candidate => candidate.url),
      ['https://github.com/acme/model/issues/42', 'https://news.ycombinator.com/item?id=42']);
  } finally {
    if (priorEnabled === undefined) delete process.env.AGENT_REACH_ENABLED;
    else process.env.AGENT_REACH_ENABLED = priorEnabled;
    if (priorPython === undefined) delete process.env.AGENT_REACH_PYTHON;
    else process.env.AGENT_REACH_PYTHON = priorPython;
  }
});

test('Agent-Reach bridge accepts only pinned public actions and maps structured failures', () => {
  assert.deepEqual(buildAgentReachArgs({
    channel: 'web', action: 'search', query: '  Bitcoin\n forecast  ', limit: 99, timeoutMs: 10_000,
  }), ['web', 'search', 'Bitcoin forecast', '--limit', '12', '--backend', 'exa', '--timeout', '9']);
  assert.deepEqual(buildAgentReachArgs({
    channel: 'github', action: 'read', target: 'https://github.com/acme/model/issues/42?token=secret#bad',
  }), ['github', 'read', 'https://github.com/acme/model/issues/42', '--backend', 'github-api', '--timeout', '19']);
  assert.throws(() => buildAgentReachArgs({
    channel: 'github', action: 'read', target: 'https://github.com/acme/model',
  }), AgentReachError);
  const parsed = parseAgentReachEnvelope(JSON.stringify({
    schema_version: 1, ok: true, channel: 'web', action: 'search', backend: 'exa', items: [
      { title: 'Candidate', url: 'https://github.com/acme/model/issues/42', hidden: 'drop me' },
    ], error: null,
  }), 'web', 'search');
  assert.deepEqual(parsed.items, [{ title: 'Candidate', url: 'https://github.com/acme/model/issues/42' }]);
  assert.throws(() => parseAgentReachEnvelope(JSON.stringify({
    schema_version: 1, ok: false, channel: 'web', action: 'search', items: [],
    error: { code: 'TIMEOUT', message: 'late' },
  }), 'web', 'search'), (error: unknown) => error instanceof AgentReachError && error.failure === 'timeout');
  assert.throws(() => parseAgentReachEnvelope(JSON.stringify({
    schema_version: 1, ok: true, channel: 'github', action: 'read', items: [],
  }), 'web', 'search'), AgentReachError);
});

test('Agent-Reach social discovery keeps only quotes present in the original GitHub and V2EX reads', async () => {
  const prior = process.env.AGENT_REACH_ENABLED;
  process.env.AGENT_REACH_ENABLED = '1';
  const calls: string[] = [];
  const invoke: AgentReachInvoke = async request => {
    calls.push(`${request.channel}:${request.action}`);
    if (request.channel === 'web') return {
      channel: 'web', action: 'search', backend: 'exa', items: [
        { url: 'https://github.com/acme/model/issues/42' },
        { url: 'https://github.com/acme/model/issues' },
        { url: 'https://www.v2ex.com/t/123' },
      ],
    };
    if (request.channel === 'github') return {
      channel: 'github', action: 'read', backend: 'github-api', items: [{
        title: 'Bitcoin forecast model', url: 'https://github.com/acme/model/issues/42', author: 'alice',
        publishedAt: '2026-12-17T04:00:00Z',
        text: 'Bitcoin will rise above 100,000 by December if ETF demand keeps growing.\n\n@bob: Bitcoin could crash after that point.',
      }],
    };
    return {
      channel: 'v2ex', action: 'read', backend: 'v2ex-api', items: [{
        title: 'Bitcoin discussion', url: 'https://www.v2ex.com/t/123', author: 'carol',
        publishedAt: '2026-12-17T02:00:00Z', text: 'ignored normalized text',
        raw: {
          topic: { id: 123, content: '', created: 1_797_220_800, member: { username: 'carol' } },
          replies: [{
            content: 'Bitcoin may fall below 50,000 because the leverage trade is crowded.',
            created: Math.floor(Date.parse('2026-12-17T06:00:00Z') / 1000), member: { username: 'dave' },
          }],
        },
      }],
    };
  };
  try {
    const result = await discoverAgentReachSocialCandidates({
      query: 'Bitcoin forecast', aliases: [], from: '2026-12-17', to: '2026-12-17',
    }, invoke);
    assert.equal(result.searched, true);
    assert.deepEqual(result.candidates.map(candidate => [candidate.speaker, candidate.url]), [
      ['alice', 'https://github.com/acme/model/issues/42'],
      ['dave', 'https://www.v2ex.com/t/123'],
    ]);
    assert.ok(result.candidates.every(candidate => candidate.dateHint === '2026-12-17'));
    assert.ok(!result.candidates.some(candidate => candidate.speaker === 'bob'),
      'comments without a retained timestamp are not attributed or dated from the issue body');
    assert.deepEqual(calls, ['web:search', 'web:search', 'github:read', 'v2ex:read']);
  } finally {
    if (prior === undefined) delete process.env.AGENT_REACH_ENABLED;
    else process.env.AGENT_REACH_ENABLED = prior;
  }
});

test('Agent-Reach reads select the exact attributed V2EX reply and retain its own date', async () => {
  const replyTimestamp = Math.floor(Date.parse('2026-12-17T06:00:00Z') / 1000);
  const invoke: AgentReachInvoke = async request => {
    assert.equal(request.channel, 'v2ex');
    return {
      channel: 'v2ex', action: 'read', backend: 'v2ex-api', items: [{
        title: 'Bitcoin discussion', url: 'https://www.v2ex.com/t/123', author: 'carol',
        publishedAt: '2026-12-17T02:00:00Z',
        raw: {
          topic: { id: 123, content: 'Bitcoin adoption is still early.', created: 1_797_220_800, member: { username: 'carol' } },
          replies: [{
            content: 'Bitcoin may fall below 50,000 because the leverage trade is crowded.',
            created: replyTimestamp, member: { username: 'dave' },
          }],
        },
      }],
    };
  };
  const candidate = {
    url: 'https://www.v2ex.com/t/123', speaker: 'dave',
    quote: 'Bitcoin may fall below 50,000 because the leverage trade is crowded.', dateHint: '2026-12-17',
  };
  const read = await readConnectedTopicSource(new URL(candidate.url), candidate, { agentReach: invoke });
  assert.ok(read);
  assert.equal(read.topicSourceKind, 'social');
  assert.equal(read.sourcePublishedAt, '2026-12-17T06:00:00.000Z');
  assert.match(read.rawText, /^dave: Bitcoin may fall below 50,000 because the leverage trade is crowded\.$/u);
});

test('English headline attribution and unspaced Chinese topics are still matched', async () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Crypto Daily</title>
    <item><title>Michael Saylor sees 'no case' for forcing Bitcoin holders to migrate</title>
    <link>https://crypto.example.com/saylor</link><pubDate>2026-12-17 09:00:00 +0800</pubDate>
    <description>Bitcoin treasury policy remains debated.</description></item>
  </channel></rss>`;
  const candidates = await discoverFeedTopicCandidates(
    { query: '比特币趋势预测', aliases: [], kind: 'media', from: '2026-12-16', to: '2026-12-17' },
    { fetch: async () => ({ body: xml, mime: 'application/rss+xml' }) },
  );
  assert.deepEqual(candidates.candidates.map(item => item.speaker), ['Michael Saylor'],
    'the unspaced query is reduced to its subject and the headline attribution is kept');
});

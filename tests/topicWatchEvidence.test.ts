import assert from 'node:assert/strict';
import { Resolver } from 'node:dns/promises';
import { EventEmitter } from 'node:events';
import https from 'node:https';
import { test, type TestContext } from 'node:test';
import { deepSeekTopicCandidates, diverseTopicCandidates, parseTopicDiscovery, searchTopicPublicSources, topicAiProvider } from '../src/lib/topicWatchDiscovery.ts';
import { selectTopicOpinions, supportedForecast, verifyTopicCandidate } from '../src/lib/topicWatchEvidence.ts';
import { runTopicWatchTick, topicWorkerDependencies } from '../src/lib/topicWatchScheduler.ts';
import { summarizeTopicCoverage } from '../src/lib/topicWatchPolicy.ts';
import type { TopicWatchRepository } from '../src/db/topicWatchRepository.ts';
import type { TopicForecast, TopicSourceResult, TopicWork } from '../src/types/topicWatch.ts';

const date = '2026-12-17';
const url = 'https://publisher.org/markets/interview';
const speaker = 'Avery Wells';
const quote = 'Bitcoin could hold above 100 while institutional demand grows';
const linked = `${speaker} said, “${quote}.”`;
const input = { query: '比特币价格', aliases: ['BTC'], excludes: ['广告'] };
const media = { from: '2026-12-15', to: date, kind: 'media' as const };
const source = { sourceTitle: 'Market interview', author: 'Reporter', rawText: linked, publishedAt: date, verifiedPublishedAt: date, topicSourceKind: 'media' as const };
const deps = { resolve: async (value: string) => value, read: async () => source };

test('candidate expansion covers more sources while capping one host at three candidates', () => {
  const candidates = Array.from({ length: 12 }, (_, index) => ({
    url: index < 6 ? `https://same.example/${index}` : `https://source-${index}.example/article`,
    quote: `Bitcoin development forecast number ${index} with a distinct outlook.`,
    speaker: `Speaker ${index}`,
  }));
  const selected = diverseTopicCandidates(candidates);
  assert.equal(selected.length, 9);
  assert.equal(selected.filter(item => new URL(item.url).hostname === 'same.example').length, 3);
  assert.equal(new Set(selected.map(item => new URL(item.url).hostname)).size, 7);
});

test('an empty search is successful only with server-side search evidence', () => {
  assert.throws(() => parseTopicDiscovery({ text: '[]' }));
  assert.throws(() => parseTopicDiscovery({ text: '[]', webSearchCompleted: false, candidates: [{ groundingMetadata: { webSearchQueries: ['bitcoin'] } }] }));
  assert.deepEqual(parseTopicDiscovery({ text: '[]', webSearchCompleted: true }).candidates, []);
  assert.equal(topicAiProvider('unapproved'), null);
  assert.equal(topicAiProvider(' deepseek '), 'deepseek');
});

test('DeepSeek extracts only quotes bound verbatim to a returned search snippet and its exact URL', () => {
  const searchUrl = 'https://publisher.org/markets/report?id=12&utm_source=search#top';
  const sources = [{
    url: searchUrl, title: 'Market outlook', siteName: 'Publisher',
    snippet: `${linked} Analysts said other factors could change the outlook.`,
    publishedAt: '2026-12-17T08:30:00+08:00',
  }];
  const rows = [
    { sourceIndex: 0, quote, speaker },
    { sourceIndex: 0, quote: 'This sentence was invented and is absent from the snippet.', speaker },
    { sourceIndex: 0, quote, speaker: 'Different Speaker' },
    { sourceIndex: 1, quote, speaker },
    { sourceIndex: 0, quote, speaker },
  ];
  assert.deepEqual(deepSeekTopicCandidates(JSON.stringify(rows), sources), [{
    url: 'https://publisher.org/markets/report?id=12', quote, speaker, dateHint: '2026-12-17',
  }]);
  assert.deepEqual(deepSeekTopicCandidates(rows.slice(0, 1).map(row => JSON.stringify(row)).join('\n'), sources), [{
    url: 'https://publisher.org/markets/report?id=12', quote, speaker, dateHint: '2026-12-17',
  }]);
});

test('verified opinions use the matching source statement rather than the search excerpt or URL variant', async () => {
  const first = await verifyTopicCandidate({ url, quote, speaker }, media, deps);
  const later = await verifyTopicCandidate({ url: `${url}?utm_source=replica`, quote: 'could hold above 100 while institutional demand grows', speaker }, media, deps);
  assert.ok('evidence' in first && 'evidence' in later);
  assert.equal(first.evidence.publishedDay, date);
  assert.equal(first.evidence.evidenceKey, later.evidence.evidenceKey);
  assert.equal(later.evidence.canonicalUrl, url);
  const different = quote.replace('100', '10.0');
  const second = await verifyTopicCandidate({ url, quote: different, speaker }, media, { ...deps, read: async () => ({ ...source, rawText: `${linked}\n${speaker}: ${different}.` }) });
  assert.ok('evidence' in second);
  assert.notEqual(first.evidence.evidenceKey, second.evidence.evidenceKey);
});

test('original attribution and date are mandatory, even when a model supplies a plausible prediction', async () => {
  const candidate = { url, quote, speaker, dateHint: date };
  for (const item of [
    { ...source, verifiedPublishedAt: '' }, { ...source, rawText: `Another Speaker: ${quote}` }, { ...source, rawText: 'Only a search summary is available' },
  ]) assert.equal('evidence' in await verifyTopicCandidate(candidate, media, { ...deps, read: async () => item }), false);
  assert.deepEqual(await verifyTopicCandidate(candidate, media, { ...deps, read: async () => { throw new DOMException('expired', 'TimeoutError'); } }), { reason: 'source_unreadable', limited: true, readFailure: 'timeout' });
  assert.equal('evidence' in await verifyTopicCandidate({ ...candidate, url: 'https://x.com/avery' }, { ...media, kind: 'x' }, deps), false);
  const orgName = 'International Monetary Fund';
  const org = await verifyTopicCandidate({ url: 'https://www.imf.org/en/Publications/fixture', quote, speaker: orgName }, { ...media, kind: 'official' }, {
    ...deps, read: async () => ({ ...source, rawText: `${quote}.`, author: orgName, topicSourceKind: undefined,
      signedArticle: { name: orgName, paragraphs: [`${quote}.`] } }),
  });
  assert.ok('evidence' in org);
});

test('irrelevant mentions and invented forecast terms do not enter evidence', async () => {
  const first = await verifyTopicCandidate({ url, quote, speaker }, media, deps);
  assert.ok('evidence' in first);
  const draft = first.evidence;
  const result = await selectTopicOpinions(input, [draft, { ...draft, quote: '比特币 广告' }], async ({ excerpts }) => {
    assert.equal(excerpts.length, 1);
    return [{ index: 0, relevant: true, summary: '对需求增加的判断', forecast: { targetQuote: '500000' } }];
  });
  assert.equal(result.evidence.length, 1);
  assert.equal(result.evidence[0].forecast, undefined);
  assert.deepEqual(await selectTopicOpinions(input, [draft], async () => [{ index: 0, relevant: false, summary: '' }]), { evidence: [], blocked: 0 });
});

test('the exact decimal and attribution must be in the same direct quote', async () => {
  const low = 'Bitcoin could reach 10.0 dollars if demand holds.';
  const high = low.replace('10.0', '100');
  const page = { ...source, rawText: `Jordan Fox said, “${low}”\n${speaker} said, “${high}”` };
  for (const rawText of [page.rawText, page.rawText.replace('\n', '; ')]) {
    const reader = { ...deps, read: async () => ({ ...page, rawText }) };
    assert.deepEqual(await verifyTopicCandidate({ url, speaker, quote: low }, media, reader), { reason: 'speaker_unverified', limited: false });
    const correct = await verifyTopicCandidate({ url, speaker, quote: high }, media, reader);
    assert.ok('evidence' in correct && correct.evidence.quote === high);
  }
});

test('a readable page with an empty body is retried instead of permanently rejected', async () => {
  const empty = { ...source, rawText: '   ' };
  assert.deepEqual(await verifyTopicCandidate({ url, quote, speaker }, media, { ...deps, read: async () => empty }),
    { reason: 'source_unreadable', limited: true, readFailure: 'empty_content' });
  const gated = { ...empty, topicAccessRestricted: true as const };
  assert.deepEqual(await verifyTopicCandidate({ url, quote, speaker }, media, { ...deps, read: async () => gated }),
    { reason: 'source_unreadable', limited: true, readFailure: 'access_denied' });
});

test('a readable article page without JSON-LD classification is still valid media evidence', async () => {
  // Chinese finance outlets (sina, eastmoney, sohu, cnstock) commonly ship no
  // schema.org classification. Only an explicit transcript/social marker may
  // rule a page out; an absent marker is not proof of a wrong source.
  const unlabeled = { ...source, topicSourceKind: undefined };
  const verified = await verifyTopicCandidate({ url, quote, speaker }, media, { ...deps, read: async () => unlabeled });
  assert.ok('evidence' in verified && verified.evidence.kind === 'media');
  // Explicitly classified pages keep their meaning in both directions.
  const transcript = { ...source, topicSourceKind: 'transcript' as const };
  assert.deepEqual(await verifyTopicCandidate({ url, quote, speaker }, media, { ...deps, read: async () => transcript }),
    { reason: 'wrong_source_kind', limited: false });
  const social = await verifyTopicCandidate({ url, quote, speaker }, { ...media, kind: 'social' },
    { ...deps, read: async () => ({ ...source, topicSourceKind: 'social' as const }) });
  assert.ok('evidence' in social);
});

test('a visible article timestamp without schema.org markup still supplies the verified date', async t => {
  // IT之家 / 量子位 style pages expose <span id="pubtime_baidu">2026/12/21 14:08:09</span>
  // or <span class="date">2026-12-20</span> and carry no JSON-LD article record.
  t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
  let body = '';
  t.mock.method(https, 'get', (_url: URL, _options: object, receive: (response: EventEmitter) => void) => {
    const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
    receive(response);
    queueMicrotask(() => { response.emit('data', Buffer.from(body)); response.emit('end'); });
    return new EventEmitter();
  });
  const worker = topicWorkerDependencies({} as TopicWatchRepository, async () => false);
  const inScope = { ...media, gap: null };
  body = `<html><head><title>市场观察</title></head><body><main><article><h1>市场观察</h1>
    <span id="pubtime_baidu">2026/12/17 08:30:09</span><p>${speaker}表示：“${quote}。”</p></article></main></body></html>`;
  const first = await worker.verify({ url, quote, speaker }, inScope);
  assert.ok('evidence' in first && first.evidence.publishedDay === date);
  body = `<html><head><title>市场观察</title></head><body><main><article><h1>市场观察</h1>
    <span class="date">2026-12-10</span><p>${speaker}表示：“${quote}。”</p></article></main></body></html>`;
  assert.deepEqual(await worker.verify({ url, quote, speaker }, inScope), { reason: 'outside_window', limited: false });
});

test('a media quote or a generic page author cannot pass as an official source', async () => {
  const official = { ...media, kind: 'official' as const };
  assert.deepEqual(await verifyTopicCandidate({ url, speaker, quote }, official, deps), { reason: 'wrong_source_kind', limited: false });
  const org = 'Federal Reserve';
  const fake = { ...source, author: org, rawText: `${quote}.`, topicSourceKind: undefined };
  assert.deepEqual(await verifyTopicCandidate({ url, speaker: org, quote }, official, { ...deps, read: async () => fake }), { reason: 'wrong_source_kind', limited: false });
});

test('actual HTML distinguishes a news story and a signed institutional report from a reprint', async t => {
  const org = 'International Monetary Fund';
  const reportUrl = 'https://www.imf.org/en/Publications/fixture';
  let body = '';
  t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
  t.mock.method(https, 'get', (_url: URL, _options: object, receive: (response: EventEmitter) => void) => {
    const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
    receive(response);
    queueMicrotask(() => { response.emit('data', Buffer.from(body)); response.emit('end'); });
    return new EventEmitter();
  });
  function html(type: string, target: string, prose: string, head = '', extra = {}) {
    return `<html><head>${head}<script type="application/ld+json">${JSON.stringify({ '@type': type, url: target, datePublished: date, ...extra })}</script></head><body><article><p>${prose}</p></article></body></html>`;
  }
  const worker = topicWorkerDependencies({} as TopicWatchRepository, async () => false);
  const news = { url, quote, speaker };
  const inScope = { ...media, gap: null };
  body = html('NewsArticle', url, linked);
  const newsEvidence = await worker.verify(news, inScope);
  assert.ok('evidence' in newsEvidence);
  body = html('NewsArticle', url, linked, '<link rel="canonical" href="https://other-publisher.org/original">');
  assert.deepEqual(await worker.verify(news, inScope), { reason: 'date_unverified', limited: false });
  body = html('BlogPosting', url, linked);
  assert.deepEqual(await worker.verify(news, inScope), { reason: 'wrong_source_kind', limited: false });
  const institution = { '@type': 'Organization', name: org, url: 'https://www.imf.org/' };
  body = html('Report', reportUrl, `${quote}.`, '', { publisher: institution, author: institution });
  const official = { ...inScope, kind: 'official' as const };
  const institutionalClaim = { url: reportUrl, quote, speaker: org };
  const report = await worker.verify(institutionalClaim, official);
  assert.ok('evidence' in report && report.evidence.kind === 'official');

  const unverifiedAuthors = [undefined, { ...institution, url: 'https://another-publisher.org/' }, { ...institution, '@type': 'Person' }];
  for (const author of unverifiedAuthors) {
    body = html('Report', reportUrl, `${quote}.`, `<meta name="author" content="${org}">`, { publisher: institution, author });
    assert.deepEqual(await worker.verify(institutionalClaim, official), { reason: 'speaker_unverified', limited: false });
  }
  for (const enclosed of [`<blockquote><p>${quote}.</p></blockquote>`, `<section itemprop="abstract"><p>${quote}.</p></section>`,
    `<p hidden>${linked}</p>`, `<p style="display: none">${linked}</p>`]) {
    body = html('Report', reportUrl, 'Research background.', '', { publisher: institution, author: institution })
      .replace('</article>', `${enclosed}</article>`);
    assert.equal('evidence' in await worker.verify({ ...institutionalClaim, speaker: enclosed.includes(linked) ? speaker : org }, official), false);
  }

  // A publisher-hosted transcript is not counted as a media article; the
  // text must identify the speaker rather than be a player description.
  const episodeUrl = 'https://publisher.org/episodes/1';
  const episode = { url: episodeUrl, speaker, quote };
  const transcript = { ...inScope, kind: 'transcript' as const };
  body = html('PodcastEpisode', episodeUrl, 'Episode description without the transcript.');
  assert.equal('evidence' in await worker.verify(episode, transcript), false);
  body = html('PodcastEpisode', episodeUrl, `${speaker}: ${quote}.`);
  assert.ok('evidence' in await worker.verify(episode, transcript));
  assert.deepEqual(await worker.verify(episode, inScope), { reason: 'wrong_source_kind', limited: false });
});

test('different dates and terminal punctuation do not turn the same statement into a second opinion', async () => {
  const first = await verifyTopicCandidate({ url, speaker, quote }, media, deps);
  const later = await verifyTopicCandidate({ url: 'https://another-publisher.org/interview', speaker, quote }, media, {
    ...deps, read: async () => ({ ...source, rawText: `${speaker} said, “${quote}”`, verifiedPublishedAt: '2026-12-16' }),
  });
  assert.ok('evidence' in first && 'evidence' in later);
  assert.equal(first.evidence.evidenceKey, later.evidence.evidenceKey);
});

test('card text stays tied to the full quote and a fraction of a decimal is not a price target', async () => {
  const sentence = 'My Bitcoin price target is 10.0 USD, only if inflows continue.';
  const proof = await verifyTopicCandidate({ url, speaker, quote: sentence }, media, {
    ...deps, read: async () => ({ ...source, rawText: `${speaker} said, “${sentence}”` }),
  });
  assert.ok('evidence' in proof);
  for (const fragment of ['0', '10']) {
    const result = await selectTopicOpinions(input, [proof.evidence], async () => [{
      index: 0, relevant: true, summary: '预计一定会涨到 500000 美元。', forecast: { targetQuote: fragment },
    }]);
    assert.equal(result.evidence[0]?.summary, sentence);
    assert.equal(result.evidence[0]?.forecast, undefined);
  }
  const valid = await selectTopicOpinions(input, [proof.evidence], async () => [{
    index: 0, relevant: true, summary: sentence, forecast: { targetQuote: '10.0', unitQuote: 'USD', conditionQuote: 'only if inflows continue' },
  }]);
  assert.deepEqual(valid.evidence[0]?.forecast, { targetQuote: '10.0', unitQuote: 'USD', conditionQuote: 'only if inflows continue' });
});

function fixtureHtml(t: TestContext, pages: Record<string, string>) {
  t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
  t.mock.method(https, 'get', (address: URL, _options: object, receive: (response: EventEmitter) => void) => {
    assert.ok(pages[address.href], address.href);
    const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
    receive(response);
    queueMicrotask(() => { response.emit('data', Buffer.from(pages[address.href])); response.emit('end'); });
    return new EventEmitter();
  });
}

const newsHtml = (address: string, body: string, extra: object = {}) =>
  `<html><head><script type="application/ld+json">${JSON.stringify({ '@type': 'NewsArticle', url: address, datePublished: date, ...extra })}</script></head><body>${body}</body></html>`;

test('DeepSeek finds a topic quotation in the dated original even when the search snippet is a paraphrase', async t => {
  fixtureHtml(t, { [url]: newsHtml(url, `<main><article><p>${linked}</p></article></main>`) });
  const prior = process.env.TOPIC_WATCH_SEARCH_PROVIDER;
  process.env.TOPIC_WATCH_SEARCH_PROVIDER = 'deepseek';
  t.after(() => { if (prior === undefined) delete process.env.TOPIC_WATCH_SEARCH_PROVIDER; else process.env.TOPIC_WATCH_SEARCH_PROVIDER = prior; });
  let attempts = 0;
  const response = await searchTopicPublicSources({ query: 'Bitcoin price', aliases: [], ...media }, {
    generate: async (provider, request, validate) => {
      assert.equal(provider, 'deepseek');
      attempts++;
      if (attempts === 1) {
        assert.ok(request.config?.tools);
        const response = { text: 'Not used', webSearchCompleted: true, webSearchSources: [
          { url: 'https://www.google.com/finance/quote/BTC-USD', snippet: 'This market quote has no speaker.' },
          { url, title: 'Market outlook', snippet: 'In an interview, the analyst discussed potential price changes.' },
        ] };
        validate(response);
        return response;
      }
      assert.equal(request.config?.tools, undefined, 'extraction does not do another search');
      assert.match(String(request.contents), new RegExp(speaker));
      assert.ok(String(request.contents).includes(quote), 'the extraction receives the original line');
      assert.ok(!String(request.contents).includes('the analyst discussed potential price changes'));
      const response = { text: JSON.stringify([{ sourceIndex: 0, quote, speaker },
        { sourceIndex: 1, quote, speaker }, { sourceIndex: 0, quote: 'Bitcoin will instantly double in value.', speaker }]) };
      validate(response);
      return response;
    },
  });
  assert.equal(attempts, 2);
  assert.deepEqual(parseTopicDiscovery(response).candidates, [{ url, quote, speaker, dateHint: date }]);
});

test('a sibling story summary neither hides the actual article nor supplies its evidence', async t => {
  const summary = 'Bitcoin will double in price if every major institution adds it.';
  fixtureHtml(t, { [url]: newsHtml(url, `<div class="tlp-content"><article class="story-summary"><p>${speaker} said, “${summary}”</p></article></div>
    <div class="scroller01"><article class="article-wrap01"><p>${linked}</p></article></div>`) });
  const worker = topicWorkerDependencies({} as TopicWatchRepository, async () => false);
  const proof = await worker.verify({ url, speaker, quote }, { ...media, gap: null });
  assert.ok('evidence' in proof && proof.evidence.quote === `${quote}.` && proof.evidence.publishedDay === date);
  assert.deepEqual(await worker.verify({ url, speaker, quote: summary }, { ...media, gap: null }), { reason: 'quote_unverified', limited: false });
});

test('related articles cannot borrow the current article date or URL for an older quote', async t => {
  const original = 'Bitcoin adoption could accelerate if regulated custody becomes widely available.';
  const main = (dateMarkup = '') => `<main><article><p>${speaker} said, “${original}”</p></article>
    <section aria-label="Related articles"><article>${dateMarkup}<p>${linked}</p><a href="/markets/old-interview">Read the full earlier interview</a></article></section></main>`;
  const second = `${url}-with-related-date`;
  fixtureHtml(t, { [url]: newsHtml(url, main()),
    [second]: newsHtml(second, main('<time itemprop="datePublished" datetime="2026-10-02">October 2</time>')) });
  const worker = topicWorkerDependencies({} as TopicWatchRepository, async () => false);
  for (const address of [url, second]) {
    assert.deepEqual(await worker.verify({ url: address, speaker, quote }, { ...media, gap: null }), { reason: 'quote_unverified', limited: false });
    const verified = await worker.verify({ url: address, speaker, quote: original }, { ...media, gap: null });
    assert.ok('evidence' in verified && verified.evidence.publishedDay === date && verified.evidence.canonicalUrl === address);
  }
});

test('a reprint credit beside the article prevents using the wrapper publication date', async t => {
  fixtureHtml(t, { [url]: newsHtml(url, `<main><article><p>${linked}</p></article>
    <div class="source-credit">Originally published in Example Magazine.</div></main>`) });
  const worker = topicWorkerDependencies({} as TopicWatchRepository, async () => false);
  assert.deepEqual(await worker.verify({ url, speaker, quote }, { ...media, gap: null }), { reason: 'date_unverified', limited: false });
});

test('embedded related reading cannot use the main article’s link or alter its date', async t => {
  const original = 'Bitcoin adoption could accelerate when institutional custody becomes widely available.';
  const withDate = `${url}-related-date`;
  const article = (klass: string, dateMarkup: string) => `<main><article><p>${speaker} said, “${original}”</p>
    <section ${klass}><h2>Related reading</h2>${dateMarkup}<p>${linked}</p><a href="/markets/old-interview">Earlier interview</a></section></article></main>`;
  fixtureHtml(t, { [url]: newsHtml(url, article('class="related-content"', '')),
    [withDate]: newsHtml(withDate, article('', '<time itemprop="datePublished" datetime="2026-10-02">October 2</time>')) });
  const worker = topicWorkerDependencies({} as TopicWatchRepository, async () => false);
  for (const address of [url, withDate]) {
    assert.deepEqual(await worker.verify({ url: address, speaker, quote }, { ...media, gap: null }), { reason: 'quote_unverified', limited: false });
    const verified = await worker.verify({ url: address, speaker, quote: original }, { ...media, gap: null });
    assert.ok('evidence' in verified && verified.evidence.publishedDay === date && verified.evidence.canonicalUrl === address);
  }
});

test('a reader quoting a different author cannot be attributed the topic opinion', async () => {
  const candidate = { url, speaker, quote };
  for (const rawText of [`“${quote},” ${speaker} said, reading aloud from a report by Blake.`,
    `${speaker} said, “${quote},” quoting a report by Blake.`, `${speaker}: According to Blake, ${quote}.`,
    `${speaker} said, “According to Blake, ${quote}.”`]) {
    assert.deepEqual(await verifyTopicCandidate(candidate, media, { ...deps, read: async () => ({ ...source, rawText }) }),
      { reason: 'speaker_unverified', limited: false });
  }
  const direct = await verifyTopicCandidate(candidate, media, { ...deps,
    read: async () => ({ ...source, rawText: `“${quote},” ${speaker} said. Blake later read the full story.` }) });
  assert.ok('evidence' in direct);
});

test('a subscription preview contributes only public evidence and still limits coverage', async t => {
  const preview = `${url}-preview`;
  const notice = `${url}-notice`;
  const unbounded = `${url}-unbounded`;
  const lockedQuote = 'Bitcoin adoption will slow as larger firms reduce their exposure.';
  const locked = `<p>${speaker} said, “${lockedQuote}”</p>`;
  fixtureHtml(t, {
    [preview]: newsHtml(preview, `<article><p>${linked}</p><section class="subscriber-body">${locked}</section></article>`, {
      isAccessibleForFree: false, hasPart: { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.subscriber-body' },
    }),
    [notice]: newsHtml(notice, `<main><article><p>${linked}</p><div class="paywall">Continue reading with a subscription.</div>${speaker} said, “${lockedQuote}”</article></main>`),
    [unbounded]: newsHtml(unbounded, `<article><p>${linked}</p></article>`, { isAccessibleForFree: false }),
    [url]: newsHtml(url, `<main><article><p>${linked}</p><p>Subscribe to our newsletter.</p></article></main>`),
  });
  const now = new Date(`${date}T09:00:00+08:00`);
  const work: TopicWork = { ...input, id: 't1', ownerUid: 'u1', enabled: true, createdAt: '', updatedAt: '', rulesChangedAt: null,
    ruleKey: 'r1', version: 1, runId: 'run1', attemptId: 'a1', leaseToken: 'l1', day: date, trigger: 'daily',
    leaseUntil: new Date(now.getTime() + 300_000), remaining: [{ ...media, kind: 'official', gap: null }, { ...media, gap: null }] };
  const results: TopicSourceResult[] = [];
  const worker = topicWorkerDependencies({} as TopicWatchRepository, async () => false);
  await runTopicWatchTick(now, { ...worker, analysis: undefined, now: () => now,
    repo: { claimTopicWork: async () => work, canWriteTopicWork: async () => true, finishTopicWork: async () => true,
      recordTopicSource: async (_work, result) => { results.push(result); return { accepted: true, inserted: result.evidence.length }; } },
    discover: async ({ kind }) => ({ searched: true, candidates: kind === 'official' ? [] : [preview, notice, unbounded, url].map(address => ({ url: address, speaker, quote })) }),
    classify: async ({ excerpts }) => excerpts.map(({ index, quote: summary }) => ({ index, relevant: true, summary })),
  });
  assert.equal(summarizeTopicCoverage(results), 'partial');
  const result = results.find(row => row.kind === 'media');
  assert.equal(result?.status, 'read_limited');
  assert.equal(result?.needsRetry, true);
  assert.equal(result?.blocked, 1);
  assert.deepEqual(result?.reasons, { access_denied: 3 });
  assert.deepEqual(result?.evidence.map(item => item.canonicalUrl), [preview, notice, url]);
  for (const address of [preview, notice]) {
    assert.deepEqual(await worker.verify({ url: address, speaker, quote: lockedQuote }, { ...media, gap: null }),
      { reason: 'source_unreadable', limited: true, readFailure: 'access_denied' });
  }
});

test('negated or relayed targets stay in the quote rather than becoming future price cards', () => {
  for (const sentence of [
    'I don’t think Bitcoin will reach 100,000 USD by December.',
    'According to Blake, Bitcoin will reach 100,000 USD by December.',
    'Blake expects Bitcoin to reach 100,000 USD by December.',
    '我不预计比特币达到 100,000 美元。',
  ]) {
    assert.equal(supportedForecast(sentence, { targetQuote: '100,000' }), undefined, sentence);
  }
});

test('an adjacent remark about discussing ETFs is not a price condition', () => {
  const sentence = 'Bitcoin will reach 100,000 USD by December, if we get time we can discuss ETFs too.';
  const prediction = { targetQuote: '100,000', unitQuote: 'USD', horizonQuote: 'by December' };
  assert.deepEqual(supportedForecast(sentence, { ...prediction, conditionQuote: 'if we get time we can discuss ETFs too' }), prediction);
});

test('historical quotes cannot supply a future price target or its horizon', async () => {
  const sentence = 'Yesterday Bitcoin traded at 60,000 USD; if ETF demand rises, my Bitcoin price target is 100,000 USD by December.';
  const proof = await verifyTopicCandidate({ url, speaker, quote: sentence }, media, { ...deps,
    read: async () => ({ ...source, rawText: `${speaker} said, “${sentence}”` }) });
  assert.ok('evidence' in proof);
  const select = async (forecast: TopicForecast) => (await selectTopicOpinions(input, [proof.evidence], async () => [
    { index: 0, relevant: true, summary: sentence, forecast },
  ])).evidence[0];
  const historical = await select({ targetQuote: '60,000', horizonQuote: 'Yesterday' });
  assert.equal(historical.forecast, undefined);
  assert.equal(historical.quote, sentence);
  const mixed = await select({ targetQuote: '100,000', unitQuote: 'USD', horizonQuote: 'Yesterday', conditionQuote: 'Bitcoin traded at 60,000 USD' });
  assert.deepEqual(mixed.forecast, { targetQuote: '100,000', unitQuote: 'USD' });
  const supported = { targetQuote: '100,000', unitQuote: 'USD', horizonQuote: 'by December', conditionQuote: 'if ETF demand rises' };
  assert.deepEqual((await select(supported)).forecast, supported);
});

test('目标、时间与前提须属于同一条明确的中文预测', async () => {
  const sentence = '昨天成交 6 万美元；若 ETF 需求上升，预计年底 10 万美元。';
  const proof = await verifyTopicCandidate({ url, speaker, quote: sentence }, media, { ...deps,
    read: async () => ({ ...source, rawText: `${speaker} said, “${sentence}”` }) });
  assert.ok('evidence' in proof);
  const forecast = { targetQuote: '10 万', unitQuote: '美元', horizonQuote: '年底', conditionQuote: '若 ETF 需求上升' };
  const result = await selectTopicOpinions(input, [proof.evidence], async () => [{ index: 0, relevant: true, summary: sentence, forecast }]);
  assert.deepEqual(result.evidence[0].forecast, forecast);
  const historical = await selectTopicOpinions(input, [proof.evidence], async () => [{ index: 0, relevant: true, summary: sentence,
    forecast: { targetQuote: '6 万', unitQuote: '美元', horizonQuote: '昨天' } }]);
  assert.equal(historical.evidence[0].forecast, undefined);
});

test('a compound statement with two explicit targets retains the quote without a single forecast card', async () => {
  const sentence = 'My Bitcoin price target is 90,000 USD by June, but my Bitcoin price target is 110,000 USD by December.';
  const proof = await verifyTopicCandidate({ url, speaker, quote: sentence }, media, { ...deps,
    read: async () => ({ ...source, rawText: `${speaker} said, “${sentence}”` }) });
  assert.ok('evidence' in proof);
  const result = await selectTopicOpinions(input, [proof.evidence], async () => [{ index: 0, relevant: true, summary: sentence,
    forecast: { targetQuote: '90,000', unitQuote: 'USD', horizonQuote: 'by December' } }]);
  assert.equal(result.evidence[0].quote, sentence);
  assert.equal(result.evidence[0].forecast, undefined);
});

test('a search cannot send publisher requests to URLs absent from its grounding evidence', () => {
  const confirmed = { url, quote, speaker };
  const unchecked = { url: 'https://publisher.org/unsupported/private-query-marker', quote, speaker };
  const evidence = { webSearchCompleted: true, candidates: [{ groundingMetadata: { groundingChunks: [{ web: { uri: url } }] } }] };
  assert.deepEqual(parseTopicDiscovery({ ...evidence, text: JSON.stringify([unchecked, confirmed]) }).candidates.map(row => row.url), [url]);
  assert.throws(() => parseTopicDiscovery({ ...evidence, text: JSON.stringify([unchecked]) }));
});

test('a server citation attached to the candidate quote supplies its own link, not a generated URL', () => {
  const citation = 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/search-proof';
  const items = [{ url, quote, speaker }];
  const proof = { text: JSON.stringify(items), candidates: [{ groundingMetadata: {
    webSearchQueries: ['bitcoin'], groundingChunks: [{ web: { uri: citation } }],
    groundingSupports: [{ groundingChunkIndices: [0], segment: { text: JSON.stringify(items[0]) } }],
  } }] };
  assert.deepEqual(parseTopicDiscovery(proof).candidates.map(row => row.url), [citation]);
});

test('search citations attach to the indicated UTF-8 part even when the segment text is omitted', () => {
  const citation = 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/search-proof';
  const row = JSON.stringify({ url, speaker, quote: '比特币的长期采用有赖于可验证的托管机制。' });
  const prefix = '[{"url":"https://publisher.org/other","speaker":"样本作者","quote":"这条另一篇观点没有附带可用的引文。"},';
  const text = `${prefix}${row}]`;
  const support = { groundingChunkIndices: [0], segment: { partIndex: 1, startIndex: Buffer.byteLength(prefix), endIndex: Buffer.byteLength(prefix + row) } };
  const proof = { text, candidates: [{ content: { parts: [{ thought: true, text: 'not the cited part' }, { text }] }, groundingMetadata: {
    webSearchQueries: ['bitcoin'], groundingChunks: [{ web: { uri: citation } }], groundingSupports: [support],
  } }] };
  assert.deepEqual(parseTopicDiscovery(proof).candidates.map(candidate => [candidate.url, candidate.quote]), [[citation, '比特币的长期采用有赖于可验证的托管机制。']]);
});

test('a temporary grounding redirect failure is not a normal zero-result search', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 429 }));
  const worker = topicWorkerDependencies({} as TopicWatchRepository, async () => false);
  const citation = 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/search-proof';
  const verified = await worker.verify({ url: citation, quote, speaker }, { ...media, gap: null });
  assert.deepEqual(verified, { reason: 'source_unreadable', limited: true, readFailure: 'rate_limited' });
});

test('a publisher headline may name the speaker in short form when the page carries the full name', async t => {
  // BlockBeats style: <h1>Vitalik：Anthropic应…</h1> plus the body opening with the full name.
  t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
  let body = '';
  t.mock.method(https, 'get', (_url: URL, _options: object, receive: (response: EventEmitter) => void) => {
    const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
    receive(response);
    queueMicrotask(() => { response.emit('data', Buffer.from(body)); response.emit('end'); });
    return new EventEmitter();
  });
  const headline = 'Vitalik：Anthropic应对自身与外部用户实施同等AI研究限制';
  body = `<html><head><title>快讯</title></head><body><article>
    <h1>${headline}</h1><span class="pubtime">2026-12-17 08:30</span>
    <p>BlockBeats 消息，Vitalik Buterin 发文评论 Anthropic 扩大研究限制一事。</p>
    <p>Vitalik 表示，当一家营利性公司宣称可以信任自己时，实际上是在宣示支配地位。</p></article></body></html>`;
  const worker = topicWorkerDependencies({} as TopicWatchRepository, async () => false);
  const result = await worker.verify({ url, quote: headline.slice(headline.indexOf('：') + 1), speaker: 'Vitalik' }, { ...media, gap: null });
  assert.ok('evidence' in result, JSON.stringify(result));
  assert.equal(result.evidence.speaker, 'Vitalik');
  assert.equal(result.evidence.publishedDay, date);
});

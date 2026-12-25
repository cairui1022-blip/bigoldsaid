import { load } from 'cheerio';
import { z } from 'zod';
import type { TopicCandidate, TopicInput, TopicSourceKind } from '../types/topicWatch.ts';
import { agentReachConfigured, invokeAgentReach, type AgentReachInvoke, type AgentReachItem, type AgentReachResponse } from './agentReachBridge.ts';
import { beijingDayBounds, publicationDate } from './publicationWindow.ts';
import { readPublicSource, readPublicText } from './readPublicSource.ts';
import { isXPostUrl, publicCrawlCitationUrl, sourceKey, xPostId } from './sourceEvidence.ts';
import { foldTopicText } from './topicWatchText.ts';

type TopicReadFailure = 'timeout' | 'dns' | 'network' | 'access_denied' | 'rate_limited' | 'not_found' | 'unsupported_format' | 'too_large' | 'empty_content' | 'http_error' | 'redirect' | 'unknown';

export interface ConnectedTopicRead {
  sourceTitle: string;
  rawText: string;
  verifiedPublishedAt: string;
  sourcePublishedAt?: string;
  finalUrl?: string;
  topicSourceKind?: 'transcript' | 'social';
  topicAccessRestricted?: true;
}

export interface ConnectedDiscovery {
  searched: boolean;
  candidates: TopicCandidate[];
}

class ConnectorError extends Error {
  failure: TopicReadFailure;
  constructor(failure: TopicReadFailure) {
    super(`Publisher connector failed: ${failure}`);
    this.failure = failure;
  }
}

function fail(error: unknown): never {
  if (error instanceof ConnectorError) throw error;
  if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) throw new ConnectorError('timeout');
  throw new ConnectorError('network');
}

function statusFailure(status: number): TopicReadFailure {
  if (status === 401 || status === 403) return 'access_denied';
  if (status === 429) return 'rate_limited';
  if (status === 404 || status === 410) return 'not_found';
  return 'http_error';
}

async function fetchAllowed(url: URL, init: RequestInit, maxBytes = 4 * 1024 * 1024) {
  if (url.protocol !== 'https:' || url.username || url.password || url.port) throw new ConnectorError('unsupported_format');
  let response: Response;
  try {
    response = await fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(9_000) });
  } catch (error) {
    fail(error);
  }
  if (!response.ok) throw new ConnectorError(statusFailure(response.status));
  const text = await response.text().catch(error => fail(error));
  if (Buffer.byteLength(text, 'utf8') > maxBytes) throw new ConnectorError('too_large');
  return text;
}

async function fetchJson(url: URL, init: RequestInit = {}, maxBytes = 4 * 1024 * 1024): Promise<unknown> {
  const text = await fetchAllowed(url, {
    ...init,
    headers: { 'User-Agent': 'BigOld/1.0 (public topic evidence)', Accept: 'application/json', ...init.headers },
  }, maxBytes);
  try { return JSON.parse(text); } catch { throw new ConnectorError('unsupported_format'); }
}

export function topicConnectorTerms(query: string, aliases: readonly string[]): string[] {
  // Aspect words are dropped before matching so "比特币价格预测" still finds
  // every "比特币" headline. The stored query itself is never rewritten.
  const stop = new Set(['the', 'and', 'for', 'with', 'about', 'from', 'into', 'that', 'this', 'will']);
  const aspects = ['价格', '预测', '趋势', '发展', '分析', '最新', '能力', '走势', '前景', '情况', '未来', '如何', '是否', '值得', '相关', '消息', '动态'];
  const terms = [query, ...aliases].flatMap(value => foldTopicText(value)
    .replace(/(?:的|与|和|及|以及|或者|关于|相关)/gu, ' ')
    .split(/[\s/|,，、。；;:：()（）【】\[\]“”"'!?？]+/u))
    .map(term => term.trim())
    .filter(term => (term.length >= 2 && /[\u3400-\u9fff]/u.test(term)) || term.length >= 3)
    .filter(term => !stop.has(term));
  // A Chinese query is often one unspaced phrase; peel off aspect words so the
  // subject ("比特币", "模型") remains matchable on its own.
  const expanded = terms.flatMap(term => {
    if (!/[\u3400-\u9fff]/u.test(term)) return [term];
    const variants = new Set<string>([term]);
    let current = term;
    for (;;) {
      const next = aspects.reduce((acc, word) => acc.split(word).join(''), current);
      if (next === current || next.length < 2) break;
      variants.add(next);
      current = next;
    }
    return [...variants];
  }).filter(term => term.length >= 2);
  // A few market/AI subjects are written in either language across media. The
  // table only widens matching; it never changes the stored query or summary.
  const bilingual: Record<string, readonly string[]> = {
    '比特币': ['bitcoin', 'btc'], '以太坊': ['ethereum', 'eth'], '加密': ['crypto', 'cryptocurrency'],
    '人工智能': ['artificial intelligence', 'ai'], '大模型': ['large language model', 'llm'],
    '英伟达': ['nvidia'], '特斯拉': ['tesla'], '苹果': ['apple'], '微软': ['microsoft'], '谷歌': ['google'],
    '芯片': ['chip', 'semiconductor'], '机器人': ['robot', 'robotics'], '电动车': ['electric vehicle', 'ev'],
  };
  // Chinese variants keep the front of the list so dedicated sources (podcast
  // search etc.) still query them first; English equivalents follow as extra reach.
  const english = expanded.filter(term => /[\u3400-\u9fff]/u.test(term)).flatMap(term =>
    Object.entries(bilingual).filter(([zh]) => term.includes(zh)).flatMap(([, values]) => values));
  return [...new Set([...expanded, ...english])].slice(0, 24);
}

function hasTerm(text: string, terms: readonly string[]) {
  const folded = foldTopicText(text);
  return terms.some(term => folded.includes(term));
}

function directQuoted(text: string) {
  return /[“”"「」『』]/u.test(text);
}

function splitSentences(raw: string) {
  const text = raw.replace(/\s+/gu, ' ').trim();
  return text ? text.match(/(?:[^.!?。！？]|(?<=\d)\.(?=\d))+(?:[.!?。！？]+|$)/gu)?.map(value => value.trim()).filter(Boolean) ?? [text] : [];
}

function labeledLines(speaker: string, raw: string) {
  return splitSentences(raw).map(statement => `${speaker}: ${statement}`).join('\n');
}

export function extractOpinionQuote(raw: string, terms: readonly string[]): string | undefined {
  const text = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/gu, ' ').trim();
  if (!text) return undefined;
  const sentences = splitSentences(text);
  for (const sentence of sentences) {
    const quote = sentence.trim().replace(/\s+/g, ' ');
    if (quote.length < 15 || quote.length > 500 || directQuoted(quote) || !hasTerm(quote, terms)) continue;
    if (/^(?:https?:\/\/|www\.)/iu.test(quote) || /\.(?:mp3|m4a|vtt|srt)(?:\?|$)/iu.test(quote)) continue;
    return quote;
  }
  return undefined;
}

function datedCandidate(url: string, speaker: string, text: string, publishedAt: Date, terms: readonly string[]): TopicCandidate | undefined {
  if (!Number.isFinite(publishedAt.getTime()) || !speaker.trim() || speaker.trim().length > 100) return undefined;
  const quote = extractOpinionQuote(text, terms);
  return quote ? { url: publicCrawlCitationUrl(url)?.href ?? url, speaker: speaker.trim(), quote, dateHint: publicationDate(publishedAt) } : undefined;
}

function dedupeCandidates(candidates: TopicCandidate[], limit = 12) {
  const seen = new Set<string>();
  const out: TopicCandidate[] = [];
  for (const candidate of candidates) {
    const key = `${candidate.url}\n${foldTopicText(candidate.quote)}`;
    if (seen.has(key)) continue;
    seen.add(key); out.push(candidate);
    if (out.length >= limit) break;
  }
  return out;
}

// Reviewed publisher feeds are used only to locate candidate articles. The
// quote and speaker still come from the feed's own prose and are re-verified
// against the article page before publication.
export const TOPIC_FEEDS: Readonly<Record<string, readonly string[]>> = {
  media: [
    'https://www.ithome.com/rss/',
    'https://www.qbitai.com/feed',
    'https://www.36kr.com/feed',
    'https://sspai.com/feed',
    'https://www.solidot.org/index.rss',
    'https://www.theverge.com/rss/index.xml',
    'https://www.technologyreview.com/feed/',
    'https://feeds.a.dj.com/rss/RSSMarketsMain.xml',
    'https://cointelegraph.com/rss',
    // RSSHub mirrors reachable from the production host (verified 200). They
    // widen Chinese-language coverage without adding any model dependency.
    'https://rsshub.rssforever.com/caixin/latest',
    'https://rsshub.rssforever.com/theblockbeats/newsflash',
    'https://rsshub.rssforever.com/36kr/newsflashes',
  ],
  official: [
    'https://openai.com/news/rss.xml',
  ],
};

const attributedQuote = /^(?<body>.+?)[,，]?\s*(?<speech>said|says|stated|wrote|told|added|said that)\s+(?<speaker>[A-Z][\p{L}.'’-]+(?:\s+[\p{L}.'’-]+){0,2}(?:,\s*[^.\n]{2,60})?)[.。]?$/u;
const chineseAttributedQuote = /^(?<body>.+?)[,，]?\s*(?<speaker>[\p{Script=Han}·]{1,8})(?:在[^\n，。]{0,20})?(?:表示|指出|认为|称|强调|写道)[：:，,]?\s*[“「『]?(?<speech>.+?)[”」』]?[。]?$/u;

/** Pull "X, said Y" / "Y表示：X" pairs from feed prose without inventing attribution. */
export function attributedFeedStatement(raw: string): { speaker: string; quote: string } | null {
  const text = raw.normalize('NFKC').replace(/\s+/gu, ' ').trim();
  const statements = text.match(/[^.!?。！？]+[.!?。！？]?/gu) ?? [];
  for (const statement of statements) {
    const chinese = statement.trim().match(chineseAttributedQuote);
    if (chinese?.groups?.speaker && chinese.groups.speech) {
      const speaker = chinese.groups.speaker.trim();
      const quote = chinese.groups.speech.trim().replace(/[“”「」『』]/gu, '');
      if (speaker.length >= 2 && quote.length >= 10 && quote.length <= 500) return { speaker, quote };
    }
    const english = statement.trim().replace(/[。]$/u, '.').match(attributedQuote);
    if (english?.groups?.speaker && english.groups.body) {
      const speaker = english.groups.speaker.trim().replace(/[,，]$/u, '');
      const body = english.groups.body.trim().replace(/^[“"「]|[”"」]$/gu, '');
      if (speaker.length >= 2 && body.length >= 10 && body.length <= 500) return { speaker, quote: body };
    }
  }
  return null;
}

/**
 * Headline attribution such as "Vitalik：Anthropic 应…" is explicit publisher
 * attribution. Only a short headline speaker label followed by a colon counts.
 */
export function colonAttributedStatement(title: string): { speaker: string; quote: string } | null {
  const text = title.normalize('NFKC').trim();
  const match = text.match(/^(?<speaker>[^：:]{2,40})[：:]\s*(?<quote>.{10,300})$/u);
  let speaker = match?.groups?.speaker?.trim() ?? '';
  let quote = match?.groups?.quote?.trim().replace(/[“”「」『』]/gu, '') ?? '';
  if (!speaker || quote.length < 10) {
    // English headlines state the same attribution without a colon:
    // "Michael Saylor sees 'no case' for forcing Bitcoin holders to migrate".
    const english = text.match(/^(?<speaker>[A-Z][\p{L}.'’-]+(?:\s+[\p{L}.'’-]+){1,2})\s+(?:sees|says|warns|expects|predicts|believes|argues|urges|calls)\b\s*(?<quote>.{10,300})$/u);
    if (!english?.groups) return null;
    speaker = english.groups.speaker.trim();
    quote = english.groups.quote.trim().replace(/[“”「」『』"']/gu, '').replace(/^(?:that|for)\s+/iu, '');
  }
  if (!speaker || quote.length < 10) return null;
  // A headline label is a person or a named body, never a whole clause.
  if (speaker.length > 60 || /[，。；;]/u.test(speaker)) return null;
  return { speaker, quote };
}

export async function discoverFeedTopicCandidates(
  input: Pick<TopicInput, 'query' | 'aliases'> & { kind: TopicSourceKind; from: string; to: string },
  deps: { fetch?: (url: URL) => Promise<{ body: string; mime: string }> } = {},
): Promise<ConnectedDiscovery> {
  const feeds = TOPIC_FEEDS[input.kind];
  if (!feeds?.length) return { searched: false, candidates: [] };
  const terms = topicConnectorTerms(input.query, input.aliases);
  if (!terms.length) return { searched: true, candidates: [] };
  const start = beijingDayBounds(input.from).start.getTime(), end = beijingDayBounds(input.to).end.getTime();
  const fetcher = deps.fetch ?? (async (url: URL) => {
    const feed = await readPublicText(url, 9_000);
    return { body: feed.body, mime: feed.mime };
  });
  const settled = await Promise.allSettled(feeds.map(async feed => {
    const { body, mime } = await fetcher(new URL(feed));
    if (!/xml|rss|atom/iu.test(mime) && !body.includes('<item')) throw new ConnectorError('unsupported_format');
    const $ = load(body, { xmlMode: true });
    const channel = $('channel > title').first().text().trim() || new URL(feed).hostname;
    return $('item').toArray().slice(0, 60).flatMap(node => {
      const item = $(node);
      const link = publicCrawlCitationUrl(item.find('link').first().text().trim());
      const rawDate = item.find('pubDate').first().text().trim() || item.find('published').first().text().trim();
      const date = new Date(rawDate);
      if (!link || !Number.isFinite(date.getTime()) || date.getTime() < start || date.getTime() >= end) return [];
      const title = item.find('title').first().text().trim();
      const prose = htmlText(item.find('description').first().text() || item.find('content\\:encoded').first().text());
      if (!hasTerm(`${title}\n${prose}`, terms)) return [];
      const statement = attributedFeedStatement(prose) ?? colonAttributedStatement(title);
      if (!statement || !hasTerm(statement.quote, terms)) return [];
      return [{ url: link.href, speaker: statement.speaker, quote: statement.quote,
        dateHint: publicationDate(date), sourceTitle: title || channel }];
    });
  }));
  const successes = settled.filter(result => result.status === 'fulfilled');
  const candidates = successes.flatMap(result => result.value).map(({ sourceTitle: _title, ...candidate }) => candidate);
  return { searched: successes.length > 0, candidates: dedupeCandidates(candidates, 10) };
}

const xAuthor = z.object({ name: z.string(), screen_name: z.string(), username: z.string().optional() }).passthrough();
const xTweet = z.object({
  id: z.string(), text: z.string(), url: z.string().optional(), created_timestamp: z.number().int().optional(),
  created_at: z.string().optional(), author: xAuthor.optional(), user_name: z.string().optional(), user_screen_name: z.string().optional(),
}).passthrough();
const fxPayload = z.object({ status: xTweet.optional(), tweet: xTweet.optional(), code: z.number().optional() }).passthrough();
const vxTweet = z.object({
  tweetID: z.string(), text: z.string(), tweetURL: z.string().optional(), date_epoch: z.number().int().optional(),
  user_name: z.string().optional(), user_screen_name: z.string().optional(),
}).passthrough();

interface ParsedXTweet { id: string; text: string; name: string; screen: string; timestamp: number; url?: string }

function normalizeXPayload(payload: unknown): ParsedXTweet | null {
  const envelope = fxPayload.safeParse(payload);
  if (envelope.success) {
    const tweet = envelope.data.status ?? envelope.data.tweet;
    if (tweet) {
      const author = tweet.author;
      const timestamp = tweet.created_timestamp ?? (tweet.created_at ? Math.floor(Date.parse(tweet.created_at) / 1000) : NaN);
      return { id: tweet.id, text: tweet.text, url: tweet.url,
        name: author?.name ?? tweet.user_name ?? '', screen: author?.screen_name ?? author?.username ?? tweet.user_screen_name ?? '', timestamp };
    }
  }
  const vx = vxTweet.safeParse(payload);
  if (!vx.success) return null;
  return { id: vx.data.tweetID, text: vx.data.text, url: vx.data.tweetURL,
    name: vx.data.user_name ?? '', screen: vx.data.user_screen_name ?? '', timestamp: vx.data.date_epoch ?? NaN };
}

const xRepost = /^\s*RT\s+@[A-Za-z0-9_]{1,15}\s*[:：]/iu;

class RepostedXSource extends ConnectorError {
  constructor() { super('unsupported_format'); }
}

async function readXOfficial(id: string, token: string): Promise<ConnectedTopicRead> {
  const api = new URL(`https://api.x.com/2/tweets/${id}`);
  api.searchParams.set('tweet.fields', 'created_at,author_id,referenced_tweets');
  api.searchParams.set('expansions', 'author_id');
  api.searchParams.set('user.fields', 'name,username');
  const schema = z.object({
    data: z.object({ id: z.string(), text: z.string(), created_at: z.string(), author_id: z.string(),
      referenced_tweets: z.array(z.object({ type: z.string() })).optional() }),
    includes: z.object({ users: z.array(z.object({ id: z.string(), name: z.string(), username: z.string() })) }),
  }).passthrough();
  const parsed = schema.safeParse(await fetchJson(api, { headers: { Authorization: `Bearer ${token}` } }));
  if (!parsed.success || parsed.data.data.id !== id) throw new ConnectorError('unsupported_format');
  const { text, referenced_tweets } = parsed.data.data;
  if (xRepost.test(text) || referenced_tweets?.some(reference => reference.type === 'retweeted')) throw new RepostedXSource();
  const user = parsed.data.includes.users.find(item => item.id === parsed.data.data.author_id);
  if (!user || !/^[A-Za-z0-9_]{1,15}$/u.test(user.username)) throw new ConnectorError('unsupported_format');
  const canonical = `https://x.com/${user.username}/status/${id}`;
  return {
    sourceTitle: `X · @${user.username}`, rawText: labeledLines(user.name.replace(/[:：\n\r]+/g, ' ').trim(), text),
    verifiedPublishedAt: publicationDate(new Date(parsed.data.data.created_at)), sourcePublishedAt: parsed.data.data.created_at,
    finalUrl: canonical, ...(isXPostUrl(canonical) ? {} : { topicAccessRestricted: true as const }),
  };
}

async function readXProxy(id: string, host: 'api.fxtwitter.com' | 'api.vxtwitter.com'): Promise<ConnectedTopicRead> {
  const tweet = parseXConnectorPayload(await fetchJson(new URL(`https://${host}/2/status/${id}`)), id);
  if (!tweet) throw new ConnectorError('unsupported_format');
  const canonical = `https://x.com/${tweet.screen}/status/${id}`;
  return {
    sourceTitle: `X · @${tweet.screen}`, rawText: labeledLines(tweet.name.replace(/[:：\n\r]+/g, ' ').trim(), tweet.text),
    verifiedPublishedAt: publicationDate(tweet.publishedAt), sourcePublishedAt: tweet.publishedAt.toISOString(),
    finalUrl: canonical,
  };
}

export function parseXConnectorPayload(payload: unknown, id: string) {
  const tweet = normalizeXPayload(payload);
  if (!tweet || tweet.id !== id || !tweet.text.trim() || xRepost.test(tweet.text)) return null;
  const responseUrl = tweet.url ? publicCrawlCitationUrl(tweet.url) : null;
  return tweet.name && /^[A-Za-z0-9_]{1,15}$/u.test(tweet.screen) && Number.isFinite(tweet.timestamp) &&
      (!tweet.url || responseUrl && xPostId(responseUrl) === id)
    ? { screen: tweet.screen, name: tweet.name, text: tweet.text, publishedAt: new Date(tweet.timestamp * 1000) } : null;
}

async function readX(url: URL): Promise<ConnectedTopicRead> {
  const id = xPostId(url);
  if (!id) throw new ConnectorError('unsupported_format');
  const token = process.env.X_BEARER_TOKEN?.trim() || process.env.TWITTER_BEARER_TOKEN?.trim();
  let officialError: unknown;
  if (token) {
    try { return await readXOfficial(id, token); }
    catch (error) {
      if (error instanceof RepostedXSource) throw error;
      officialError = error;
    }
  }
  let lastError: unknown = officialError;
  for (const host of ['api.fxtwitter.com', 'api.vxtwitter.com'] as const) {
    try { return await readXProxy(id, host); }
    catch (error) { lastError = error; }
  }
  throw lastError instanceof ConnectorError ? lastError : new ConnectorError('network');
}

async function discoverX(input: Pick<TopicInput, 'query' | 'aliases'> & { from: string; to: string }): Promise<ConnectedDiscovery> {
  const token = process.env.X_BEARER_TOKEN?.trim() || process.env.TWITTER_BEARER_TOKEN?.trim();
  let candidates: TopicCandidate[] = [];
  let searched = false;
  let officialSearched = false;
  if (token) {
    try {
      const terms = topicConnectorTerms(input.query, input.aliases);
      if (!terms.length) return { searched: true, candidates: [] };
      const api = new URL('https://api.x.com/2/tweets/search/recent');
      api.searchParams.set('query', `(${terms.map(term => `"${term.replace(/["\\]/g, ' ')}"`).join(' OR ')}) -is:retweet`);
      api.searchParams.set('start_time', beijingDayBounds(input.from).start.toISOString());
      const end = Math.min(beijingDayBounds(input.to).end.getTime(), Date.now() - 1_000);
      if (end <= beijingDayBounds(input.from).start.getTime()) return { searched: true, candidates: [] };
      api.searchParams.set('end_time', new Date(end).toISOString());
      api.searchParams.set('max_results', '25');
      api.searchParams.set('tweet.fields', 'created_at,author_id');
      api.searchParams.set('expansions', 'author_id');
      api.searchParams.set('user.fields', 'name,username');
      const schema = z.object({
        data: z.array(z.object({ id: z.string(), text: z.string(), created_at: z.string(), author_id: z.string() })).optional(),
        includes: z.object({ users: z.array(z.object({ id: z.string(), name: z.string(), username: z.string() })) }).optional(),
      }).passthrough();
      const parsed = schema.parse(await fetchJson(api, { headers: { Authorization: `Bearer ${token}` } }));
      const users = new Map((parsed.includes?.users ?? []).map(user => [user.id, user]));
      candidates = (parsed.data ?? []).flatMap(tweet => {
        const user = users.get(tweet.author_id);
        return user && /^[A-Za-z0-9_]{1,15}$/u.test(user.username)
          ? [datedCandidate(`https://x.com/${user.username}/status/${tweet.id}`, user.name, tweet.text, new Date(tweet.created_at), terms)].filter((item): item is TopicCandidate => !!item)
          : [];
      });
      searched = true;
      officialSearched = true;
    } catch { /* The public-link route below can still find an indexed exact post. */ }
  }
  if (!candidates.length) {
    const publicLinks = await discoverXFromPublicDiscussions(input).catch(() => ({ searched: false, candidates: [] as TopicCandidate[] }));
    searched ||= publicLinks.searched && publicLinks.candidates.length > 0;
    candidates = publicLinks.candidates;
  }
  return { searched: searched || officialSearched, candidates: dedupeCandidates(candidates) };
}

const hnHit = z.object({ objectID: z.string(), author: z.string(), created_at_i: z.number().int(), comment_text: z.string().optional() }).passthrough();
const hnResponse = z.object({ hits: z.array(hnHit) }).passthrough();

function htmlText(value: string) {
  return load(`<div>${value}</div>`).text().replace(/\s+/gu, ' ').trim();
}

async function discoverHackerNews(input: Pick<TopicInput, 'query' | 'aliases'> & { from: string; to: string }): Promise<ConnectedDiscovery> {
  const terms = topicConnectorTerms(input.query, input.aliases);
  const start = Math.floor(beijingDayBounds(input.from).start.getTime() / 1000);
  const end = Math.floor(beijingDayBounds(input.to).end.getTime() / 1000) - 1;
  const settled = await Promise.allSettled(terms.slice(0, 4).map(async term => {
    const api = new URL('https://hn.algolia.com/api/v1/search');
    api.searchParams.set('query', term);
    api.searchParams.set('tags', 'comment');
    api.searchParams.set('hitsPerPage', '20');
    api.searchParams.set('numericFilters', `created_at_i>=${start},created_at_i<=${end}`);
    return hnResponse.parse(await fetchJson(api)).hits;
  }));
  const successes = settled.filter((item): item is PromiseFulfilledResult<z.infer<typeof hnHit>[]> => item.status === 'fulfilled');
  if (!successes.length) throw new ConnectorError('network');
  const candidates = successes.flatMap(result => result.value).flatMap(hit => {
    if (!hit.comment_text) return [];
    const candidate = datedCandidate(`https://news.ycombinator.com/item?id=${hit.objectID}`, hit.author, htmlText(hit.comment_text), new Date(hit.created_at_i * 1000), terms);
    return candidate ? [candidate] : [];
  });
  return { searched: true, candidates: dedupeCandidates(candidates).slice(0, 6) };
}

const lemmyCreator = z.object({ name: z.string() }).passthrough();
const lemmyPostView = z.object({
  post: z.object({ id: z.number().int(), name: z.string(), body: z.string().optional(), published: z.string(), removed: z.boolean().optional(), deleted: z.boolean().optional() }).passthrough(),
  creator: lemmyCreator,
}).passthrough();
const lemmyCommentView = z.object({
  comment: z.object({ id: z.number().int(), content: z.string(), published: z.string(), removed: z.boolean().optional(), deleted: z.boolean().optional() }).passthrough(),
  creator: lemmyCreator,
}).passthrough();
const lemmySearch = z.object({ posts: z.array(lemmyPostView).optional(), comments: z.array(lemmyCommentView).optional() }).passthrough();

async function discoverLemmy(input: Pick<TopicInput, 'query' | 'aliases'> & { from: string; to: string }): Promise<ConnectedDiscovery> {
  const terms = topicConnectorTerms(input.query, input.aliases);
  const start = beijingDayBounds(input.from).start.getTime(), end = beijingDayBounds(input.to).end.getTime();
  const settled = await Promise.allSettled(terms.slice(0, 2).flatMap(term => (['Comments', 'Posts'] as const).map(async type_ => {
    const api = new URL('https://lemmy.world/api/v3/search');
    api.searchParams.set('q', term); api.searchParams.set('type_', type_);
    api.searchParams.set('listing_type', 'All'); api.searchParams.set('sort', 'New'); api.searchParams.set('limit', '20');
    return lemmySearch.parse(await fetchJson(api));
  })));
  const successes = settled.filter((item): item is PromiseFulfilledResult<z.infer<typeof lemmySearch>> => item.status === 'fulfilled');
  if (!successes.length) throw new ConnectorError('network');
  const candidates: TopicCandidate[] = [];
  for (const result of successes) {
    for (const view of result.value.comments ?? []) {
      if (view.comment.removed || view.comment.deleted || !view.comment.content.trim()) continue;
      const date = new Date(view.comment.published);
      if (date.getTime() < start || date.getTime() >= end) continue;
      const candidate = datedCandidate(`https://lemmy.world/comment/${view.comment.id}`, view.creator.name, view.comment.content, date, terms);
      if (candidate) candidates.push(candidate);
    }
    for (const view of result.value.posts ?? []) {
      if (view.post.removed || view.post.deleted || !view.post.body?.trim()) continue;
      const date = new Date(view.post.published);
      if (date.getTime() < start || date.getTime() >= end) continue;
      const candidate = datedCandidate(`https://lemmy.world/post/${view.post.id}`, view.creator.name, view.post.body, date, terms);
      if (candidate) candidates.push(candidate);
    }
  }
  return { searched: true, candidates: dedupeCandidates(candidates).slice(0, 6) };
}

interface AgentReachSocialTarget {
  channel: 'github' | 'v2ex';
  url: string;
  kind: 'issue' | 'pull' | 'topic';
  identity: string;
}

interface AgentReachSocialEntry {
  author: string;
  date: Date;
  body: string;
  url: string;
  title: string;
}

function agentReachSocialTarget(value: string | undefined): AgentReachSocialTarget | null {
  const url = publicCrawlCitationUrl(value);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  if (host === 'github.com' || host === 'www.github.com') {
    const match = url.pathname.match(/^\/([\w.-]+)\/([\w.-]+)\/(issues|pull)\/(\d{1,20})\/?$/u);
    if (!match) return null;
    const [, owner, repo, type, number] = match;
    return {
      channel: 'github', kind: type === 'pull' ? 'pull' : 'issue', identity: `${owner!.toLowerCase()}/${repo!.toLowerCase()}#${number}`,
      url: `https://github.com/${owner}/${repo}/${type}/${number}`,
    };
  }
  if (host === 'v2ex.com' || host === 'www.v2ex.com') {
    const match = url.pathname.match(/^\/t\/(\d{1,20})\/?$/u);
    if (!match) return null;
    return { channel: 'v2ex', kind: 'topic', identity: match[1]!, url: `https://www.v2ex.com/t/${match[1]}` };
  }
  return null;
}

function agentReachDate(value: string | number | undefined): Date | null {
  if (value === undefined) return null;
  const date = typeof value === 'number' ? new Date(value * 1000) : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function githubIssueBody(item: AgentReachItem) {
  const text = item.text ?? '';
  // Agent-Reach appends comments as "\n@author: body" but the normalized item
  // does not retain per-comment timestamps. Keep only the issue/PR body whose
  // author and creation time are unambiguous.
  const comment = text.search(/\n@[^:\n]{1,100}:\s/u);
  return (comment >= 0 ? text.slice(0, comment) : text).trim();
}

function agentReachEntries(target: AgentReachSocialTarget, item: AgentReachItem): AgentReachSocialEntry[] {
  if (target.channel === 'github') {
    const returned = agentReachSocialTarget(item.url);
    const date = agentReachDate(item.publishedAt);
    const author = item.author?.trim();
    const body = githubIssueBody(item);
    if (!returned || returned.channel !== 'github' || returned.identity !== target.identity || !date || !author || !body) return [];
    return [{
      author, date, body, url: target.url,
      title: `${target.kind === 'pull' ? 'GitHub PR' : 'GitHub Issue'} · ${(item.title ?? target.identity).slice(0, 180)}`,
    }];
  }
  const raw = item.raw;
  if (!raw || (raw.topic.id !== undefined && String(raw.topic.id) !== target.identity)) return [];
  const entries: AgentReachSocialEntry[] = [];
  const topicAuthor = raw.topic.member?.username?.trim() || item.author?.trim();
  const topicDate = agentReachDate(raw.topic.created) ?? agentReachDate(item.publishedAt);
  const topicBody = [raw.topic.content, item.title].map(value => value?.trim()).filter(Boolean).join('\n');
  if (topicAuthor && topicDate && topicBody) {
    entries.push({ author: topicAuthor, date: topicDate, body: topicBody, url: target.url,
      title: `V2EX · ${(item.title ?? `topic #${target.identity}`).slice(0, 220)}` });
  }
  for (const reply of raw.replies.slice(0, 60)) {
    const author = reply.member?.username?.trim();
    const date = agentReachDate(reply.created);
    const body = reply.content?.trim();
    if (author && date && body) {
      entries.push({ author, date, body, url: target.url,
        title: `V2EX · ${(item.title ?? `topic #${target.identity}`).slice(0, 220)}` });
    }
  }
  return entries;
}

function selectAgentReachEntry(entries: AgentReachSocialEntry[], candidate?: TopicCandidate) {
  if (!candidate) return entries[0];
  const speaker = foldTopicText(candidate.speaker), quote = foldTopicText(candidate.quote);
  return entries.find(entry => foldTopicText(entry.author) === speaker &&
    foldTopicText(entry.body).includes(quote) &&
    (!candidate.dateHint || publicationDate(entry.date) === candidate.dateHint)) ??
    entries.find(entry => foldTopicText(entry.author) === speaker && foldTopicText(entry.body).includes(quote));
}

async function readAgentReachSocialSource(target: AgentReachSocialTarget, candidate?: TopicCandidate, invoke: AgentReachInvoke = invokeAgentReach): Promise<ConnectedTopicRead> {
  let response: AgentReachResponse;
  try { response = await invoke({ channel: target.channel, action: 'read', target: target.url, timeoutMs: 15_000 }); }
  catch (error) { fail(error); }
  const entries = response.items.slice(0, 1).flatMap(item => agentReachEntries(target, item));
  const selected = selectAgentReachEntry(entries, candidate);
  if (!selected) throw new ConnectorError('empty_content');
  return {
    sourceTitle: selected.title,
    rawText: labeledLines(selected.author, htmlText(selected.body)).slice(0, 40_000),
    verifiedPublishedAt: publicationDate(selected.date),
    sourcePublishedAt: selected.date.toISOString(),
    finalUrl: selected.url,
    topicSourceKind: 'social',
  };
}

/** Discover exact GitHub / V2EX threads with Agent-Reach, then derive quotes only from source reads. */
export async function discoverAgentReachSocialCandidates(
  input: Pick<TopicInput, 'query' | 'aliases'> & { from: string; to: string },
  invoke: AgentReachInvoke = invokeAgentReach,
): Promise<ConnectedDiscovery> {
  if (invoke === invokeAgentReach && !agentReachConfigured()) return { searched: false, candidates: [] };
  const terms = topicConnectorTerms(input.query, input.aliases);
  const start = beijingDayBounds(input.from).start.getTime(), end = beijingDayBounds(input.to).end.getTime();
  const subject = terms.slice(0, 4).join(' ');
  const searches = await Promise.allSettled([
    invoke({ channel: 'web', action: 'search', limit: 6, timeoutMs: 15_000,
      query: `${subject} site:github.com issue discussion` }),
    invoke({ channel: 'web', action: 'search', limit: 6, timeoutMs: 15_000,
      query: `${subject} site:v2ex.com/t discussion` }),
  ]);
  const successful = searches.filter((result): result is PromiseFulfilledResult<AgentReachResponse> => result.status === 'fulfilled');
  if (!successful.length) return { searched: false, candidates: [] };

  const targets: AgentReachSocialTarget[] = [];
  const seen = new Set<string>();
  let github = 0, v2ex = 0;
  for (const item of successful.flatMap(result => result.value.items)) {
    const target = agentReachSocialTarget(item.url);
    if (!target || seen.has(`${target.channel}:${target.identity}`)) continue;
    const indexedDate = agentReachDate(item.publishedAt);
    if (indexedDate && (indexedDate.getTime() < start || indexedDate.getTime() >= end)) continue;
    if (target.channel === 'github' && github >= 2) continue;
    if (target.channel === 'v2ex' && v2ex >= 1) continue;
    seen.add(`${target.channel}:${target.identity}`);
    targets.push(target);
    if (target.channel === 'github') github++; else v2ex++;
    if (targets.length >= 3) break;
  }
  if (!targets.length) return { searched: true, candidates: [] };

  const loaded = await Promise.allSettled(targets.map(async target => {
    const response = await invoke({ channel: target.channel, action: 'read', target: target.url, timeoutMs: 15_000 });
    return response.items.slice(0, 1).flatMap(item => agentReachEntries(target, item));
  }));
  const candidates = loaded.flatMap(result => result.status === 'fulfilled' ? result.value : []).flatMap(entry => {
    if (entry.date.getTime() < start || entry.date.getTime() >= end) return [];
    const candidate = datedCandidate(entry.url, entry.author, htmlText(entry.body), entry.date, terms);
    return candidate ? [candidate] : [];
  });
  return { searched: true, candidates: dedupeCandidates(candidates, 6) };
}

async function discoverXFromPublicDiscussions(input: Pick<TopicInput, 'query' | 'aliases'> & { from: string; to: string }): Promise<ConnectedDiscovery> {
  const terms = topicConnectorTerms(input.query, input.aliases);
  const start = beijingDayBounds(input.from).start.getTime(), end = beijingDayBounds(input.to).end.getTime();
  const hn = Promise.allSettled(terms.slice(0, 4).map(async term => {
    const api = new URL('https://hn.algolia.com/api/v1/search');
    api.searchParams.set('query', term); api.searchParams.set('tags', 'comment'); api.searchParams.set('hitsPerPage', '50');
    api.searchParams.set('numericFilters', `created_at_i>=${Math.floor(start / 1000)},created_at_i<=${Math.floor(end / 1000) - 1}`);
    return hnResponse.parse(await fetchJson(api)).hits;
  }));
  const lemmy = Promise.allSettled(terms.slice(0, 2).map(async term => {
    const api = new URL('https://lemmy.world/api/v3/search');
    api.searchParams.set('q', term); api.searchParams.set('type_', 'Comments'); api.searchParams.set('listing_type', 'All');
    api.searchParams.set('sort', 'New'); api.searchParams.set('limit', '50');
    return lemmySearch.parse(await fetchJson(api));
  }));
  const [hnSettled, lemmySettled] = await Promise.all([hn, lemmy]);
  const texts: string[] = [
    ...hnSettled.flatMap(item => item.status === 'fulfilled' ? item.value.map(hit => htmlText(hit.comment_text ?? '')) : []),
    ...lemmySettled.flatMap(item => item.status === 'fulfilled'
      ? (item.value.comments ?? []).map(view => view.comment.content) : []),
  ];
  const searched = hnSettled.some(item => item.status === 'fulfilled') || lemmySettled.some(item => item.status === 'fulfilled');
  const links = new Set<string>();
  for (const text of texts) {
    for (const match of text.matchAll(/https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:[A-Za-z0-9_]{1,15}\/status|i\/(?:web\/)?status)\/\d{1,20}(?:\/[^\s"'<>)\]}]*)?/giu)) {
      const url = publicCrawlCitationUrl(match[0]);
      if (url && isXPostUrl(url.href)) links.add(url.href);
      if (links.size >= 6) break;
    }
    if (links.size >= 6) break;
  }
  const loaded = await Promise.allSettled([...links].map(async link => {
    const post = await readX(new URL(link));
    const published = post.sourcePublishedAt ? new Date(post.sourcePublishedAt) : new Date(NaN);
    if (published.getTime() < start || published.getTime() >= end) return undefined;
    const lines = post.rawText.split('\n');
    const separator = lines[0]?.indexOf(': ') ?? -1;
    if (separator < 1) return undefined;
    const speaker = lines[0]!.slice(0, separator);
    const body = lines.map(line => line.startsWith(`${speaker}: `) ? line.slice(speaker.length + 2) : line).join(' ');
    return datedCandidate(post.finalUrl ?? link, speaker, body, published, terms);
  }));
  return { searched, candidates: dedupeCandidates(loaded.flatMap(item => item.status === 'fulfilled' && item.value ? [item.value] : [])) };
}

async function discoverSocial(input: Pick<TopicInput, 'query' | 'aliases'> & { from: string; to: string }): Promise<ConnectedDiscovery> {
  const results = await Promise.allSettled([discoverHackerNews(input), discoverLemmy(input), discoverAgentReachSocialCandidates(input)]);
  const successes = results.filter((item): item is PromiseFulfilledResult<ConnectedDiscovery> => item.status === 'fulfilled' && item.value.searched);
  if (!successes.length) throw new ConnectorError('network');
  return { searched: true, candidates: dedupeCandidates(successes.flatMap(item => item.value.candidates)) };
}

interface TranscriptCue { speaker: string; text: string }
export function parseLabeledTranscript(raw: string): TranscriptCue[] {
  const cues: TranscriptCue[] = [];
  const cleanSpeaker = (value: string) => value.replace(/<[^>]+>/g, '').replace(/[:：\n\r]/g, ' ').replace(/\s+/g, ' ').trim();
  const push = (speaker: string, text: string) => {
    const name = cleanSpeaker(speaker), body = text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (!/^[\p{L}][\p{L}\p{N} .&'’_-]{0,79}$/u.test(name) || body.length < 2 || /^(?:https?:\/\/|www\.)/iu.test(body)) return;
    for (const statement of splitSentences(body)) if (statement.length >= 2) cues.push({ speaker: name, text: statement });
  };
  if (/^\s*WEBVTT/mu.test(raw) || /\d{2}:\d{2}:\d{2}[,.]\d{3}\s+-->/u.test(raw)) {
    for (const block of raw.split(/\r?\n\s*\r?\n/u)) {
      const lines = block.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
      const payload = lines.filter((line, index) => !/^WEBVTT\b/iu.test(line) && !/^NOTE\b/iu.test(line)
        && !/^\d+$/u.test(line) && !/\d{2}:\d{2}:\d{2}[,.]\d{3}\s+-->/u.test(line) && !(index === 0 && lines.length > 1 && /^\d+$/u.test(lines[0]!)));
      if (!payload.length) continue;
      let speaker = '';
      const text: string[] = [];
      for (const line of payload) {
        const voice = line.match(/^<v(?:\.[^ ]+)*\s+([^>]+)>(.*)$/u);
        if (voice) { speaker = voice[1]!; text.push(voice[2]!); continue; }
        const labeled = line.match(/^([^:：]{1,60})[:：]\s*(.+)$/u);
        if (labeled && !/^(?:\d+|https?)$/iu.test(labeled[1]!.trim())) { push(labeled[1]!, labeled[2]!); speaker = ''; continue; }
        if (speaker) text.push(line);
      }
      if (speaker && text.join(' ').trim()) push(speaker, text.join(' '));
    }
    return cues;
  }
  for (const line of raw.split(/\r?\n/u)) {
    const match = line.trim().match(/^([^:：]{1,60})[:：]\s*(.+)$/u);
    if (!match || /^(?:\d+|https?)$/iu.test(match[1]!.trim())) continue;
    push(match[1]!, match[2]!);
  }
  return cues;
}

function labeledText(cues: TranscriptCue[]) {
  return cues.map(cue => `${cue.speaker}: ${cue.text}`).join('\n');
}

function transcriptCandidates(url: string, title: string, publishedAt: Date, cues: TranscriptCue[], terms: readonly string[], max = 3) {
  const candidates: TopicCandidate[] = [];
  for (const cue of cues) {
    const quote = extractOpinionQuote(cue.text, terms);
    if (!quote) continue;
    const candidate = datedCandidate(url, cue.speaker, quote, publishedAt, terms);
    if (candidate) candidates.push(candidate);
    if (candidates.length >= max) break;
  }
  return candidates;
}

const appleSearch = z.object({ results: z.array(z.object({
  wrapperType: z.string().optional(), kind: z.string().optional(), trackId: z.number().int().optional(), collectionId: z.number().int().optional(),
  trackName: z.string().optional(), collectionName: z.string().optional(), releaseDate: z.string().optional(), trackViewUrl: z.string().optional(),
  feedUrl: z.string().url().optional(), episodeGuid: z.string().optional(), episodeUrl: z.string().optional(),
}).passthrough()) }).passthrough();
type AppleSearchResult = z.infer<typeof appleSearch>['results'][number];

interface AppleEpisode { trackId: number; collectionId: number; trackName: string; collectionName: string; releaseDate: string; trackViewUrl: string; feedUrl: string; episodeGuid?: string; episodeUrl?: string }

function completeAppleEpisode(item: AppleSearchResult, fallbackFeedUrl?: string): AppleEpisode | null {
  const feedUrl = item.feedUrl ?? fallbackFeedUrl;
  return feedUrl && item.trackId !== undefined && item.collectionId !== undefined && item.trackName && item.collectionName
    && item.releaseDate && item.trackViewUrl
    ? { trackId: item.trackId, collectionId: item.collectionId, trackName: item.trackName, collectionName: item.collectionName,
      releaseDate: item.releaseDate, trackViewUrl: item.trackViewUrl, feedUrl, episodeGuid: item.episodeGuid, episodeUrl: item.episodeUrl }
    : null;
}

const appleEpisodeCache = new Map<string, { expires: number; read: ConnectedTopicRead; fullText: string }>();

function appleIdentity(url: URL) {
  if (url.hostname.toLowerCase() !== 'podcasts.apple.com') return null;
  const collectionId = url.pathname.match(/\/id(\d+)(?:\/|$)/u)?.[1];
  const trackId = url.searchParams.get('i');
  return collectionId && trackId && /^\d{1,20}$/u.test(collectionId) && /^\d{1,20}$/u.test(trackId)
    ? { collectionId: Number(collectionId), trackId: Number(trackId) } : null;
}

function feedItems(xml: string) {
  const $ = load(xml, { xmlMode: true });
  const channelTitle = $('channel > title').first().text().trim();
  const items = $('item').toArray().map(node => {
    const item = $(node);
    const transcript = item.find('podcast\\:transcript').toArray().flatMap(entry => {
      const url = $(entry).attr('url'); const type = $(entry).attr('type') ?? ''; const language = $(entry).attr('language') ?? '';
      return url && /^(?:text\/|application\/(?:json|x-subrip))/iu.test(type) ? [{ url, type, language }] : [];
    });
    return { title: item.find('title').first().text().trim(), guid: item.find('guid').first().text().trim(),
      enclosure: item.find('enclosure').attr('url') ?? '', pubDate: item.find('pubDate').first().text().trim(), transcript };
  });
  return { channelTitle, items };
}

function sameGuid(left: string | undefined, right: string) {
  if (!left || !right) return false;
  const normalize = (value: string) => value.trim().toLowerCase().replace(/^gid:\/\/podcastindex\.org\/[^/]+\//u, '');
  return normalize(left) === normalize(right) || normalize(left).endsWith(`/${right.trim().toLowerCase()}`);
}

async function loadAppleTranscriptByFeed(episode: AppleEpisode, timeoutMs = 9_000): Promise<{ read: ConnectedTopicRead; fullText: string }> {
  const feed = await readPublicText(new URL(episode.feedUrl), timeoutMs);
  if (!/xml|rss|atom/iu.test(feed.mime) && !feed.body.includes('<item')) throw new ConnectorError('unsupported_format');
  const parsed = feedItems(feed.body);
  const releaseDay = publicationDate(new Date(episode.releaseDate));
  const item = parsed.items.find(entry => {
    const day = entry.pubDate && Number.isFinite(Date.parse(entry.pubDate)) ? publicationDate(new Date(entry.pubDate)) : '';
    const titleMatch = foldTopicText(entry.title) === foldTopicText(episode.trackName) && day === releaseDay;
    const enclosureMatch = !!entry.enclosure && !!episode.episodeUrl && sourceKey(entry.enclosure) === sourceKey(episode.episodeUrl);
    return sameGuid(entry.guid, episode.episodeGuid ?? '') || enclosureMatch || titleMatch;
  });
  if (!item) throw new ConnectorError('not_found');
  if (!item.transcript.length) throw new ConnectorError('unsupported_format');
  if (!entryDate(item.pubDate)) throw new ConnectorError('empty_content');
  const published = new Date(item.pubDate);
  for (const transcript of item.transcript) {
    try {
      const document = await readPublicText(new URL(transcript.url), timeoutMs);
      const cues = parseLabeledTranscript(document.body);
      if (!cues.length) continue;
      const fullText = labeledText(cues);
      return {
        fullText,
        read: {
          sourceTitle: `${parsed.channelTitle || episode.collectionName} · ${item.title || episode.trackName}`,
          rawText: fullText.slice(0, 40_000), verifiedPublishedAt: publicationDate(published),
          sourcePublishedAt: published.toISOString(), finalUrl: publicCrawlCitationUrl(episode.trackViewUrl)?.href,
          topicSourceKind: 'transcript',
        },
      };
    } catch { /* Try another officially declared transcript format. */ }
  }
  throw new ConnectorError('empty_content');
}

function entryDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime());
}

async function appleEpisode(url: URL): Promise<AppleEpisode> {
  const identity = appleIdentity(url);
  if (!identity) throw new ConnectorError('unsupported_format');
  const api = new URL('https://itunes.apple.com/lookup');
  api.searchParams.set('id', String(identity.collectionId)); api.searchParams.set('entity', 'podcastEpisode'); api.searchParams.set('limit', '200');
  const response = appleSearch.parse(await fetchJson(api, {}, 6 * 1024 * 1024));
  const feedUrl = response.results.find(item => item.kind === 'podcast')?.feedUrl ?? response.results.find(item => item.feedUrl)?.feedUrl;
  const episode = response.results.map(item => completeAppleEpisode(item, feedUrl)).find(item => item?.trackId === identity.trackId);
  if (!feedUrl || !episode) throw new ConnectorError('not_found');
  return episode;
}

async function readAppleTranscript(url: URL, candidate?: TopicCandidate): Promise<ConnectedTopicRead> {
  const identity = appleIdentity(url); if (!identity) throw new ConnectorError('unsupported_format');
  const cacheKey = `apple:${identity.collectionId}:${identity.trackId}`;
  const cached = appleEpisodeCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return selectTranscriptRead(cached.read, cached.fullText, candidate);
  const episode = await appleEpisode(url);
  const loaded = await loadAppleTranscriptByFeed(episode).catch(error => fail(error));
  if (appleEpisodeCache.size >= 20) appleEpisodeCache.delete(appleEpisodeCache.keys().next().value!);
  appleEpisodeCache.set(cacheKey, { expires: Date.now() + 10 * 60_000, ...loaded });
  return selectTranscriptRead(loaded.read, loaded.fullText, candidate);
}

function selectTranscriptRead(read: ConnectedTopicRead, fullText: string, candidate?: TopicCandidate): ConnectedTopicRead {
  if (!candidate) return { ...read, rawText: fullText.slice(0, 40_000) };
  const lines = fullText.split('\n');
  const index = lines.findIndex(line => foldTopicText(line).includes(foldTopicText(candidate.quote)));
  if (index < 0) return { ...read, rawText: fullText.slice(0, 40_000) };
  return { ...read, rawText: lines.slice(Math.max(0, index - 3), index + 4).join('\n').slice(0, 40_000) };
}

async function discoverAppleTranscripts(input: Pick<TopicInput, 'query' | 'aliases'> & { from: string; to: string }): Promise<ConnectedDiscovery> {
  const terms = topicConnectorTerms(input.query, input.aliases);
  const settled = await Promise.allSettled(terms.slice(0, 4).map(async term => {
    const api = new URL('https://itunes.apple.com/search');
    api.searchParams.set('term', term); api.searchParams.set('entity', 'podcastEpisode'); api.searchParams.set('limit', '30');
    return appleSearch.parse(await fetchJson(api, {}, 6 * 1024 * 1024)).results;
  }));
  const successes = settled.filter((item): item is PromiseFulfilledResult<z.infer<typeof appleSearch>['results']> => item.status === 'fulfilled');
  if (!successes.length) throw new ConnectorError('network');
  const start = beijingDayBounds(input.from).start.getTime(), end = beijingDayBounds(input.to).end.getTime();
  const unique = new Map<number, AppleEpisode>();
  for (const raw of successes.flatMap(result => result.value)) {
    const episode = completeAppleEpisode(raw);
    const date = episode ? new Date(episode.releaseDate).getTime() : NaN;
    if (!episode || !Number.isFinite(date) || date < start || date >= end || unique.has(episode.trackId)) continue;
    unique.set(episode.trackId, episode);
  }
  const recent = [...unique.values()].sort((left, right) => Date.parse(right.releaseDate) - Date.parse(left.releaseDate)).slice(0, 6);
  const loaded = await Promise.allSettled(recent.map(async episode => {
    const transcript = await loadAppleTranscriptByFeed(episode, 7_000);
    const url = publicCrawlCitationUrl(episode.trackViewUrl)?.href;
    if (!url) return [];
    const candidates = transcriptCandidates(url, episode.trackName, new Date(episode.releaseDate), parseLabeledTranscript(transcript.fullText), terms, 1);
    if (candidates[0]) {
      const identity = appleIdentity(new URL(url));
      if (identity) appleEpisodeCache.set(`apple:${identity.collectionId}:${identity.trackId}`,
        { expires: Date.now() + 10 * 60_000, ...transcript });
    }
    return candidates;
  }));
  return { searched: true, candidates: dedupeCandidates(loaded.flatMap(item => item.status === 'fulfilled' ? item.value : [])).slice(0, 6) };
}

const hnItemSchema = z.object({ id: z.number().int(), type: z.string(), by: z.string().optional(), time: z.number().int().optional(), text: z.string().optional(), title: z.string().optional(), dead: z.boolean().optional(), deleted: z.boolean().optional() }).passthrough();

async function readHackerNews(url: URL): Promise<ConnectedTopicRead> {
  const id = url.searchParams.get('id') ?? url.pathname.match(/\/item\/(\d+)/u)?.[1];
  if (!id || !/^\d{1,20}$/u.test(id)) throw new ConnectorError('unsupported_format');
  const item = hnItemSchema.parse(await fetchJson(new URL(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)));
  if (item.dead || item.deleted || !item.text || !item.by || !item.time) throw new ConnectorError(item.dead || item.deleted ? 'not_found' : 'empty_content');
  const published = new Date(item.time * 1000);
  return { sourceTitle: item.title ? `Hacker News · ${item.title.slice(0, 220)}` : `Hacker News · comment #${id}`,
    rawText: labeledLines(item.by, htmlText(item.text)), verifiedPublishedAt: publicationDate(published), sourcePublishedAt: published.toISOString(),
    finalUrl: `https://news.ycombinator.com/item?id=${id}`, topicSourceKind: 'social' };
}

const lemmyComment = z.object({ comment_view: lemmyCommentView }).passthrough();
const lemmyPost = z.object({ post_view: lemmyPostView }).passthrough();

async function readLemmy(url: URL): Promise<ConnectedTopicRead> {
  const match = url.pathname.match(/^\/(comment|post)\/(\d+)\/?$/u);
  if (!match) throw new ConnectorError('unsupported_format');
  const [, kind, id] = match;
  if (kind === 'comment') {
    const view = lemmyComment.parse(await fetchJson(new URL(`https://lemmy.world/api/v3/comment?id=${id}`))).comment_view;
    if (view.comment.removed || view.comment.deleted || !view.comment.content.trim()) throw new ConnectorError('not_found');
    const published = new Date(view.comment.published);
    return { sourceTitle: 'Lemmy · comment', rawText: labeledLines(view.creator.name, view.comment.content),
      verifiedPublishedAt: publicationDate(published), sourcePublishedAt: published.toISOString(), finalUrl: url.href, topicSourceKind: 'social' };
  }
  const view = lemmyPost.parse(await fetchJson(new URL(`https://lemmy.world/api/v3/post?id=${id}`))).post_view;
  if (view.post.removed || view.post.deleted || !view.post.body?.trim()) throw new ConnectorError('empty_content');
  const published = new Date(view.post.published);
  return { sourceTitle: `Lemmy · ${view.post.name.slice(0, 220)}`, rawText: labeledLines(view.creator.name, view.post.body),
    verifiedPublishedAt: publicationDate(published), sourcePublishedAt: published.toISOString(), finalUrl: url.href, topicSourceKind: 'social' };
}

export async function discoverConnectedTopicCandidates(input: Pick<TopicInput, 'query' | 'aliases'> & { kind: TopicSourceKind; from: string; to: string }): Promise<ConnectedDiscovery> {
  if (input.kind === 'x') return discoverX(input);
  if (input.kind === 'social') return discoverSocial(input);
  if (input.kind === 'transcript') return discoverAppleTranscripts(input);
  return { searched: false, candidates: [] };
}

export async function readConnectedTopicSource(
  url: URL,
  candidate?: TopicCandidate,
  dependencies: { agentReach?: AgentReachInvoke } = {},
): Promise<ConnectedTopicRead | null> {
  if (isXPostUrl(url.href)) return readX(url);
  const agentReachTarget = agentReachSocialTarget(url.href);
  if (agentReachTarget && (dependencies.agentReach || agentReachConfigured())) {
    try { return await readAgentReachSocialSource(agentReachTarget, candidate, dependencies.agentReach); }
    catch { return null; }
  }
  const host = url.hostname.toLowerCase();
  if (host === 'news.ycombinator.com' && url.pathname === '/item') return readHackerNews(url);
  if (host === 'lemmy.world' && /^\/(?:comment|post)\/\d+\/?$/u.test(url.pathname)) return readLemmy(url);
  if (host === 'podcasts.apple.com' && appleIdentity(url)) return readAppleTranscript(url, candidate);
  return null;
}

const speechVerb = '(?:said|says|stated|wrote|told|added|表示|指出|认为|称|强调|写道)';

/** Which of the tracked names this text actually mentions, surname included only after a full name. */
function trackedMentions(text: string, names: readonly string[]): string[] {
  const folded = foldTopicText(text);
  return names.filter(name => {
    const key = foldTopicText(name);
    if (folded.includes(key)) return true;
    const words = name.trim().split(/\s+/u);
    return words.length >= 2 && folded.includes(foldTopicText(words.at(-1)!));
  });
}

/**
 * Locate statements attributed to a tracked person in a publisher feed's own
 * prose. Neither the quote nor the attribution is inferred: the sentence must
 * carry the person's name and an explicit speech verb.
 */
export async function discoverLeaderFeedCandidates(
  input: { leaderName: string; leaderNameCn?: string | null; aliases?: readonly string[]; from: string; to: string },
  deps: { fetch?: (url: URL) => Promise<{ body: string; mime: string }> } = {},
): Promise<{ searched: boolean; candidates: TopicCandidate[] }> {
  const names = [...new Set([input.leaderName, input.leaderNameCn, ...(input.aliases ?? [])]
    .flatMap(name => name?.trim() ? [name.trim()] : []))].filter(name => name.length >= 2 && name.length <= 100);
  if (!names.length) return { searched: false, candidates: [] };
  const start = beijingDayBounds(input.from).start.getTime(), end = beijingDayBounds(input.to).end.getTime();
  const fetcher = deps.fetch ?? (async (url: URL) => {
    const feed = await readPublicText(url, 9_000);
    return { body: feed.body, mime: feed.mime };
  });
  const settled = await Promise.allSettled(TOPIC_FEEDS.media.map(async feed => {
    const { body, mime } = await fetcher(new URL(feed));
    if (!/xml|rss|atom/iu.test(mime) && !body.includes('<item')) throw new ConnectorError('unsupported_format');
    const $ = load(body, { xmlMode: true });
    return $('item').toArray().slice(0, 60).flatMap(node => {
      const item = $(node);
      const link = publicCrawlCitationUrl(item.find('link').first().text().trim());
      const rawDate = item.find('pubDate').first().text().trim() || item.find('published').first().text().trim();
      const date = new Date(rawDate);
      if (!link || !Number.isFinite(date.getTime()) || date.getTime() < start || date.getTime() >= end) return [];
      const title = item.find('title').first().text().trim();
      const prose = htmlText(item.find('description').first().text() || item.find('content\\:encoded').first().text())
        .replace(/\s+/gu, ' ').trim();
      if (!trackedMentions(`${title}\n${prose}`, names).length) return [];
      const headline = colonAttributedStatement(title);
      const headlineSpeaker = headline ? trackedMentions(headline.speaker, names)[0] : undefined;
      if (headline && headlineSpeaker && headline.quote.length >= 10) {
        return [{ url: link.href, speaker: headlineSpeaker, quote: headline.quote, dateHint: publicationDate(date) }];
      }
      const sentences = prose.match(/[^.!?。！？]+[.!?。！？]?/gu) ?? [];
      const found: TopicCandidate[] = [];
      for (const sentence of sentences) {
        const speaker = trackedMentions(sentence, names)[0];
        if (!speaker) continue;
        // English: "Quote, said Name"  |  Chinese: "Name表示：“Quote”"
        const english = sentence.match(new RegExp(`^(?<quote>[^,;]{12,500}?)[,;]\\s*${speechVerb}\\s+(?<speaker>[^,;]{2,60})$`, 'iu'));
        const chinese = sentence.match(new RegExp(`^(?<speaker>[^,，。;；]{2,60}?)\\s*${speechVerb}\\s*[：:，,]?\\s*[“「『"]?(?<quote>.{12,500}?)[”」』"]?[。]?$`, 'u'));
        const quote = (english?.groups?.quote ?? chinese?.groups?.quote ?? '').trim().replace(/^[“「『"]|[”」』"]$/gu, '');
        if (!quote || !trackedMentions(`${english?.groups?.speaker ?? ''}${chinese?.groups?.speaker ?? ''}${sentence}`, [speaker]).length) continue;
        found.push({ url: link.href, speaker, quote, dateHint: publicationDate(date) });
      }
      return found;
    });
  }));
  const successes = settled.filter((result): result is PromiseFulfilledResult<TopicCandidate[]> => result.status === 'fulfilled');
  return { searched: successes.length > 0, candidates: dedupeCandidates(successes.flatMap(result => result.value), 12) };
}

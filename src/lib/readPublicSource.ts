import { Resolver } from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP } from 'node:net';
import { brotliDecompressSync, gunzipSync, inflateSync } from 'node:zlib';
import { load } from 'cheerio';
import { z } from 'zod';
import { MAX_SOURCE_TEXT } from './manualSourceTypes.ts';
import { manualPublicSourceUrl, sourceKey } from './sourceEvidence.ts';

const resolver = new Resolver({ timeout: 2500, tries: 1 });
const blocked = new BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(network, prefix);

type ReadResult = { redirect: string } | { body: string; mime: string };
const maxBytes = 3 * 1024 * 1024;

export class PublicTextResponseError extends Error {
  readonly status: number;
  readonly retryAfter?: string;
  constructor(status: number, retryAfter?: string) {
    super(`Source text unavailable (${status})`);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

async function resolvePublicAddresses(host: string, signal: AbortSignal) {
  const local = await resolver.resolve4(host).catch(() => []);
  if (local.length && !local.some(address => blocked.check(address))) return local;

  // Some networks return synthetic private DNS answers for public websites. Pin a public answer from DoH instead.
  const query = new URL('https://dns.google/resolve');
  query.searchParams.set('name', host);
  query.searchParams.set('type', 'A');
  const reply = await fetch(query, { signal, redirect: 'error' });
  if (!reply.ok) throw new Error('Public DNS unavailable');
  const parsed = z.object({
    Answer: z.array(z.object({ type: z.number(), data: z.string() })).optional(),
  }).parse(await reply.json());
  const addresses = parsed.Answer?.filter(record => record.type === 1 && isIP(record.data) === 4)
    .map(record => record.data) ?? [];
  if (!addresses.length || addresses.some(address => blocked.check(address))) throw new Error('Unsupported public address');
  return addresses;
}

export function decodePublicResponse(body: Buffer, contentEncoding: string, limit = maxBytes): Buffer {
  const encodings = contentEncoding.split(',').map(value => value.trim().toLowerCase()).filter(value => value && value !== 'identity');
  let decoded = body;
  for (const encoding of encodings.reverse()) {
    const current = decoded;
    try {
      if (encoding === 'gzip' || encoding === 'x-gzip') decoded = gunzipSync(current, { maxOutputLength: limit });
      else if (encoding === 'deflate') decoded = inflateSync(current, { maxOutputLength: limit });
      else if (encoding === 'br') decoded = brotliDecompressSync(current, { maxOutputLength: limit });
      else throw new Error('Unsupported source encoding');
    } catch (error) {
      if (error instanceof Error && /(?:greater than|larger than|maxOutputLength|buffer too large)/iu.test(error.message)) {
        throw new Error('Source text too large');
      }
      if (error instanceof Error && /Unsupported source encoding/u.test(error.message)) throw error;
      throw new Error(`Unsupported source encoding (${encoding})`);
    }
    if (decoded.byteLength > limit) throw new Error('Source text too large');
  }
  if (decoded.byteLength > limit) throw new Error('Source text too large');
  return decoded;
}

function readAt(url: URL, address: string, signal: AbortSignal): Promise<ReadResult> {
  const transport = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const request = transport.get(url, {
      family: 4, signal, agent: false, lookup: (_host, _options, callback) => callback(null, address, 4),
      headers: { 'User-Agent': 'BigOld/1.0 (manual source preview)', Accept: 'text/html,text/plain,text/vtt,application/json',
        'Accept-Encoding': 'gzip, deflate, br' },
    }, response => {
      response.once('error', reject);
      const status = response.statusCode ?? 0;
      const location = response.headers.location;
      if (status >= 300 && status < 400 && location) {
        response.destroy();
        resolve({ redirect: location });
        return;
      }
      const mime = String(response.headers['content-type'] ?? '').toLowerCase();
      if (status !== 200 || !/^(text\/|application\/(json|xhtml\+xml|x-subrip|rss\+xml|atom\+xml|xml))/.test(mime)
          || Number(response.headers['content-length']) > maxBytes) {
        response.destroy();
        reject(new PublicTextResponseError(status, response.headers['retry-after']));
        return;
      }
      let bytes = 0;
      const chunks: Buffer[] = [];
      response.on('data', (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > maxBytes) {
          response.destroy(new Error('Source text too large'));
          return;
        }
        chunks.push(chunk);
      });
      response.once('end', () => {
        const contentEncoding = String(response.headers['content-encoding'] ?? '');
        let data: Buffer;
        try {
          data = decodePublicResponse(Buffer.concat(chunks), contentEncoding);
        } catch (error) {
          reject(error);
          return;
        }
        const charset = mime.match(/charset\s*=\s*["']?([\w-]+)/)?.[1] ?? 'utf-8';
        let body: string;
        try {
          body = new TextDecoder(charset).decode(data);
        } catch {
          body = data.toString('utf8');
        }
        resolve({ body, mime });
      });
    });
    request.once('error', reject);
  });
}

async function getPublicText(input: URL, signal: AbortSignal, allowRedirect?: (target: URL) => boolean): Promise<{ body: string; mime: string; finalUrl: URL }> {
  let url = input;
  for (let redirects = 0; redirects < 4; redirects++) {
    if (!manualPublicSourceUrl(url.href)) throw new Error('Unsupported public source');
    const addresses = await resolvePublicAddresses(url.hostname.replace(/\.$/, ''), signal);

    // Pin each validated address so DNS changes cannot move a request onto a private network.
    let result: ReadResult | undefined;
    let lastError: unknown;
    for (const address of addresses.slice(0, 3)) {
      if (signal.aborted) break;
      try {
        result = await readAt(url, address, AbortSignal.any([signal, AbortSignal.timeout(4800)]));
        break;
      } catch (error) {
        if (error instanceof PublicTextResponseError && (error.status === 429 || error.retryAfter)) throw error;
        lastError = error;
      }
    }
    if (!result) throw lastError ?? new Error('Source text unavailable');
    if ('body' in result) return { ...result, finalUrl: url };
    const target = new URL(result.redirect, url);
    if (allowRedirect && !allowRedirect(target)) throw new Error('Unsupported source redirect');
    url = target;
  }
  throw new Error('Too many redirects');
}

// Source connectors sometimes need the complete public document before deciding
// which verified excerpt to keep (for example a long podcast transcript). This
// keeps the same DNS-pinned SSRF protections as the reader used for evidence.
export async function readPublicText(url: URL, timeoutMs = 12_000, allowRedirect?: (target: URL) => boolean) {
  return getPublicText(url, AbortSignal.timeout(timeoutMs), allowRedirect);
}

export function youtubeVideoId(url: URL) {
  const host = url.hostname.toLowerCase();
  let id: string | null = null;
  if (host === 'youtu.be') id = url.pathname.split('/')[1];
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)) {
    if (url.pathname === '/watch') id = url.searchParams.get('v');
    else id = url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)$/)?.[1] ?? null;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

function clock(seconds: number) {
  return new Date(seconds * 1000).toISOString().slice(11, 19);
}

async function youtubeCaptions(html: string, signal: AbortSignal) {
  const match = html.match(/"captionTracks"\s*:\s*(\[.*?\])\s*[,}]/s);
  if (!match) return '';
  try {
    const tracks = JSON.parse(match[1]) as Array<{ baseUrl?: string; languageCode?: string; kind?: string }>;
    const track = tracks.find(item => item.kind !== 'asr') ?? tracks[0];
    if (!track?.baseUrl) return '';
    const captions = new URL(track.baseUrl);
    if (captions.protocol !== 'https:' || captions.hostname !== 'www.youtube.com' || captions.pathname !== '/api/timedtext') return '';
    captions.searchParams.set('fmt', 'json3');
    const { body } = await getPublicText(captions, signal);
    const parsed = z.object({
      events: z.array(z.object({
        tStartMs: z.number().int().nonnegative().max(86_400_000),
        segs: z.array(z.object({ utf8: z.string() })).optional(),
      })),
    }).safeParse(JSON.parse(body));
    return parsed.success ? parsed.data.events.flatMap(event => {
      const text = event.segs?.map(segment => segment.utf8).join('').replace(/\s+/g, ' ').trim();
      return text ? [`[${clock(event.tStartMs / 1000)}] ${text}`] : [];
    }).join('\n') : '';
  } catch {
    return '';
  }
}

// An editor/author meta tag alone never grants first-person attribution. This adapter
// recognizes the original, single-author CEO message template and its signed prose only.
function readSignedGoogleArticle($: ReturnType<typeof load>, url: URL) {
  if (url.origin !== 'https://blog.google' || !/^\/company-news\/inside-google\/message-ceo\/[^/]+\/?$/.test(url.pathname)) return null;
  const bylines = $('.uni-article-hero__author');
  if (bylines.length !== 1 || !bylines.hasClass('uni-article-hero__author--one-author')) return null;
  const names = bylines.find('.uni-article-hero__author-name');
  const name = names.length === 1 ? names.text().trim() : '';
  if (!name) return null;
  const nonProse = 'blockquote, q, figure, aside, [hidden], [aria-hidden=true], .uni-ai-summary';
  const paragraphs = $('article .article-container__content uni-article-paragraph .rich-text p')
    .filter((_, node) => !$(node).closest(nonProse).length && !$(node).find(nonProse).length)
    .map((_, node) => $(node).text().trim().replace(/\s+/g, ' ')).get()
    .join('\n').slice(0, MAX_SOURCE_TEXT).split('\n').filter(Boolean);
  return paragraphs.length ? { name, paragraphs } : null;
}

const articleSchemaTypes = new Set(['Article', 'NewsArticle', 'BlogPosting', 'Report', 'ScholarlyArticle']);

function jsonRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

// Only use metadata nodes that explicitly identify the fetched page.
function pagePublicationRecords($: ReturnType<typeof load>, pageUrl: URL) {
  const pageAddress = (value: unknown) => {
    if (typeof value !== 'string' || !/^(?:https?:\/\/|\/(?!\/))/i.test(value)) return null;
    try {
      const url = new URL(value, pageUrl);
      url.hash = '';
      return url.href;
    } catch {
      return null;
    }
  };
  const pageAddressKey = pageAddress(pageUrl.href);
  const records: { article: Record<string, unknown>; types: string[] }[] = [];
  $('script[type="application/ld+json"]').each((_, script) => {
    let root: unknown;
    try {
      root = JSON.parse($(script).text());
    } catch {
      return;
    }
    for (const entry of Array.isArray(root) ? root : [root]) {
      const graph = jsonRecord(entry)?.['@graph'];
      for (const node of Array.isArray(graph) ? [entry, ...graph] : [entry]) {
        const article = jsonRecord(node);
        if (!article) continue;
        const rawTypes = Array.isArray(article['@type']) ? article['@type'] : [article['@type']];
        const types = rawTypes.flatMap(type => typeof type === 'string' ? [type.replace(/^https?:\/\/schema\.org\//, '')] : []);
        const entity = jsonRecord(article.mainEntityOfPage);
        const ids = [article.url, ...(entity ? [entity['@id'], entity.url] : [article.mainEntityOfPage])].filter(value => value != null);
        if (!ids.length || !ids.every(id => pageAddress(id) === pageAddressKey)) continue;
        records.push({ article, types });
      }
    }
  });
  return records;
}

type TopicPublicKind = 'media' | 'transcript' | 'social';
const topicShape = (types: string[]): TopicPublicKind | undefined => {
  if (types.some(type => /^(?:Analysis|Reportage|Review|Opinion|Background|AskPublic)?NewsArticle$/u.test(type))) return 'media';
  if (types.some(type => type === 'PodcastEpisode' || type === 'VideoObject')) return 'transcript';
  if (types.some(type => type === 'SocialMediaPosting' || type === 'DiscussionForumPosting')) return 'social';
};

function publicationDates(records: ReturnType<typeof pagePublicationRecords>, topicWatch: boolean): string[] {
  return records.flatMap(({ article, types }) => {
    if (typeof article.datePublished !== 'string' || !types.some(type => articleSchemaTypes.has(type)) && !(topicWatch && topicShape(types))) return [];
    const date = article.datePublished.trim();
    return /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(date) ? [date] : [];
  });
}

function signedTopicOrganization(records: ReturnType<typeof pagePublicationRecords>, url: URL): string | null {
  const organization = (value: unknown) => {
    const item = jsonRecord(value);
    const types = Array.isArray(item?.['@type']) ? item['@type'] : [item?.['@type']];
    if (!item || !types.some(type => typeof type === 'string' && /^(?:(?:https?:\/\/schema\.org\/)?(?:Government|Research|Educational|Corporation)?)Organization$/u.test(type)) ||
        typeof item.name !== 'string' || typeof item.url !== 'string' || manualPublicSourceUrl(item.url)?.origin !== url.origin) return null;
    return item.name.trim() || null;
  };
  const names = new Set(records.flatMap(({ article, types }) => {
    if (!types.some(type => type === 'Report' || type === 'ScholarlyArticle' || type === 'Article')) return [];
    const authors = Array.isArray(article.author) ? article.author : [article.author];
    if (authors.length !== 1) return [];
    const author = organization(authors[0]);
    const publisher = organization(article.publisher);
    return author && author === publisher ? [author] : [];
  }));
  return names.size === 1 ? [...names][0] : null;
}

// A page-level timestamp must not be paired with a quote from a sidebar,
// a related article, or an ambiguous list of several articles.
const relatedHeading = /^(?:(?:related|recommended)(?: articles| stories| reading| content)?|read also|相关阅读|相关推荐)$/iu;
function topicArticleContent($: ReturnType<typeof load>) {
  $('nav, aside, [role=complementary], [rel~=related], .related-articles, .related-stories, .related-content, .recommended-articles').remove();
  $('[aria-label]').filter((_, node) => relatedHeading.test($(node).attr('aria-label')?.trim() ?? '')).remove();
  $('section, [role=region]').filter((_, node) => relatedHeading.test($(node).children('h2, h3, h4').first().text().trim())).remove();
  const main = $('main, [role=main]');
  const scope = main.length === 1 ? main : $('body');
  const articles = scope.find('article').filter((_, node) => !$(node).parents('article').length);
  if (articles.length > 1) return { scope, article: $(), body: $() };
  const article = articles.length === 1 ? articles : scope;
  article.find('article').remove();
  const bodies = article.find('[itemprop~=articleBody]').filter((_, node) => !$(node).parents('[itemprop~=articleBody]').length);
  return { scope, article, body: bodies.length ? (bodies.length === 1 ? bodies : $()) : article };
}

const editorialBlocks = 'p, div, section, h1, h2, h3, h4, li, small, header, footer, button, [role=alert]';
function topicEditorialBlocks($: ReturnType<typeof load>, scope: ReturnType<typeof topicArticleContent>['body']) {
  return scope.find(editorialBlocks).filter((_, node) => !$(node).children(editorialBlocks).length);
}

const accessNotice = /^(?:(?:please )?(?:subscribe|sign in|log in|register) to (?:continue reading|read (?:the )?(?:full article|full story|rest of (?:this|the) article))\b|continue reading with (?:an? )?(?:paid )?(?:subscription|membership)\b|(?:请)?(?:订阅|登录|开通会员)(?:后|才可|以)?(?:继续阅读|阅读全文|查看全文))/iu;
const accessWall = '.paywall, .paywalled-content, .subscriber-only, [data-paywall]:not([data-paywall="false" i])';
function restrictTopicContent($: ReturnType<typeof load>, content: ReturnType<typeof topicArticleContent>, records: ReturnType<typeof pagePublicationRecords>) {
  const restricted = (value: unknown) => value === false || typeof value === 'string' && /^false$/i.test(value.trim());
  const declarations = records.filter(({ types }) => types.some(type => articleSchemaTypes.has(type) || type === 'WebPage') || topicShape(types));
  const parts = declarations.flatMap(({ article }) => [article.hasPart].flat().flatMap(value => {
    const part = jsonRecord(value);
    return part && restricted(part.isAccessibleForFree) ? [part] : [];
  }));
  const pageRestricted = declarations.some(({ article }) => restricted(article.isAccessibleForFree));
  // Only follow simple locked-section class markers that actually identify a
  // section of this article. Never take prose from metadata or unmapped paid parts.
  let locked = $();
  for (const part of parts) {
    const selector = part.cssSelector;
    if (typeof selector !== 'string' || !/^\.[\w-]{1,100}$/u.test(selector)) return { restricted: true, body: $() };
    const matches = content.article.find(selector).add(content.article.filter(selector));
    if (!matches.length) return { restricted: true, body: $() };
    locked = locked.add(matches);
  }
  locked.remove();
  const attached = (selection: typeof content.body) => selection.filter((_, node) => $(node).parents('html').length > 0);
  const articleBoundary = attached(content.article).filter('article').get(0) ?? attached(content.body).filter('[itemprop~=articleBody]').get(0);
  let boundedPreview = false;
  const cutAt = (markers: typeof content.body) => {
    for (const node of markers.toArray()) {
      const marker = attached($(node));
      if (!marker.length) continue;
      if (articleBoundary && marker.parents().toArray().includes(articleBoundary)) {
        boundedPreview = true;
        // Everything from the gate onward is outside the readable preview,
        // even bare text nodes that do not appear in element sibling queries.
        for (let part = marker; part.length && part.get(0) !== articleBoundary; part = part.parent()) {
          const siblings = part.parent().contents();
          siblings.slice(siblings.toArray().indexOf(part.get(0)!) + 1).remove();
        }
      }
      marker.remove();
    }
  };
  const walls = attached(content.scope).find(accessWall).add(attached(content.scope).closest(accessWall));
  cutAt(walls);
  const notices = topicEditorialBlocks($, attached(content.scope)).filter((_, node) => accessNotice.test($(node).text().trim().replace(/\s+/gu, ' ')));
  cutAt(notices);
  const limited = pageRestricted || !!(parts.length || walls.length || notices.length);
  return { restricted: limited, body: !limited || boundedPreview || parts.length ? attached(content.body) : $() };
}

// Explicit reprint credit makes the wrapper's publication date unsuitable as original evidence.
const reprintCredit = /(?:^|[\r\n。.!?]\s*)(?:(?:this (?:article|story|piece|post) (?:was )?)?(?:originally published (?:at|in|on|by)\b|originally appeared (?:at|in|on)\b|republished (?:with permission|from)\b)|(?:本文|原文|原稿)?\s*(?:转载自|转引自|最初发表于|首次发表于|原载于))/i;

const visibleDateSelectors = 'time, [id*=pubtime i], [class*=pubtime i], [id*=publish i], [class*=publish i], [id*=date i], [class*=date i], [id*=time i], [class*=time i]';

const nonArticleDateContainers = '[class*=comment i], [id*=comment i], [class*=related i], [id*=related i], [class*=recommend i], [id*=recommend i], footer';

// Chinese outlets frequently print a publication timestamp in a span and ship
// no schema.org record. Only short, explicit timestamp blocks on the article
// page are trusted; arbitrary date-like prose elsewhere is not.
function visiblePublicationDates($: ReturnType<typeof load>): string[] {
  const scope = $('article, [itemprop=articleBody], main, [role=main]').first();
  const container = scope.length ? scope : $('body');
  const days = container.find(visibleDateSelectors).add(container.filter(visibleDateSelectors)).toArray().flatMap(node => {
    const element = $(node);
    if (element.closest(nonArticleDateContainers).length > 0) return [];
    const label = element.text().trim().replace(/\s+/gu, ' ');
    const raw = `${element.attr('datetime') ?? ''}\n${label}`;
    if (label.length > 40) return [];
    return [...raw.matchAll(/(?<!\d)(20\d{2})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})(?!\d)/gu)]
      .flatMap(match => {
        const day = `${match[1]}-${match[2]!.padStart(2, '0')}-${match[3]!.padStart(2, '0')}`;
        return z.iso.date().safeParse(day).data ? [day] : [];
      });
  });
  return [...new Set(days)];
}

export async function readPublicSource(url: URL, options: { topicWatch?: boolean; allowRedirect?: (target: URL) => boolean } = {}): Promise<{
  sourceTitle: string; publishedAt: string; verifiedPublishedAt: string; author: string; rawText: string;
  finalUrl?: string; sourcePublishedAt?: string; signedArticle?: ReturnType<typeof readSignedGoogleArticle>;
  topicSourceKind?: TopicPublicKind; topicDeclaredArticle?: true; topicAccessRestricted?: true;
}> {
  const { topicWatch = false } = options;
  const signal = AbortSignal.timeout(12_000);
  const videoId = youtubeVideoId(url);
  const pageUrl = videoId ? new URL(`https://www.youtube.com/watch?v=${videoId}`) : url;
  const { body, mime, finalUrl } = await getPublicText(pageUrl, signal, options.allowRedirect);
  if (!/html/.test(mime)) {
    return { sourceTitle: '', publishedAt: '', verifiedPublishedAt: '', author: '', finalUrl: finalUrl.href, rawText: body.trim().slice(0, MAX_SOURCE_TEXT) };
  }
  const $ = load(body);
  const metaValues = (key: string) => $(`meta[property="${key}"], meta[name="${key}"], meta[itemprop="${key}"]`)
    .map((_, node) => $(node).attr('content')?.trim() || undefined).get();
  const meta = (key: string) => metaValues(key)[0] ?? '';
  const documentTitle = $('title').first().text().trim();
  // Some publishers return HTTP 200 for a missing article. Do not treat a
  // dedicated error page as readable evidence or retry it as an unknown date.
  if (topicWatch && /^(?:404\s*[,，:：–—-]?\s*)?(?:您访问的页面已经不存在|page not found|404 not found)[!！。.]?$/iu.test(documentTitle)) {
    throw new PublicTextResponseError(404);
  }
  const sourceTitle = meta('og:title') || $('h1').first().text().trim() || documentTitle;
  const records = pagePublicationRecords($, finalUrl);
  const topicKinds = new Set(topicWatch ? records.map(record => topicShape(record.types)).filter(Boolean) : []);
  const topicSourceKind = topicKinds.size === 1 ? [...topicKinds][0] : undefined;
  // A JSON-LD Article/NewsArticle/Report/BlogPosting node names the page shape even when
  // it is not a media report (e.g. BlogPosting). Only an entirely unlabeled page is
  // treated as an ordinary publisher article.
  const topicDeclaredArticle = topicWatch && records.some(record => record.types.some(type => articleSchemaTypes.has(type)));
  const namesAnotherPage = topicWatch && $('link[rel=canonical][href]').toArray().some(node => {
    try { return sourceKey(new URL($(node).attr('href')!, finalUrl).href) !== sourceKey(finalUrl.href); }
    catch { return true; }
  });
  let topicContent: ReturnType<typeof topicArticleContent> | undefined;
  let topicAccessRestricted = false;
  if (topicWatch) {
    $('template, [hidden], [inert], [aria-hidden=true], details:not([open]), [itemprop~=abstract], [role=doc-abstract], .article-summary, .story-summary, .uni-ai-summary').remove();
    $('[style]').filter((_, node) => /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse))\s*(?:!important)?\s*(?:;|$)/i.test($(node).attr('style') ?? '')).remove();
    const content = topicArticleContent($);
    const access = restrictTopicContent($, content, records);
    topicAccessRestricted = access.restricted;
    topicContent = { ...content, body: access.body };
  }
  const readable = !topicAccessRestricted || !!topicContent?.body.length;
  const articleAuthor = readable ? readSignedGoogleArticle($, finalUrl) : null;
  const author = articleAuthor?.name || meta('author') || $('[rel=author]').first().text().trim();
  // Inspect editorial credits separately; a sibling notice can invalidate the
  // page date but cannot supply a quote that wasn't in the selected body.
  const creditBlocks = topicContent ? (readable ? topicEditorialBlocks($, topicContent.scope) : $()) : $('article header, footer, footer p, footer li');
  const sourceCredit = [meta('og:description'), ...creditBlocks.map((_, node) => $(node).text().trim()).get()].filter(Boolean).join('\n');
  const dateNodes = 'time[datetime][itemprop=datePublished]';
  const structuredDates = (readable ? (topicContent ? topicContent.article.find(dateNodes) : $(dateNodes)) : $())
    .map((_, node) => $(node).attr('datetime')?.trim()).get();
  // A page's own printed timestamp is source evidence too, not a hint from search.
  const pageDates = topicWatch && readable ? visiblePublicationDates($) : [];
  const explicitDates = [
    ...metaValues('article:published_time'),
    ...metaValues('datePublished'),
    ...metaValues('pubdate'),
    ...metaValues('PublishDate'),
    ...metaValues('publishdate'),
    ...metaValues('og:release_date'),
    ...structuredDates,
    ...(videoId ? metaValues('uploadDate') : publicationDates(records, topicWatch)),
  ];
  // Only fall back to printed visible timestamps when no authoritative structured/meta date exists,
  // so unrelated body dates cannot invalidate an explicit publication tag while conflicting explicit
  // dates are still strictly rejected.
  const publishedDates = explicitDates.length > 0 ? explicitDates : pageDates;
  const verifiedDates = [...new Set(publishedDates.filter(value => value.length === 10 || Number.isFinite(Date.parse(value)))
    .map(value => z.iso.date().safeParse(value.slice(0, 10)).data).filter(Boolean))];
  const dateHint = explicitDates.find(Boolean) || pageDates[0] || meta('uploadDate') || meta('date');
  const publishedAt = z.iso.date().safeParse(dateHint.slice(0, 10)).data ?? '';
  const dateEvidence = (context: string) => verifiedDates.length === 1 && !namesAnotherPage && !reprintCredit.test(context.trim()) ? verifiedDates[0] ?? '' : '';
  const timestamps = explicitDates.filter(value => /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) && Number.isFinite(Date.parse(value)));
  const sourcePublishedAt = new Set(timestamps.map(value => Date.parse(value))).size === 1 ? timestamps[0] : undefined;
  const originalMeta = { finalUrl: finalUrl.href, sourcePublishedAt, ...(topicSourceKind && { topicSourceKind }),
    ...(topicDeclaredArticle && { topicDeclaredArticle: true as const }),
    ...(topicAccessRestricted && { topicAccessRestricted: true as const }) };

  if (videoId) {
    const sameVideo = !topicWatch || youtubeVideoId(finalUrl) === videoId;
    const captions = sameVideo && !topicAccessRestricted ? (await youtubeCaptions(body, signal)).slice(0, MAX_SOURCE_TEXT) : '';
    return { ...originalMeta, ...(topicWatch && { topicSourceKind: captions ? 'transcript' : undefined }),
      sourceTitle, publishedAt, verifiedPublishedAt: sameVideo ? dateEvidence(sourceCredit) : '', author: '', rawText: captions };
  }

  // Topic proof comes from the cited page, not an unrelated track embedded in it.
  const trackSrc = topicWatch ? undefined : $('track[kind=captions][src], track[kind=subtitles][src]').first().attr('src');
  $('script, style, noscript, nav, header, footer, aside, form, svg').remove();
  const root = topicContent?.body ?? (() => {
    const containers = $('article, [itemprop=articleBody], main, [role=main]').toArray();
    const container = containers.sort((a, b) => $(b).text().length - $(a).text().length)[0];
    return container ? $(container) : $('body');
  })();
  const organization = topicWatch ? signedTopicOrganization(records, finalUrl) : null;
  const signedParagraphs = organization ? root.find('p')
    .filter((_, node) => $(node).closest('article, [itemprop=articleBody]').length > 0 &&
      !$(node).closest('blockquote, q, figure, summary').length && !$(node).find('blockquote, q, figure, summary').length)
    .map((_, node) => $(node).text().trim().replace(/\s+/g, ' ')).get().filter(Boolean) : [];
  const signedArticle = organization && signedParagraphs.length ? { name: organization, paragraphs: signedParagraphs } : articleAuthor;
  // A printed timestamp is often an inline <span>; keep it on its own line so it
  // cannot be glued onto the byline and break speaker attribution.
  if (topicWatch) root.find(visibleDateSelectors).after('\n');
  // Headlines and bylines must not share a line with the previous story's title
  // or the next navigation blob: "Name：quote" attribution depends on it.
  root.find('br, p, li, blockquote, h1, h2, h3, [class*=title], [id*=title]').after('\n');
  // De-duplicate adjacent repeated block breaks so long pages stay readable.
  const blocks = root.find('br, p, li, blockquote, h1, h2, h3, [class*=title], [id*=title]');
  if (topicWatch) blocks.before('\n').after('\n');
  const rawText = root.text().split(/\r?\n/).map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  const verifiedPublishedAt = dateEvidence(`${sourceCredit}\n${rawText.slice(0, MAX_SOURCE_TEXT)}`);
  if (trackSrc) {
    try {
      const captions = await getPublicText(new URL(trackSrc, pageUrl), signal);
      if (/^\s*WEBVTT\b|\d\d:\d\d:\d\d[,.]\d{3}\s+-->/.test(captions.body)) {
        return { ...originalMeta, topicSourceKind: 'transcript', sourceTitle, publishedAt, verifiedPublishedAt, author: '', rawText: captions.body.trim().slice(0, MAX_SOURCE_TEXT) };
      }
    } catch {
      // A page can still provide a readable transcript when the caption track is unavailable.
    }
  }
  const headerLines = rawText.split('\n', 45);
  const displayedDate = headerLines.find(line =>
    /^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}, \d{4}$/i.test(line));
  const headerDate = displayedDate ? new Date(`${displayedDate} 12:00:00 UTC`) : null;
  const date = publishedAt || (headerDate && !Number.isNaN(headerDate.getTime()) ? headerDate.toISOString().slice(0, 10) : '');
  // A PodcastEpisode / VideoObject record alone often contains only a blurb.
  // Keep it as transcript evidence only when the fetched body carries explicit
  // timing or speaker-labelled transcript text.
  const explicitTranscript = /^\s*(?:WEBVTT\b|<v(?:\.[^ ]+)*\s)|^\s*\d{2}:\d{2}:\d{2}[,.]\d{3}\s+-->/mu.test(rawText)
    || rawText.split(/\r?\n/u).some(line => /^[^:：\n]{1,60}[:：]\s*\S/u.test(line));
  // With no schema.org marker, a readable article body from a publisher page is
  // the media route. Transcript/social pages are only ever accepted when the
  // page itself declares that shape.
  // Non-media article types (BlogPosting) must stay unlabeled: the media route
  // is only for pages that either declare media or declare no article shape.
  const inferredMedia = topicWatch && !topicSourceKind && !topicDeclaredArticle && readable && !topicAccessRestricted &&
    !!(topicContent?.article.length || root.find('p').length >= 2);
  const finalKind = topicSourceKind === 'transcript' && !explicitTranscript ? undefined
    : topicSourceKind ?? (inferredMedia ? 'media' as const : undefined);
  return { ...originalMeta, ...(finalKind && { topicSourceKind: finalKind }),
    sourceTitle, publishedAt: date, verifiedPublishedAt, author: signedArticle?.name || author,
    rawText: rawText.slice(0, MAX_SOURCE_TEXT), signedArticle };
}

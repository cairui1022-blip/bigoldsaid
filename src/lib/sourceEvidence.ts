export function publicEvidenceUrl(value: string | null | undefined): URL | null {
  if (!value || !/^https?:\/\//i.test(value.trim())) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
      ? url
      : null;
  } catch {
    return null;
  }
}

// Manual source URLs can be read by the server, so restrict them to standard web hostnames.
export function manualPublicSourceUrl(value: string | null | undefined): URL | null {
  const url = publicEvidenceUrl(value);
  if (!url || url.port) return null;
  const host = url.hostname.replace(/\.$/, '');
  return host.includes('.') && !/^(?:\[|[\d.]+$)|\.(localhost|local|internal|test|invalid|example)$/i.test(host)
    ? url : null;
}

// Cite the same public link that the crawler verifies. Keep common resource identifiers, not
// arbitrary query parameters or fragments that may carry access credentials.
export function publicCrawlCitationUrl(value: string | null | undefined): URL | null {
  const url = manualPublicSourceUrl(value);
  if (!url) return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const isYouTube = ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host);
  for (const [key, identifier] of [...url.searchParams]) {
    const videoId = isYouTube && key === 'v' && /^[\w-]{11}$/.test(identifier);
    const appleEpisode = host === 'podcasts.apple.com' && key === 'i' && /^\d{1,20}$/.test(identifier);
    const publicId = /^(id|p|article_?id|story_?id|post_?id|item_?id)$/i.test(key) && /^(\d{1,20}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(identifier);
    if (!videoId && !appleEpisode && !publicId) url.searchParams.delete(key);
  }
  url.hash = '';
  return url;
}

// Shared with PostgreSQL's platform filter. A profile, intent link, or an article
// discussing an X post is not a link to the post itself.
const X_HOST = '((www|mobile|m)[.])?(x|twitter)[.]com';
export const X_POST_URL_PATTERN = `^https?://${X_HOST}/([a-z0-9_]{1,15}/status|i/(web/)?status)/[0-9]{1,20}(/(photo|video)/[0-9]+)?/?([?#].*)?$`;
export const X_SITE_URL_PATTERN = `^https?://${X_HOST}([/?#]|$)`;
const xPostUrlPattern = new RegExp(X_POST_URL_PATTERN, 'is');
const xSiteUrlPattern = new RegExp(X_SITE_URL_PATTERN, 'i');
// Match btrim() in the SQL filter; do not reinterpret the stored URL on one surface only.
const platformUrl = (url: string | null | undefined) => (url ?? '').replace(/^ +| +$/g, '');

export function isXPostUrl(url: string | null | undefined): boolean {
  return xPostUrlPattern.test(platformUrl(url));
}

export function xPostId(url: URL): string | null {
  return isXPostUrl(url.href) ? url.pathname.match(/\/status\/(\d{1,20})(?:\/|$)/iu)?.[1] ?? null : null;
}

export function isXSiteUrl(url: string | null | undefined): boolean {
  return xSiteUrlPattern.test(platformUrl(url));
}

export function isSearchOrMarketPage(url: URL): boolean {
  return ['google.com', 'www.google.com'].includes(url.hostname.replace(/\.$/u, '')) && /^\/(?:search|finance)(?:\/|$)/iu.test(url.pathname);
}

export function crawlPublisherKey(url: URL): string {
  const host = url.hostname.replace(/^www\.|\.$/gu, '');
  return ['youtu.be', 'm.youtube.com'].includes(host) ? 'youtube.com' : host;
}

// Verify only a publicly citable target from the same publisher; if stripping
// parameters changes the resource, the target hasn't been safely identified.
export function canReadCrawlRedirect(from: URL, target: URL): boolean {
  const citation = publicCrawlCitationUrl(target.href);
  return !!citation && !isSearchOrMarketPage(citation) && crawlPublisherKey(from) === crawlPublisherKey(citation) &&
    sourceKey(target.href) === sourceKey(citation.href);
}

export function effectiveSourcePlatform<T extends string | null>(platform: T, url: string | null | undefined) {
  if (isXPostUrl(url)) return 'x';
  if (isXSiteUrl(url)) return 'social';
  return platform === 'x' ? 'news' : platform;
}

export function sourceLinkLabel(url: string | null | undefined, verified: boolean) {
  const label = verified ? '来源链接' : '待核来源';
  return isXPostUrl(url) ? `${label} · X 帖子` : label;
}

export const BUFFETT_THANKSGIVING_2026_TITLE = 'Warren Buffett Thanksgiving Message · Berkshire Hathaway release';

// Replace the exact misleading seed heading at presentation time. The raw row
// may be shared with edited viewpoints, so keep the stored material unchanged.
export function publicSourceArchive(source: { sourceUrl: string; title: string | null; rawText?: string }) {
  const legacyTitle = 'Warren Buffett Final Thanksgiving Letter to Berkshire Shareholders (Nov 16, 2026)';
  const rawText = source.rawText ?? '';
  if (source.sourceUrl !== 'https://www.berkshirehathaway.com/news/nov1626.pdf' || source.title !== legacyTitle) {
    return { title: source.title, rawText };
  }
  const oldHeading = `${legacyTitle}\n\n`;
  return {
    title: BUFFETT_THANKSGIVING_2026_TITLE,
    rawText: rawText.startsWith(oldHeading) ? `${BUFFETT_THANKSGIVING_2026_TITLE}\n\n${rawText.slice(oldHeading.length)}` : rawText,
  };
}

export function sourceKey(value: string) {
  const url = publicEvidenceUrl(value);
  if (!url) return value;
  const host = url.hostname.replace(/^www\./, '');
  const videoId = host === 'youtu.be' ? url.pathname.split('/')[1]
    : ['youtube.com', 'm.youtube.com'].includes(host)
      ? url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)\/?$/)?.[1]
      : null;
  if (videoId) return `youtube:${videoId}`;
  const biliId = ['bilibili.com', 'm.bilibili.com'].includes(host)
    ? url.pathname.match(/^\/video\/((?:BV|av)[\w]+)\/?$/i)?.[1] : null;
  if (biliId) return `bilibili:${biliId}:${url.searchParams.get('p') ?? '1'}`;

  url.hash = '';
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_.+|fbclid|gclid|mc_cid|mc_eid)$/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return `${host}${url.port ? `:${url.port}` : ''}${url.pathname.replace(/\/+$/, '')}${url.search}`;
}

function isSafePublicRedirectHop(rawUrl: string): URL | null {
  const parsed = manualPublicSourceUrl(rawUrl);
  if (!parsed) return null;
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.startsWith('169.254.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return null;
  }
  return parsed;
}

export async function resolveSafeGroundingUrl(uri: string): Promise<string> {
  const isGroundingRedirect = (url: URL) =>
    url.hostname === 'vertexaisearch.cloud.google.com' && url.pathname.includes('grounding-api-redirect');
  let current = isSafePublicRedirectHop(uri.trim());
  if (!current || !isGroundingRedirect(current)) return uri;
  const requestHeaders = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
  };
  for (let hop = 0; current && hop < 5; hop++) {
    if (!isGroundingRedirect(current)) return publicCrawlCitationUrl(current.href)?.href ?? uri;
    const signal = AbortSignal.timeout(5000);
    try {
      const res = await fetch(current.href, { method: 'HEAD', redirect: 'manual', headers: requestHeaders, signal });
      res.body?.cancel().catch(() => {});
      const location = res.headers.get('location');
      if (res.status < 300 || res.status >= 400 || !location) return uri;
      current = isSafePublicRedirectHop(new URL(location, current).href);
    } catch {
      return uri;
    }
  }
  return current && !isGroundingRedirect(current) ? (publicCrawlCitationUrl(current.href)?.href ?? uri) : uri;
}

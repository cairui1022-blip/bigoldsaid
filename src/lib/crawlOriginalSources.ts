import { validPublicationDay } from './publicationWindow.ts';
import { readPublicSource } from './readPublicSource.ts';
import { canReadCrawlRedirect, crawlPublisherKey, isSearchOrMarketPage, isXSiteUrl, publicCrawlCitationUrl, sourceKey } from './sourceEvidence.ts';
import { foldTopicText } from './topicWatchText.ts';

export type CrawlOriginal = Awaited<ReturnType<typeof readPublicSource>> & { url: string; requestedUrl: string };

/** Only open addresses returned by the actual search, not addresses generated in the answer. */
export async function readCrawlOriginals(
  hits: readonly { url: string; publishedAt?: string }[],
  window: { from: string; to: string },
  allowed: (url: URL) => boolean = () => true,
): Promise<CrawlOriginal[]> {
  const inWindow = (day: string) => day >= window.from && day <= window.to;
  const ranked = hits.map(hit => {
    const day = validPublicationDay(hit.publishedAt?.slice(0, 10) ?? '');
    return { url: publicCrawlCitationUrl(hit.url), rank: day ? inWindow(day) ? 0 : 2 : 1 };
  }).sort((a, b) => a.rank - b.rank);
  const suitable = (url: URL) => !isSearchOrMarketPage(url) && !isXSiteUrl(url.href) &&
    url.hostname !== 'vertexaisearch.cloud.google.com' && allowed(url);
  const selected = new Map<string, URL>();
  const perHost = new Map<string, Set<string>>();
  const reservePage = (url: URL) => {
    const key = sourceKey(url.href);
    const host = crawlPublisherKey(url);
    const pages = perHost.get(host) ?? new Set<string>();
    if (pages.has(key) || pages.size >= 2) return false;
    pages.add(key);
    perHost.set(host, pages);
    return true;
  };
  for (const { url } of ranked) {
    if (!url || !suitable(url) || url.href.length > 2048 || !reservePage(url)) continue;
    selected.set(sourceKey(url.href), url);
    if (selected.size === 4) break;
  }
  const reads = await Promise.allSettled([...selected.values()].map(async url => {
    const page = await readPublicSource(url, { topicWatch: true, allowRedirect: target =>
      suitable(target) && target.href.length <= 2048 && canReadCrawlRedirect(url, target) &&
      (sourceKey(target.href) === sourceKey(url.href) || reservePage(target)) });
    const final = publicCrawlCitationUrl(page.finalUrl ?? url.href);
    if (!final || !suitable(final) || !canReadCrawlRedirect(url, final) || final.href.length > 2048 || !page.rawText.trim() ||
        (page.finalUrl && sourceKey(page.finalUrl) !== sourceKey(final.href)) ||
        !validPublicationDay(page.verifiedPublishedAt) || !inWindow(page.verifiedPublishedAt)) return null;
    return { ...page, url: final.href, requestedUrl: url.href };
  }));
  const originals = new Map<string, CrawlOriginal>();
  for (const read of reads) {
    if (read.status === 'fulfilled' && read.value) originals.set(sourceKey(read.value.url), read.value);
  }
  return [...originals.values()];
}

export function crawlOriginalExcerpt(sourceText: string, terms: readonly string[]): string {
  const lines = sourceText.split(/\r?\n/u);
  const wanted = terms.map(foldTopicText).filter(term => term.length >= 2);
  const selected = new Set<number>();
  for (const [index, line] of lines.entries()) {
    const folded = foldTopicText(line);
    if (wanted.some(term => folded.includes(term))) {
      if (index > 0) selected.add(index - 1);
      selected.add(index);
      if (index + 1 < lines.length) selected.add(index + 1);
    }
  }
  const relevant = lines.filter((_, index) => selected.has(index)).join('\n');
  return (relevant || sourceText).slice(0, 5_500);
}

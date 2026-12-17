import { publicCrawlCitationUrl } from './sourceEvidence.ts';

// Verify the final publisher origin independently of a model or a page's self-
// declared name. Operators can register additional reviewed institutions.
const officialOrigins: Record<string, string[]> = {
  'https://www.federalreserve.gov': ['Federal Reserve', 'Board of Governors of the Federal Reserve System'],
  'https://www.imf.org': ['International Monetary Fund', 'IMF'],
  'https://www.bis.org': ['Bank for International Settlements', 'BIS'],
  'https://www.ecb.europa.eu': ['European Central Bank', 'ECB'],
  'https://www.sec.gov': ['U.S. Securities and Exchange Commission', 'SEC'],
  'https://blog.google': ['Google'],
  'https://bitcoin.org': ['Bitcoin.org'],
};

export function officialTopicPublisherNames(url: URL): string[] {
  const names = officialOrigins[url.origin] ?? [];
  try {
    const sources: unknown = JSON.parse(process.env.TOPIC_WATCH_OFFICIAL_ORIGINS ?? '{}');
    if (!sources || typeof sources !== 'object' || Array.isArray(sources) || !Object.hasOwn(sources, url.origin)) return names;
    const registered = (sources as Record<string, unknown>)[url.origin];
    if (url.protocol === 'https:' && publicCrawlCitationUrl(url.href) && Array.isArray(registered)) {
      return [...names, ...registered.filter((name): name is string => typeof name === 'string' && !!name.trim() && name.length <= 100)];
    }
  } catch { /* Invalid optional settings cannot confer official status. */ }
  return names;
}

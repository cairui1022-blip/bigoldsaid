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

function registeredOfficialOrigins(): Record<string, string[]> {
  try {
    const sources: unknown = JSON.parse(process.env.TOPIC_WATCH_OFFICIAL_ORIGINS ?? '{}');
    if (!sources || typeof sources !== 'object' || Array.isArray(sources)) return {};
    return Object.fromEntries(Object.entries(sources).flatMap(([origin, names]) => {
      const url = publicCrawlCitationUrl(origin);
      if (url?.protocol !== 'https:' || origin !== url.origin || !Array.isArray(names)) return [];
      const valid = names.filter((name): name is string => typeof name === 'string' && !!name.trim() && name.length <= 100);
      return valid.length ? [[origin, valid]] : [];
    }));
  } catch { return {}; }
}

export function officialTopicOrigins(): string[] {
  return [...new Set([...Object.keys(officialOrigins), ...Object.keys(registeredOfficialOrigins())])];
}

export function officialTopicPublisherNames(url: URL): string[] {
  return [...officialOrigins[url.origin] ?? [], ...registeredOfficialOrigins()[url.origin] ?? []];
}

import { isXPostUrl, publicCrawlCitationUrl, sourceKey } from './sourceEvidence.ts';
import { publicationDate } from './publicationWindow.ts';

export function normalizeForMatch(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s"'“”‘’.,，。！？!?:：;；()（）\[\]\-—–]+/g, '');
}

function charBigrams(text: string): Set<string> {
  const norm = normalizeForMatch(text);
  const set = new Set<string>();
  for (let i = 0; i < norm.length - 1; i++) set.add(norm.slice(i, i + 2));
  return set;
}

export function textSimilarity(a: string, b: string): number {
  const sa = charBigrams(a);
  const sb = charBigrams(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const gram of sa) if (sb.has(gram)) inter += 1;
  return inter / (sa.size + sb.size - inter);
}

// A quote counts as verified only when the fetched page actually carries it. Long excerpts may be
// joined with an ellipsis, so most of the quote must appear in contiguous chunks; a bare majority
// of scattered words is not enough.
const MIN_EXACT_QUOTE_LENGTH = 20;
const MATCH_WINDOW = 24;
const MATCH_STEP = 12;
const MIN_WINDOW_COVERAGE = 0.6;

export function quoteFoundInSource(quote: string, sourceText: string): boolean {
  const needle = normalizeForMatch(quote);
  const haystack = normalizeForMatch(sourceText);
  if (!needle || !haystack) return false;
  if (haystack.includes(needle)) return true;
  if (needle.length < MIN_EXACT_QUOTE_LENGTH) return false;

  let windows = 0;
  let matched = 0;
  for (let start = 0; start + MATCH_WINDOW <= needle.length; start += MATCH_STEP) {
    windows += 1;
    if (haystack.includes(needle.slice(start, start + MATCH_WINDOW))) matched += 1;
  }
  const tail = needle.slice(-MATCH_WINDOW);
  if (needle.length % MATCH_STEP !== 0) {
    windows += 1;
    if (haystack.includes(tail)) matched += 1;
  }
  return windows > 0 && matched / windows >= MIN_WINDOW_COVERAGE;
}

const MIN_TITLE_SIMILARITY = 0.5;

// Only a result that is demonstrably about this item may supply its link. Position in the search
// response is not evidence, so there is deliberately no positional fallback.
export function matchGroundingChunk(
  item: { sourceTitle: string; sourceUrl: string | null },
  chunks: Array<{ title: string; url: string }>
): { title: string; url: string } | null {
  if (item.sourceUrl) {
    const sameLink = chunks.find((chunk) => sameSource(chunk.url, item.sourceUrl!));
    if (sameLink) return sameLink;
  }
  const byTitle = chunks.find(
    (chunk) => chunk.title && textSimilarity(chunk.title, item.sourceTitle) >= MIN_TITLE_SIMILARITY
  );
  return byTitle ?? null;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// The date printed on the source outranks the date the model claimed. A source outside the window
// is reported rather than silently backdated into today's update.
export function resolvePublishedDate(
  _claimed: string,
  source: string,
  window: { from: string; to: string }
): { date: string | null; reason?: 'unverified' | 'stale' | 'future' } {
  const timestamp = ISO_DATE.test(source) ? new Date(`${source}T00:00:00Z`) : null;
  if (!timestamp || !Number.isFinite(timestamp.getTime()) || timestamp.toISOString().slice(0, 10) !== source) {
    return { date: null, reason: 'unverified' };
  }
  if (source < window.from) return { date: null, reason: 'stale' };
  if (source > window.to) return { date: null, reason: 'future' };
  return { date: source };
}

export function sameSource(a: string, b: string): boolean {
  return sourceKey(a) === sourceKey(b);
}

type StatementEvidence = {
  sourceUrl: string | null;
  evidenceQuote: string;
  summary: string;
  publishedAt: Date | string;
  viewpointType: string | null | undefined;
};

function statementDay(value: Date | string): string {
  if (typeof value === 'string' && ISO_DATE.test(value)) return value;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? publicationDate(date) : '';
}

// A localized path only matches the corresponding article on the same host. Do not
// strip ordinary path segments or collapse different articles by title alone.
function localizedStoryKey(key: string): string | null {
  const localized = key.match(/^([^/]+)\/(?:en(?:-us|-gb)?|zh(?:-cn|-tw|-hans|-hant)?)\/(.+\/[\w-]{8,}(?:\?[^#]+)?)$/i);
  return localized ? `${localized[1]}/${localized[2]}` : null;
}

export function sameStatementEvidence(a: StatementEvidence, b: StatementEvidence): boolean {
  const day = statementDay(a.publishedAt);
  if (!day || day !== statementDay(b.publishedAt) || a.viewpointType !== b.viewpointType) return false;
  const quoteA = normalizeForMatch(a.evidenceQuote);
  const quoteB = normalizeForMatch(b.evidenceQuote);
  const short = Math.min(quoteA.length, quoteB.length);
  const long = Math.max(quoteA.length, quoteB.length);
  if (quoteA && quoteA === quoteB && short >= 25) return true;
  if (!a.sourceUrl || !b.sourceUrl) return false;
  const keyA = sourceKey(a.sourceUrl);
  const keyB = sourceKey(b.sourceUrl);
  if (keyA === keyB && quoteA && quoteA === quoteB) return true;
  if (short < 25) return false;
  if (keyA === keyB) {
    return (short / long >= 0.76 && (quoteA.includes(quoteB) || quoteB.includes(quoteA)))
      || textSimilarity(quoteA, quoteB) >= 0.84;
  }
  const storyA = localizedStoryKey(keyA);
  const storyB = localizedStoryKey(keyB);
  return !!storyA && storyA === storyB
    && textSimilarity(quoteA, quoteB) >= 0.68 && textSimilarity(a.summary, b.summary) >= 0.45;
}

export interface PublicStatementIdentity extends StatementEvidence {
  id: string;
  leaderId: string;
  sourceDateVerified: boolean;
  title: string | null;
  humanReviewed?: boolean;
}

// Apply before list paging so the counter, briefing and pages see the same cards.
// Keep original rows and IDs intact for existing notes, links and admin edits.
export function groupPublicStatements(rows: readonly PublicStatementIdentity[]) {
  const hiddenIds = new Set<string>();
  const relatedSources = new Map<string, Array<{ url: string; title: string | null }>>();
  const buckets = new Map<string, PublicStatementIdentity[][]>();
  const rank = (row: PublicStatementIdentity) => Number(!!row.humanReviewed) * 2 + Number(isXPostUrl(row.sourceUrl));
  const eligible = rows.filter(row => row.sourceDateVerified && row.sourceUrl)
    .sort((a, b) => rank(b) - rank(a));
  for (const row of eligible) {
    const key = `${row.leaderId}/${statementDay(row.publishedAt)}/${row.viewpointType}`;
    const bucket = buckets.get(key) ?? [];
    const group = bucket.find(([candidate]) => sameStatementEvidence(row, candidate));
    if (group) {
      hiddenIds.add(row.id);
      group.push(row);
    } else {
      bucket.push([row]);
      buckets.set(key, bucket);
    }
  }
  for (const groups of buckets.values()) {
    for (const group of groups) {
      if (group.length < 2) continue;
      const sources = new Map<string, { url: string; title: string | null }>();
      for (const row of group) {
        const url = publicCrawlCitationUrl(row.sourceUrl)?.href;
        if (url && !sources.has(sourceKey(url))) sources.set(sourceKey(url), { url, title: row.title });
      }
      for (const row of group) {
        const ownKey = sourceKey(row.sourceUrl!);
        const alternates = [...sources].filter(([key]) => key !== ownKey).map(([, source]) => source);
        if (alternates.length) relatedSources.set(row.id, alternates);
      }
    }
  }
  return { hiddenIds, relatedSources };
}

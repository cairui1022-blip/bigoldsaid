import { sourceKey } from './sourceEvidence.ts';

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

import { isXPostUrl, publicCrawlCitationUrl, sourceKey } from './sourceEvidence.ts';
import { publicationDate, validPublicationDay } from './publicationWindow.ts';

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

type SignedArticle = { name: string; paragraphs: readonly string[] };
const directQuotePattern = /“([^”\n]+)”|"([^"\n]+)"|「([^」\n]+)」|『([^』\n]+)』/gu;
const quoteMarkers = /[“”"「」『』]|‘[^’]+’|(?:^|\s)'[^']+'(?=\s|[,.!?]|$)/u;
const reportingLanguage = /\b(?:said|says|stated|wrote|told|asked|according to|in the words of|quot(?:e[ds]?|ing))\b/u;
const borrowedQuote = /\b(?:quot(?:e[ds]?|ing)|cit(?:e[ds]?|ing)|recit(?:e[ds]?|ing)|read(?:s|ing)?\s+(?:aloud|out|from)|according to|in the words of)\b|朗读|转述|引述|引用|援引|照念/u;
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const normalizeName = (name: string) => name.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');

// A bare surname is only useful for an explicit direct quote and only after an
// unambiguous full name appears in the page prose. It is not a transcript label.
function surnameContexts(lines: string[], names: readonly (string | null | undefined)[]) {
  return names.flatMap(name => {
    const words = name?.normalize('NFKC').trim().split(/\s+/) ?? [];
    if (words.length < 2 || !words.every(word => /^\p{Lu}[\p{Ll}\p{M}'’-]+$/u.test(word))) return [];
    const surname = escapeRegExp(words.at(-1)!);
    const fullName = normalizeName(name!);
    const mention = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}_'’-])((?:\\p{Lu}[\\p{Ll}\\p{M}'’-]+[ \\t]+)+${surname})(?![\\p{L}\\p{M}\\p{N}_'’-])`, 'gu');
    const abbreviated = new RegExp(`(?<![\\p{L}\\p{M}])(?:\\p{Lu}\\.[ \\t]*)+${surname}(?![\\p{L}\\p{M}])`, 'u');
    let introducedAt = -1;
    for (const [lineNumber, line] of lines.entries()) {
      const prose = line.replace(directQuotePattern, ' ');
      if (abbreviated.test(prose)) return []; // An initial is not enough to disambiguate two people.
      for (const match of prose.matchAll(mention)) {
        const person = normalizeName(match[1]).replace(/^(?:(?:researcher|professor|president|chair|analyst|founder|co-founder) )+/u, '');
        if (person !== fullName) return []; // Could refer to someone else with this surname.
        if (introducedAt < 0) introducedAt = lineNumber;
      }
    }
    return introducedAt < 0 ? [] : [{ surname, introducedAt }];
  });
}

// A match elsewhere in a multi-speaker article is not evidence of who said it.
// Accept a transcript label, explicit direct attribution, or clearly signed first-person prose.
export function quoteAttributedToSpeaker(
  quote: string, sourceText: string, names: readonly (string | null | undefined)[], signedArticle?: SignedArticle | null,
  anchor?: { lineNumber: number; quoteStart: number | null },
): boolean {
  // Private topic evidence requires the exact located passage, including decimals
  // and signs. The legacy people crawler keeps its existing match contract.
  const normalize = anchor ? normalizeName : normalizeForMatch;
  const needle = normalize(quote);
  const nameSet = new Set(names.flatMap(name => name?.trim() ? [normalizeName(name)] : []));
  if (needle.length < 10 || !nameSet.size) return false;
  const contains = (text: string) => normalize(text).includes(needle);
  if (!anchor && signedArticle && nameSet.has(normalizeName(signedArticle.name)) && signedArticle.paragraphs.some(paragraph =>
    /\b(?:I|we|my|our)\b/i.test(paragraph.slice(0, 180)) && !quoteMarkers.test(paragraph) &&
    !reportingLanguage.test(paragraph.toLowerCase()) && contains(paragraph),
  )) return true;

  const nameRegex = [...nameSet].map(escapeRegExp).join('|');
  const englishAttribution = '(?:said|says|stated|wrote|added)';
  const exactName = `(?:(?:Dr|Prof|Mr|Mrs|Ms)\\.?\\s+)?(?:${nameRegex})`;
  const prefix = new RegExp(`(?:^|[.!?。！？；;])\\s*${exactName}(?:\\s+${englishAttribution}|\\s*(?:说|表示|指出|写道))\\s*[,，:：]?\\s*$`, 'iu');
  const suffixFor = (speaker: string) => new RegExp(`^\\s*[,，]?\\s*(?:${englishAttribution}\\s+${speaker}|${speaker}(?:\\s+${englishAttribution}|\\s*(?:说|表示|指出|写道)))(?=\\s*(?:[,，.。;；!?！？]|$))`, 'iu');
  const suffix = suffixFor(exactName);
  const lines = (anchor ? sourceText : sourceText.normalize('NFKC')).split(/\r?\n/);
  const surnameSuffixes = surnameContexts(lines, names).map(({ surname, introducedAt }) => ({ test: suffixFor(surname), introducedAt }));

  for (const [lineNumber, line] of lines.entries()) {
    if ((anchor && lineNumber !== anchor.lineNumber) || !contains(line)) continue;
    const label = line.match(/^\s*([^:：]{1,100})[:：]\s*/u);
    const body = label ? line.slice(label[0].length) : line;
    const speakerLabel = !!label && nameSet.has(normalizeName(label[1]));
    // Only a direct opinion counts for private topics, not a quote the named
    // speaker reads or attributes to someone else. Leave legacy matching intact.
    const borrowed = (value: string) => !!anchor && borrowedQuote.test(value.normalize('NFKC').toLowerCase());
    if ((!anchor || anchor.quoteStart === null) && speakerLabel && !quoteMarkers.test(body) && contains(body) && !borrowed(body)) return true;
    for (const match of line.matchAll(directQuotePattern)) {
      if (anchor && match.index !== anchor.quoteStart) continue;
      const excerpt = match[1] ?? match[2] ?? match[3] ?? match[4];
      // Nested quotations may belong to a third person, not the outer speaker.
      if (quoteMarkers.test(excerpt) || !contains(excerpt) || borrowed(excerpt)) continue;
      const before = line.slice(0, match.index);
      const after = line.slice(match.index + match[0].length).normalize('NFKC').replace(/\s+/g, ' ');
      if (borrowed(after.split(/[.!?。！？;；]/u, 1)[0])) continue;
      const matchesSuffix = (pattern: RegExp) => {
        const attribution = after.match(pattern);
        // A verb introducing the next quoted passage does not attribute this one.
        return !!attribution && (!anchor || !/^\s*[,，:：]?\s*[“"「『]/u.test(after.slice(attribution[0].length)));
      };
      if (speakerLabel && before.length === label![0].length && !after.trim()) return true;
      if (prefix.test(before.normalize('NFKC').replace(/\s+/g, ' ')) || matchesSuffix(suffix)) return true;
      if (!label && !/\b(?:quoting|citing|reciting|reading)\b/i.test(after) &&
          surnameSuffixes.some(({ test, introducedAt }) => lineNumber > introducedAt && matchesSuffix(test))) return true;
    }
  }
  return false;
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
  if (!validPublicationDay(source)) return { date: null, reason: 'unverified' };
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
  archivedReview?: 'matched' | 'withdrawn';
}

// Apply before list paging so the counter, briefing and pages see the same cards.
// Keep original rows and IDs intact for existing notes, links and admin edits.
export function groupPublicStatements(rows: readonly PublicStatementIdentity[]) {
  const hiddenIds = new Set<string>();
  const relatedSources = new Map<string, Array<{ url: string; title: string | null }>>();
  const buckets = new Map<string, PublicStatementIdentity[][]>();
  // Reviews belong to their original record. A withdrawal must also win over an
  // older copy that would otherwise show the same archived result again.
  const rank = (row: PublicStatementIdentity) => (
    (row.humanReviewed ? 8 : row.archivedReview === 'withdrawn' ? 4 : row.archivedReview === 'matched' ? 2 : 0)
    + Number(isXPostUrl(row.sourceUrl))
  );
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

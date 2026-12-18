import { isXPostUrl, publicCrawlCitationUrl, sourceKey } from './sourceEvidence.ts';
import { publicationDate, validPublicationDay } from './publicationWindow.ts';
import { containsTopicExcerpt, foldTopicText, topicStatementKey } from './topicWatchText.ts';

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

// Compare literal text on one source line. Fuzzy matching belongs in deduplication,
// never in publication: punctuation can change figures, signs and meaning.
export function quoteFoundInSource(quote: string, sourceText: string): boolean {
  return sourceText.split(/\r?\n/u).some(line => containsTopicExcerpt(line, quote));
}

type SignedArticle = { name: string; paragraphs: readonly string[] };
const directQuotePattern = /“([^”\n]+)”|"([^"\n]+)"|「([^」\n]+)」|『([^』\n]+)』/gu;
const quoteMarkers = /[“”"「」『』]|‘[^’]+’|(?:^|\s)'[^']+'(?=\s|[,.!?]|$)/u;
const reportingLanguage = /\b(?:said|says|stated|wrote|told|asked|according to|in the words of|quot(?:e[ds]?|ing))\b/u;
const borrowedQuote = /\b(?:quot(?:e[ds]?|ing)|cit(?:e[ds]?|ing)|recit(?:e[ds]?|ing)|read(?:s|ing)?\s+(?:aloud|out|from)|according to|in the words of)\b|朗读|转述|引述|引用|援引|照念/u;
const isBorrowedQuote = (value: string) => borrowedQuote.test(foldTopicText(value));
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
  const needle = foldTopicText(quote);
  const nameSet = new Set(names.flatMap(name => name?.trim() ? [normalizeName(name)] : []));
  if (needle.length < 10 || !nameSet.size) return false;
  const contains = (text: string) => containsTopicExcerpt(text, quote);
  if (!anchor && signedArticle && nameSet.has(normalizeName(signedArticle.name)) && signedArticle.paragraphs.some(paragraph =>
    /\b(?:I|we|my|our)\b/i.test(paragraph.slice(0, 180)) && !quoteMarkers.test(paragraph) &&
    !reportingLanguage.test(paragraph.toLowerCase()) && !isBorrowedQuote(paragraph) && contains(paragraph),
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
    // Both auto-publication paths require this person's own words, not a
    // statement read out or explicitly credited to someone else.
    if ((!anchor || anchor.quoteStart === null) && speakerLabel && !quoteMarkers.test(body) && contains(body) && !isBorrowedQuote(body)) return true;
    for (const match of line.matchAll(directQuotePattern)) {
      if (anchor && match.index !== anchor.quoteStart) continue;
      const excerpt = match[1] ?? match[2] ?? match[3] ?? match[4];
      // Nested quotations may belong to a third person, not the outer speaker.
      if (quoteMarkers.test(excerpt) || !contains(excerpt) || isBorrowedQuote(excerpt)) continue;
      const before = line.slice(0, match.index);
      const after = line.slice(match.index + match[0].length).normalize('NFKC').replace(/\s+/g, ' ');
      if (isBorrowedQuote(after.split(/[.!?。！？;；]/u, 1)[0])) continue;
      const matchesSuffix = (pattern: RegExp) => {
        const attribution = after.match(pattern);
        // A verb introducing the next quoted passage does not attribute this one.
        return !!attribution && !/^\s*[,，:：]?\s*[“"‘「『]/u.test(after.slice(attribution[0].length));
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
  const byTitle = new Map(chunks.filter(chunk => chunk.title && textSimilarity(chunk.title, item.sourceTitle) >= MIN_TITLE_SIMILARITY)
    .map(chunk => [sourceKey(chunk.url), chunk]));
  return byTitle.size === 1 ? [...byTitle.values()][0] : null;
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

function numericEvidence(quote: string): string {
  return (foldTopicText(quote).match(/(?:[+−–—-]\s*)?\d+(?:[.,]\d+)*/gu) ?? [])
    .map(token => token.replace(/\s/gu, '').replace(/[−–—]/gu, '-')).join(' ');
}

export function sameStatementEvidence(a: StatementEvidence, b: StatementEvidence): boolean {
  const day = statementDay(a.publishedAt);
  if (!day || day !== statementDay(b.publishedAt)) return false;
  const keyA = a.sourceUrl ? sourceKey(a.sourceUrl) : null;
  const keyB = b.sourceUrl ? sourceKey(b.sourceUrl) : null;
  const exact = topicStatementKey(a.evidenceQuote);
  // The same dated source passage cannot become a new record just because the
  // model categorized it differently. Keep category checks for fuzzy matches.
  if (keyA && keyA === keyB && exact && exact === topicStatementKey(b.evidenceQuote)) return true;
  // The legacy fuzzy fold discards decimal points and signs. Compare the
  // actual figures first so that e.g. 2.5, 25 and -2.5 remain distinct.
  if (a.viewpointType !== b.viewpointType || numericEvidence(a.evidenceQuote) !== numericEvidence(b.evidenceQuote)) return false;
  const quoteA = normalizeForMatch(a.evidenceQuote);
  const quoteB = normalizeForMatch(b.evidenceQuote);
  const short = Math.min(quoteA.length, quoteB.length);
  const long = Math.max(quoteA.length, quoteB.length);
  if (quoteA && quoteA === quoteB && short >= 25) return true;
  if (!keyA || !keyB) return false;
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

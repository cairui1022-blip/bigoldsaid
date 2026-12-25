import { load } from 'cheerio';
import type { CoreSourceSyncRepository } from '../db/coreSourceSyncRepository.ts';
import type { CorePlatform, VerificationLease, VerificationResult } from '../types/coreSourceSync.ts';
import type { CandidateViewpointInput } from './crawlPublication.ts';
import { nextCoreRetryAt } from './coreSourceSyncScheduler.ts';
import { beijingDayBounds, publicationDate, validPublicationDay } from './publicationWindow.ts';
import { readPublicText, youtubeVideoId } from './readPublicSource.ts';
import { publicEvidenceUrl, xPostId } from './sourceEvidence.ts';

const dayMs = 86_400_000;
const transcriptOrigins: Record<string, readonly string[]> = {
  'youtube-openai': ['https://openai.com', 'https://www.openai.com'],
  'youtube-anthropic': ['https://anthropic.com', 'https://www.anthropic.com'],
  'youtube-deepmind': ['https://deepmind.google', 'https://blog.google'],
  'youtube-nvidia': ['https://www.nvidia.com', 'https://nvidia.com', 'https://blogs.nvidia.com'],
};
const aiTopic = /\b(?:AI|AGI|LLMs?|artificial intelligence|machine learning|frontier models?|language models?|Gemini|ChatGPT|Claude|Grok|AI agents?)\b|人工智能|大语言模型|大模型|通用人工智能|智能体/iu;
const judgment = /\b(?:think|believe|expect|will|could|should|must|predict|likely|can|need|enables?|will not|more than)\b|预计|预测|认为|判断|将会|应该|有望|可能|必须|能够/iu;
const clean = (text: string) => text.normalize('NFKC').replace(/https?:\/\/[^\s]+/giu, '').replace(/\s+/gu, ' ').trim();
const meaningful = (text: string) => clean(text).length >= 24 && aiTopic.test(clean(text)) && judgment.test(clean(text));

export interface XPublicProof { id: string; handle: string; utcDay: string; text: string }
interface TranscriptLine { speaker: string; quote: string; seconds?: number }
export interface PublisherTranscript { recordedDay: string; lines: TranscriptLine[] }
export interface VerificationDeps {
  readX: (lease: VerificationLease) => Promise<XPublicProof | null>;
  readTranscript: (lease: VerificationLease) => Promise<(PublisherTranscript & { url: string }) | null>;
  findLeader: (name: string) => Promise<string | null>;
}

export function nextTranscriptCheckAt(discovered: Date, now: Date): Date | null {
  const first = beijingDayBounds(publicationDate(discovered)).start.getTime();
  const today = beijingDayBounds(publicationDate(now)).start.getTime();
  const next = Math.max(first, today) + dayMs;
  return next <= first + 3 * dayMs ? new Date(next + 495 * 60_000) : null;
}

function makeView(lease: VerificationLease, leaderId: string, day: string, quote: string, sourceUrl: string, seconds?: number): CandidateViewpointInput {
  return { leaderId, platform: lease.item.platform, sourceUrl, sourceTitle: lease.item.title, publishedAt: day,
    summary: quote.length <= 180 ? quote : `${quote.slice(0, 177)}…`, evidenceQuote: quote, evidenceTranslation: null,
    domainTag: 'AI与世界模型', viewpointType: 'judgment', timeHorizon: 'none', targetYear: null, reasoningPremise: null,
    createdByUid: 'system_core_source_sync', ...(seconds === undefined ? {} : { videoTimestampSec: seconds }) };
}

export async function verifyCoreSourceCandidate(lease: VerificationLease, now: Date, deps: VerificationDeps): Promise<VerificationResult> {
  if (lease.item.authorPlatformId !== lease.source.platformId || lease.item.platform !== lease.source.platform) {
    return { kind: 'missing_evidence', reason: 'speaker_unverified' };
  }
  if (lease.item.platform === 'x') {
    const proof = await deps.readX(lease);
    if (!proof) return { kind: 'missing_evidence', reason: 'source_unreadable' };
    const handle = lease.source.handle?.replace(/^@/, '').toLowerCase();
    if (!handle || !lease.source.leaderId || proof.id !== lease.item.contentId || proof.handle.toLowerCase() !== handle) return { kind: 'missing_evidence', reason: 'speaker_unverified' };
    const stamp = new Date(lease.item.uploadedAt);
    if (!Number.isFinite(stamp.getTime()) || stamp > now || stamp.toISOString().slice(0, 10) !== proof.utcDay) return { kind: 'missing_evidence', reason: 'date_unverified' };
    const quote = lease.item.text.trim().replace(/(?:\s+https?:\/\/\S+)+\s*$/iu, '').trim();
    if (!quote || clean(quote) !== clean(proof.text)) return { kind: 'missing_evidence', reason: 'quote_unverified' };
    if (!meaningful(quote)) return { kind: 'out_of_scope' };
    const url = `https://x.com/${handle}/status/${proof.id}`;
    return { kind: 'verified', evidenceUrl: url, views: [makeView(lease, lease.source.leaderId, publicationDate(stamp), quote, url)] };
  }
  const proof = await deps.readTranscript(lease);
  if (!proof) return { kind: 'missing_evidence', reason: 'missing_transcript' };
  if (!validPublicationDay(proof.recordedDay) || proof.recordedDay > publicationDate(now) || proof.recordedDay > publicationDate(new Date(lease.item.uploadedAt))) return { kind: 'missing_evidence', reason: 'date_unverified' };
  const relevant = proof.lines.filter(line => meaningful(line.quote));
  if (!relevant.length) return { kind: 'out_of_scope' };
  const views: CandidateViewpointInput[] = [];
  const leaders = new Map<string, string | null>();
  for (const line of relevant.slice(0, 20)) {
    if (!leaders.has(line.speaker)) leaders.set(line.speaker, await deps.findLeader(line.speaker));
    const id = leaders.get(line.speaker);
    if (id && !views.some(v => v.leaderId === id && v.evidenceQuote === line.quote)) {
      views.push(makeView(lease, id, proof.recordedDay, line.quote, lease.item.sourceUrl, line.seconds));
      if (views.length === 5) break;
    }
  }
  return views.length ? { kind: 'verified', evidenceUrl: proof.url, views } : { kind: 'missing_evidence', reason: 'speaker_not_registered' };
}

/** Do not scrape YouTube player tracks: this adapter only accepts publisher-provided public text. */
export function parsePublisherTranscript(html: string, expectedVideoId: string): PublisherTranscript | null {
  const $ = load(html);
  $('script,style,nav,footer,aside,[hidden],[aria-hidden=true]').remove();
  const root = $('article').first().length ? $('article').first() : $('main').first();
  if (!root.length || /(?:purchase access|sign in to (?:read|view) (?:the |this )?transcript|subscribe to read|会员专享)/iu.test(root.text())) return null;
  const linked = root.find('a[href],iframe[src]').toArray().some(node => {
    const url = publicEvidenceUrl($(node).attr('href') ?? $(node).attr('src'));
    return !!url && youtubeVideoId(url) === expectedVideoId;
  });
  if (!linked) return null;
  const days = root.find('p,time,[data-recorded-date]').toArray().flatMap(node => {
    const value = $(node).attr('data-recorded-date') ?? $(node).text().trim().match(/^(?:recorded(?: on)?|event date|演讲日期|录制日期)\s*[:：]?\s*(\d{4}-\d{2}-\d{2})$/iu)?.[1];
    const day = value && validPublicationDay(value);
    return day ? [day] : [];
  });
  if (new Set(days).size !== 1) return null;
  const region = root.find('[data-transcript],#transcript,[itemprop=transcript]').first();
  const blocks = region.length ? region.find('p,li,pre').toArray() : (() => {
    const heading = root.find('h2,h3,h4').filter((_, el) => /^(?:(?:full |video )?transcript|完整逐字稿|逐字稿)$/iu.test($(el).text().trim())).first();
    return heading.nextUntil('h2,h3,h4').toArray();
  })();
  const lines = blocks.flatMap(node => $(node).text().trim().split('\n').flatMap(text => {
    const match = text.trim().match(/^(?:\[(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\]\s*)?([\p{L}\p{M} .’'-]{2,70})[:：]\s*(.{12,3000})$/u);
    if (!match) return [];
    const quote = match[5].trim();
    if (/\b(?:said that|told me that|according to)\b|转述|据.+称/iu.test(quote)) return [];
    const seconds = match[3] === undefined ? undefined : Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
    return [{ speaker: match[4].trim(), quote, ...(seconds === undefined ? {} : { seconds }) }];
  }));
  return lines.length ? { recordedDay: days[0], lines: lines.slice(0, 100) } : null;
}

export async function readCoreXEmbed(lease: VerificationLease, fetchImpl: typeof fetch = fetch): Promise<XPublicProof | null> {
  const id = lease.item.contentId;
  const handle = lease.source.handle?.replace(/^@/, '').toLowerCase();
  if (!handle || !/^[a-z0-9_]{1,15}$/.test(handle) || !/^\d{1,20}$/.test(id)) return null;
  const url = new URL('https://publish.twitter.com/oembed');
  url.search = new URLSearchParams({ url: `https://twitter.com/${handle}/status/${id}`, omit_script: 'true', dnt: 'true' }).toString();
  const res = await fetchImpl(url, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
  if (res.status === 429 || res.status >= 500) throw new Error('temporary_source_error');
  if (!res.ok) return null;
  const data = await res.json() as { html?: string; author_url?: string };
  if (typeof data.html !== 'string' || data.html.length > 50_000) return null;
  const author = publicEvidenceUrl(data.author_url);
  if (!author || !['twitter.com', 'x.com', 'www.twitter.com', 'www.x.com'].includes(author.hostname) || author.pathname !== `/${handle}` && author.pathname.toLowerCase() !== `/${handle}`) return null;
  const $ = load(data.html);
  const original = $('blockquote.twitter-tweet').first();
  const links = original.children('a').toArray().map(el => ({ url: publicEvidenceUrl($(el).attr('href')), label: $(el).text() }));
  const dated = links.find(entry => entry.url && xPostId(entry.url) === id && entry.url.pathname.split('/')[1]?.toLowerCase() === handle
    && /^[A-Za-z]+ \d{1,2}, \d{4}$/.test(entry.label.trim()));
  const millis = dated ? Date.parse(`${dated.label.trim()} UTC`) : NaN;
  const text = original.children('p').first().text().trim();
  return Number.isFinite(millis) && text ? { id, handle, utcDay: new Date(millis).toISOString().slice(0, 10), text } : null;
}

export async function readCorePublisherTranscript(lease: VerificationLease, description = lease.item.text) {
  const allowed = transcriptOrigins[lease.source.id] ?? [];
  const acceptable = (url: URL) => allowed.includes(url.origin) && url.username === '' && url.password === '';
  const urls = [...new Set(description.match(/https:\/\/[^\s<>"']+/gu) ?? [])].flatMap(value => {
    const url = publicEvidenceUrl(value.replace(/[.,;)]+$/u, ''));
    return url && acceptable(url) ? [url] : [];
  }).slice(0, 3);
  let temporaryFailure = false;
  for (const url of urls) {
    try {
      const page = await readPublicText(url, 10_000, acceptable);
      if (!acceptable(page.finalUrl) || !/html/i.test(page.mime)) continue;
      const transcript = parsePublisherTranscript(page.body, lease.item.contentId);
      if (transcript) return { ...transcript, url: page.finalUrl.origin + page.finalUrl.pathname };
    } catch (error) {
      if (error instanceof Error && !/404|403|Unsupported source redirect/.test(error.message)) temporaryFailure = true;
    }
  }
  if (temporaryFailure) throw new Error('temporary_transcript_error');
  return null;
}

export async function runCoreVerificationTick(now: Date, input: {
  repo: Pick<CoreSourceSyncRepository, 'claimVerification' | 'finishVerification'>;
  platforms: CorePlatform[];
  deps: VerificationDeps;
  onError?: () => void;
}): Promise<void> {
  if (!input.platforms.length) return;
  for (let i = 0; i < 6; i++) {
    const lease = await input.repo.claimVerification(now, input.platforms);
    if (!lease) return;
    const retry = { kind: 'retryable' as const, reason: 'upstream' as const, nextAt: nextCoreRetryAt(now, lease.attempt, 'upstream') };
    let result: VerificationResult;
    try { result = await verifyCoreSourceCandidate(lease, now, input.deps); }
    catch { result = retry; }
    try { await input.repo.finishVerification(lease, result, now); }
    catch {
      await input.repo.finishVerification(lease, { ...retry, reason: 'write_failed' }, now).catch(() => input.onError?.());
    }
  }
}

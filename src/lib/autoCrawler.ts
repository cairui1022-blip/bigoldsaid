import { and, asc, desc, eq, gte, inArray, isNotNull, lt, or } from 'drizzle-orm';
import { autoCrawlConfigLock, db, sourceIngestionLock, tryAcquireAutoCrawlWorker } from '../db/index.ts';
import {
  atomicViewpoints,
  autoCrawlCandidates,
  autoCrawlRuns,
  leaders,
  rawContents,
  systemSettings,
  type AutoCrawlHoldReason,
  type AutoCrawlLeaderLog,
  type AutoCrawlTarget,
} from '../db/schema.ts';
import { ensureDatabaseSeeded } from '../db/seed.ts';
import { DOMAIN_TAGS, TIME_HORIZONS } from './constants.ts';
import { discoverLeaderPublicVoicesWithSearch,
  generateEmbedding,
  type DiscoveredPublicVoice,
  hasTextAi,
  structureVerifiedPublicVoice,
} from './gemini.ts';
import { AiServiceError } from './aiServiceError.ts';
import { canReadCrawlRedirect, crawlPublisherKey, effectiveSourcePlatform, isSearchOrMarketPage, isXPostUrl, isXSiteUrl, manualPublicSourceUrl, publicCrawlCitationUrl, sourceKey, xPostId } from './sourceEvidence.ts';
import { readPublicSource } from './readPublicSource.ts';
import { discoverLeaderFeedCandidates, readConnectedTopicSource } from './topicWatchConnectors.ts';
import {
  AUTO_CRAWL_DEFAULTS_VERSION,
  MAX_LOOKBACK_DAYS,
  SCHEDULE_RETRY_COOLDOWN_MS,
  completedScheduleDate,
  decideScheduledRun,
  describeScheduleToday,
  planRotationCoverage,
  resolveStoredPublishMode,
  retryExhausted,
  staleRunCutoff,
  summarizeRunOutcome,
} from './autoCrawlPolicy.ts';
import {
  matchGroundingChunk,
  normalizeForMatch,
  quoteAttributedToSpeaker,
  quoteFoundInSource,
  resolvePublishedDate,
  sameSource,
  sameStatementEvidence,
} from './autoCrawlVerify.ts';
import { invalidatePublicReadCache } from './serverCache.ts';
import { beijingDayBounds, publicationDate, validPublicationDay } from './publicationWindow.ts';
import { normalizeHorizonAndYear } from './prompts.ts';

export const AUTO_CRAWL_CONFIG_KEY = 'auto_crawl_config';

export type AutoCrawlPublishMode = 'auto_publish' | 'review_queue';

const CRAWL_ACTION_ERRORS = {
  busy: [409, '当前已有正在执行的采集任务，请等待本轮完成后再启动。'],
  search_unavailable: [503, '联网采集服务暂不可用，请检查「AI 设置」后重试。'],
  candidate_missing: [404, '待核验条目不存在。'],
  already_reviewed: [409, '该条目已被处理或移除，请刷新待核验队列。'],
  invalid_source: [422, '待核验条目没有有效的公开来源，不能直接上线。'],
  invalid_date: [422, '请打开原文核对并补录有效的发布日期，日期不能晚于今天或覆盖已核实的原文日期。'],
} as const;

export class AutoCrawlActionError extends Error {
  readonly code: keyof typeof CRAWL_ACTION_ERRORS;
  readonly statusCode: number;

  constructor(code: keyof typeof CRAWL_ACTION_ERRORS) {
    const [statusCode, message] = CRAWL_ACTION_ERRORS[code];
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

type CrawlDatabase = Pick<typeof db, 'select' | 'update' | 'insert' | 'execute'>;
type CrawlWorkerDatabase = CrawlDatabase & Pick<typeof db, 'transaction'>;
type CrawlRun = typeof autoCrawlRuns.$inferSelect;

export interface AutoCrawlConfig {
  enabled: boolean;
  publishMode: AutoCrawlPublishMode;
  scheduleHourUtc8: number; // 0..23 Beijing Time (UTC+8)
  leadersPerRun: number; // 1..20
  lookbackDays: number; // 1..30
  roundRobinOffset: number;
  lastScheduledDate: string | null; // YYYY-MM-DD in UTC+8
  focusLeaderIds: string[];
  defaultsVersion: number;
}

export const DEFAULT_AUTO_CRAWL_CONFIG: AutoCrawlConfig = {
  enabled: true,
  // Crawling updates the product by default; only statements whose quote could not be checked
  // against the source stay in the admin queue.
  publishMode: 'auto_publish',
  scheduleHourUtc8: 8,
  leadersPerRun: 10,
  lookbackDays: 1,
  roundRobinOffset: 0,
  lastScheduledDate: null,
  focusLeaderIds: [],
  defaultsVersion: AUTO_CRAWL_DEFAULTS_VERSION,
};

let activeRunId: string | null = null;
let schedulerTimer: ReturnType<typeof setInterval> | null = null;
let scheduleCheckInFlight = false;
let lastScheduleAttemptAt: number | null = null;

function shiftDateDays(isoDate: string, deltaDays: number): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function isSafePublicHttpUrl(rawUrl: string): URL | null {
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

/**
 * Google grounding hands back redirect links. Follow only those redirects, validating every hop,
 * so the candidate can be stored against the publisher's own address. Reachability alone is never
 * treated as proof: the statement is checked against the source text afterwards.
 */
export type GroundingRedirectFailure = 'timeout' | 'network' | 'rate_limited' | 'access_denied' | 'not_found' | 'redirect';

export async function resolveGroundingRedirect(candidateUrl: string, onFailure?: (reason: GroundingRedirectFailure) => void): Promise<string | null> {
  const isGroundingRedirect = (url: URL) => url.hostname === 'vertexaisearch.cloud.google.com' &&
    url.pathname.includes('grounding-api-redirect');
  let current = isSafePublicHttpUrl(candidateUrl.trim());
  const requestHeaders = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
  };

  for (let hop = 0; current && hop <= 5; hop++) {
    // Only contact the provider to unwrap its link. The publisher itself is only read through
    // the DNS-pinned public reader using the same sanitized URL that can be cited.
    if (!isGroundingRedirect(current)) return publicCrawlCitationUrl(current.href)?.href ?? null;
    if (hop === 5) { onFailure?.('redirect'); return null; }
    const signal = AbortSignal.timeout(6000);
    try {
      const res = await fetch(current.href, { method: 'HEAD', redirect: 'manual', headers: requestHeaders, signal });
      res.body?.cancel().catch(() => {});
      const location = res.headers.get('location');
      if (res.status < 300 || res.status >= 400 || !location) {
        onFailure?.(res.status === 429 ? 'rate_limited' : [401, 403].includes(res.status) ? 'access_denied' :
          [404, 410].includes(res.status) ? 'not_found' : 'redirect');
        return null;
      }
      current = isSafePublicHttpUrl(new URL(location, current).href);
    } catch {
      onFailure?.(signal.aborted ? 'timeout' : 'network');
      return null;
    }
  }
  return null;
}

interface VerifiedSource {
  url: string;
  /** The publisher page could be read. */
  readable: boolean;
  /** The source supplies the original date and attributes these words to the target speaker. */
  quoteVerified: boolean;
  publishedAt: string | null;
  holdReason: AutoCrawlHoldReason | null;
}

/**
 * Reads the candidate's own source and checks the date, excerpt, and speaker.
 * A missing or unreadable link never borrows an unrelated search result.
 */
async function verifyCandidateSource(params: {
  url: string;
  evidenceQuote: string;
  speakerNames: readonly (string | null | undefined)[];
  xHandle: string | null;
  claimedDate: string;
  window: { from: string; to: string };
}): Promise<VerifiedSource> {
  const base: VerifiedSource = {
    url: params.url,
    readable: false,
    quoteVerified: false,
    publishedAt: null,
    holdReason: 'source_unreadable',
  };

  const parsed = isSafePublicHttpUrl(params.url);
  if (!parsed || isSearchOrMarketPage(parsed) || (isXSiteUrl(parsed.href) && !isXPostUrl(parsed.href))) return base;
  const postId = xPostId(parsed);
  const handle = params.xHandle?.trim().match(/^@?([a-z0-9_]{1,15})$/i)?.[1]?.toLowerCase();
  if (postId && !handle) return { ...base, holdReason: 'speaker_unverified' };

  let page: Awaited<ReturnType<typeof readPublicSource>> | NonNullable<Awaited<ReturnType<typeof readConnectedTopicSource>>>;
  try {
    const speaker = params.speakerNames.find(name => name?.trim());
    const connected = await readConnectedTopicSource(parsed, speaker ? { url: parsed.href, quote: params.evidenceQuote, speaker } : undefined);
    if (postId && !connected?.finalUrl) return base;
    page = connected ?? await readPublicSource(parsed, { topicWatch: true, allowRedirect: target => canReadCrawlRedirect(parsed, target) });
  } catch {
    return base;
  }
  const finalUrl = publicCrawlCitationUrl(page.finalUrl ?? parsed.href);
  if (!finalUrl || isSearchOrMarketPage(finalUrl) || !page.rawText.trim() ||
      (page.finalUrl && !sameSource(page.finalUrl, finalUrl.href)) || postId !== xPostId(finalUrl) ||
      (!postId && !canReadCrawlRedirect(parsed, finalUrl))) return base;

  const readable = { ...base, url: finalUrl.href, readable: true };
  const date = resolvePublishedDate(params.claimedDate, page.verifiedPublishedAt, params.window);
  if (!date.date) {
    return {
      ...readable, publishedAt: validPublicationDay(page.verifiedPublishedAt),
      holdReason: date.reason === 'unverified' ? 'date_unverified' : 'date_mismatch',
    };
  }
  if (!quoteFoundInSource(params.evidenceQuote, page.rawText)) {
    return { ...readable, publishedAt: date.date, holdReason: 'quote_not_found' };
  }
  if ((postId && finalUrl.pathname.split('/')[1]?.toLowerCase() !== handle) ||
      !quoteAttributedToSpeaker(params.evidenceQuote, page.rawText, params.speakerNames, 'signedArticle' in page ? page.signedArticle : null)) {
    return { ...readable, publishedAt: date.date, holdReason: 'speaker_unverified' };
  }
  return { ...readable, quoteVerified: true, publishedAt: date.date, holdReason: null };
}

function inferPlatformFromUrl(url: string, fallback: string): string {
  const normalized = effectiveSourcePlatform(fallback, url);
  if (normalized === 'x') return normalized;
  const host = manualPublicSourceUrl(url)?.hostname.toLowerCase().replace(/\.$/, '') ?? '';
  const onDomain = (...domains: string[]) => domains.some(domain => host === domain || host.endsWith(`.${domain}`));
  if (onDomain('weibo.com', 'truthsocial.com', 'threads.net', 'substack.com', 'linkedin.com') || /^(blog|blogs)\./.test(host)) return 'social';
  if (onDomain('arxiv.org', 'nature.com', 'science.org')) return 'paper';
  if (onDomain('youtube.com', 'youtu.be')) return 'youtube';
  return normalized;
}

export async function getAutoCrawlConfig(): Promise<AutoCrawlConfig> {
  await ensureDatabaseSeeded();
  return readAutoCrawlConfig(db);
}

async function readAutoCrawlConfig(database: CrawlDatabase): Promise<AutoCrawlConfig> {
  const rows = await database
    .select({ value: systemSettings.value })
    .from(systemSettings)
    .where(eq(systemSettings.key, AUTO_CRAWL_CONFIG_KEY))
    .limit(1);

  if (!rows[0]?.value) return { ...DEFAULT_AUTO_CRAWL_CONFIG };
  try {
    const parsed = JSON.parse(rows[0].value) as Partial<AutoCrawlConfig>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_AUTO_CRAWL_CONFIG.enabled,
      publishMode: resolveStoredPublishMode(parsed),
      defaultsVersion: AUTO_CRAWL_DEFAULTS_VERSION,
      scheduleHourUtc8:
        typeof parsed.scheduleHourUtc8 === 'number' &&
        Number.isInteger(parsed.scheduleHourUtc8) &&
        parsed.scheduleHourUtc8 >= 0 &&
        parsed.scheduleHourUtc8 <= 23
          ? parsed.scheduleHourUtc8
          : DEFAULT_AUTO_CRAWL_CONFIG.scheduleHourUtc8,
      leadersPerRun:
        typeof parsed.leadersPerRun === 'number' &&
        Number.isInteger(parsed.leadersPerRun) &&
        parsed.leadersPerRun >= 1 &&
        parsed.leadersPerRun <= 20
          ? parsed.leadersPerRun
          : DEFAULT_AUTO_CRAWL_CONFIG.leadersPerRun,
      lookbackDays:
        typeof parsed.lookbackDays === 'number' &&
        Number.isInteger(parsed.lookbackDays) &&
        parsed.lookbackDays >= 1 &&
        parsed.lookbackDays <= 30
          ? parsed.lookbackDays
          : DEFAULT_AUTO_CRAWL_CONFIG.lookbackDays,
      roundRobinOffset:
        typeof parsed.roundRobinOffset === 'number' && parsed.roundRobinOffset >= 0
          ? Math.floor(parsed.roundRobinOffset)
          : 0,
      lastScheduledDate: typeof parsed.lastScheduledDate === 'string' ? parsed.lastScheduledDate : null,
      focusLeaderIds: Array.isArray(parsed.focusLeaderIds)
        ? parsed.focusLeaderIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return { ...DEFAULT_AUTO_CRAWL_CONFIG };
  }
}

export async function saveAutoCrawlConfig(patch: Partial<AutoCrawlConfig>): Promise<AutoCrawlConfig> {
  await ensureDatabaseSeeded();
  return db.transaction(tx => writeAutoCrawlConfig(tx, patch));
}

async function writeAutoCrawlConfig(tx: CrawlDatabase, patch: Partial<AutoCrawlConfig>): Promise<AutoCrawlConfig> {
  await tx.execute(autoCrawlConfigLock);
  const current = await readAutoCrawlConfig(tx);
  const next: AutoCrawlConfig = {
    ...current,
    ...patch,
    // Stamping the version keeps an explicit admin choice from being reset by the default migration.
    defaultsVersion: AUTO_CRAWL_DEFAULTS_VERSION,
    scheduleHourUtc8: Math.max(0, Math.min(23, Math.round(patch.scheduleHourUtc8 ?? current.scheduleHourUtc8))),
    leadersPerRun: Math.max(1, Math.min(20, Math.round(patch.leadersPerRun ?? current.leadersPerRun))),
    lookbackDays: Math.max(1, Math.min(MAX_LOOKBACK_DAYS, Math.round(patch.lookbackDays ?? current.lookbackDays))),
  };

  const payload = JSON.stringify(next);
  await tx
    .insert(systemSettings)
    .values({
      key: AUTO_CRAWL_CONFIG_KEY,
      value: payload,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: systemSettings.key,
      set: {
        value: payload,
        updatedAt: new Date(),
      },
    });

  return next;
}

export function computeNextScheduledRunLabel(config: AutoCrawlConfig, now = new Date()): string {
  if (!config.enabled) return '已暂停定时采集';
  const date = publicationDate(now);
  const hh = String(config.scheduleHourUtc8).padStart(2, '0');
  if (config.lastScheduledDate === date) {
    return `明日 ${shiftDateDays(date, 1)} ${hh}:00 (北京时间)`;
  }
  return `今日 ${date} ${hh}:00 (北京时间)`;
}

type CandidateViewpointInput = {
  leaderId: string;
  platform: string;
  sourceTitle: string;
  sourceUrl: string;
  publishedAt: string;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string | null;
  domainTag: string;
  viewpointType: string;
  timeHorizon: string;
  targetYear: number | null;
  reasoningPremise: string | null;
  createdByUid?: string | null;
};

type CandidatePublication = { status: 'published' | 'duplicate'; viewpointId: string };
type ApprovalSkipReason = 'candidate_missing' | 'already_reviewed' | 'invalid_source' | 'invalid_date';
type BatchApprovalItem = { id: string } & (
  | CandidatePublication
  | { status: 'skipped'; reason: ApprovalSkipReason; message: string }
  | { status: 'failed'; reason: 'write_failed'; message: string }
);
export interface AutoCrawlBatchApprovalResult {
  approved: number;
  duplicates: number;
  skipped: number;
  failed: number;
  items: BatchApprovalItem[];
}

function embedCandidate(params: Pick<CandidateViewpointInput, 'summary' | 'evidenceQuote' | 'reasoningPremise'>) {
  return generateEmbedding(`${params.summary}\n${params.evidenceQuote}\n${params.reasoningPremise ?? ''}`).catch(() => null);
}

/** Writes within the caller's transaction, which also owns the source lock and candidate audit. */
async function publishCandidateViewpoint(
  tx: CrawlDatabase, params: CandidateViewpointInput, embedding: number[] | null,
): Promise<CandidatePublication> {
  const date = validPublicationDay(params.publishedAt);
  if (!date || date > publicationDate(new Date())) throw new AutoCrawlActionError('invalid_date');
  const pubDate = new Date(`${date}T00:00:00Z`);
  const duplicateId = await findPublishedStatement(tx, params.leaderId, params);
  if (duplicateId) return { status: 'duplicate', viewpointId: duplicateId };

  const [existingRaw] = await tx
    .select({ id: rawContents.id, rawText: rawContents.rawText })
    .from(rawContents)
    .where(eq(rawContents.sourceUrl, params.sourceUrl))
    .limit(1);

  let rawId: string;
  if (existingRaw) {
    rawId = existingRaw.id;
    if (!existingRaw.rawText.includes(params.evidenceQuote)) {
      await tx.update(rawContents).set({ rawText: `${existingRaw.rawText}\n\n${params.evidenceQuote}` }).where(eq(rawContents.id, rawId));
    }
  } else {
    const [insertedRaw] = await tx
      .insert(rawContents)
      .values({
        leaderId: params.leaderId,
        platform: params.platform,
        sourceUrl: params.sourceUrl,
        title: params.sourceTitle,
        rawText: params.evidenceQuote,
        publishedAt: pubDate,
        status: 'processed',
        createdByUid: params.createdByUid ?? 'system_auto_crawler',
      })
      .returning({ id: rawContents.id });
    rawId = insertedRaw.id;
  }

  const [insertedVp] = await tx
    .insert(atomicViewpoints)
    .values({
      leaderId: params.leaderId,
      rawContentId: rawId,
      summary: params.summary,
      evidenceQuote: params.evidenceQuote,
      evidenceTranslation: params.evidenceTranslation,
      sourceCitation: params.sourceTitle,
      viewpointType: params.viewpointType,
      domainTag: params.domainTag,
      timeHorizon: params.timeHorizon,
      targetYear: params.targetYear,
      reasoningPremise: params.reasoningPremise,
      sourceDateVerified: true,
      embedding,
      publishedAt: pubDate,
    })
    .returning({ id: atomicViewpoints.id });
  return { status: 'published', viewpointId: insertedVp.id };
}

async function persistViewpointFromCandidate(
  params: CandidateViewpointInput, database: CrawlWorkerDatabase,
  afterResolve: (tx: CrawlDatabase, publication: CandidatePublication) => Promise<void>,
): Promise<CandidatePublication> {
  const knownDuplicate = await findPublishedStatement(database, params.leaderId, params);
  const embedding = knownDuplicate ? null : await embedCandidate(params);
  const result = await database.transaction(async tx => {
    await tx.execute(sourceIngestionLock);
    const publication = await publishCandidateViewpoint(tx, params, embedding);
    await afterResolve(tx, publication);
    return publication;
  });
  if (result.status === 'published') invalidatePublicReadCache();
  return result;
}

type CrawlStatement = Pick<CandidateViewpointInput, 'summary' | 'evidenceQuote' | 'publishedAt' | 'viewpointType' | 'sourceUrl'>;

async function findPublishedStatement(database: CrawlDatabase, leaderId: string, evidence: CrawlStatement) {
  const existingVps = await database
    .select({
      id: atomicViewpoints.id,
      summary: atomicViewpoints.summary,
      evidenceQuote: atomicViewpoints.evidenceQuote,
      rawUrl: rawContents.sourceUrl,
      publishedAt: atomicViewpoints.publishedAt,
      viewpointType: atomicViewpoints.viewpointType,
    })
    .from(atomicViewpoints)
    .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
    .where(and(eq(atomicViewpoints.leaderId, leaderId), eq(atomicViewpoints.sourceDateVerified, true)));
  return existingVps.find(existing => sameStatementEvidence({ ...existing, sourceUrl: existing.rawUrl }, evidence))?.id;
}

/** Clear only the same original excerpt; keep the initial hold and run intact for the audit. */
async function closeMatchingPendingCandidates(
  tx: CrawlDatabase, entry: Pick<CandidateViewpointInput, 'leaderId' | 'sourceUrl' | 'evidenceQuote' | 'publishedAt'>,
  viewpointId: string, resolvedByUid: string,
) {
  const pending = await tx.select({
    id: autoCrawlCandidates.id, sourceUrl: autoCrawlCandidates.sourceUrl, evidenceQuote: autoCrawlCandidates.evidenceQuote,
    sourceDateVerified: autoCrawlCandidates.sourceDateVerified, publishedAt: autoCrawlCandidates.publishedAt,
  }).from(autoCrawlCandidates).where(and(eq(autoCrawlCandidates.leaderId, entry.leaderId), eq(autoCrawlCandidates.status, 'pending')));
  const quote = normalizeForMatch(entry.evidenceQuote);
  const ids = pending.filter(candidate =>
    sameSource(candidate.sourceUrl, entry.sourceUrl) && normalizeForMatch(candidate.evidenceQuote) === quote &&
    (!candidate.sourceDateVerified || candidate.publishedAt === entry.publishedAt),
  ).map(candidate => candidate.id);
  if (!ids.length) return;
  await tx.update(autoCrawlCandidates).set({
    status: 'superseded', publishedViewpointId: viewpointId, reviewedByUid: resolvedByUid, reviewedAt: new Date(),
  }).where(and(eq(autoCrawlCandidates.status, 'pending'), inArray(autoCrawlCandidates.id, ids)));
}

async function isDuplicateHeldStatement(database: CrawlDatabase, leaderId: string, evidence: CrawlStatement): Promise<boolean> {
  if (await findPublishedStatement(database, leaderId, evidence)) return true;
  const existingCands = await database
    .select({
      summary: autoCrawlCandidates.summary,
      evidenceQuote: autoCrawlCandidates.evidenceQuote,
      sourceUrl: autoCrawlCandidates.sourceUrl,
      publishedAt: autoCrawlCandidates.publishedAt,
      sourceDateVerified: autoCrawlCandidates.sourceDateVerified,
      viewpointType: autoCrawlCandidates.viewpointType,
    })
    .from(autoCrawlCandidates)
    .where(and(
      eq(autoCrawlCandidates.leaderId, leaderId),
      inArray(autoCrawlCandidates.status, ['pending', 'approved', 'auto_published'])
    ));

  return existingCands.some(candidate => sameStatementEvidence(candidate, evidence)
    || (!candidate.sourceDateVerified && !validPublicationDay(evidence.publishedAt)
      && sameSource(candidate.sourceUrl, evidence.sourceUrl)
      && normalizeForMatch(candidate.evidenceQuote) === normalizeForMatch(evidence.evidenceQuote)));
}

export interface StartAutoCrawlOptions {
  trigger: 'scheduled' | 'manual';
  mode?: AutoCrawlPublishMode;
  leaderIds?: string[];
  leadersCount?: number;
  lookbackDays?: number;
  adminUid?: string;
}

type LatestScheduledRun = Pick<CrawlRun, 'id' | 'startedAt' | 'finishedAt' | 'status' | 'leadersFailed' | 'itemsPublished' | 'errorMessage' | 'lookbackDays' | 'targets' | 'details' | 'rotationNextOffset' | 'retryOfRunId'>;

async function latestScheduledRun(database: CrawlDatabase): Promise<LatestScheduledRun | null> {
  const [run] = await database.select().from(autoCrawlRuns)
    .where(eq(autoCrawlRuns.trigger, 'scheduled'))
    .orderBy(desc(autoCrawlRuns.startedAt), desc(autoCrawlRuns.id)).limit(1);
  return run ?? null;
}

function incompleteTargets(run: LatestScheduledRun) {
  if (!run.targets) return null; // No record of which people were never started in an older run.
  const completed = new Set(run.details.filter(detail => detail.status === 'completed').map(detail => detail.leaderId));
  return run.targets.filter(target => !completed.has(target.leaderId));
}

async function finishCrawl(database: CrawlWorkerDatabase, run: {
  id: string; startedAt: Date; rotationNextOffset: number | null;
}, patch: Partial<CrawlRun>) {
  await database.transaction(async (tx) => {
    if (patch.status === 'completed' && !patch.errorMessage && run.rotationNextOffset != null) {
      await writeAutoCrawlConfig(tx, {
        roundRobinOffset: run.rotationNextOffset,
        lastScheduledDate: publicationDate(run.startedAt),
      });
    }
    await tx.update(autoCrawlRuns).set({ ...patch, finishedAt: new Date() }).where(eq(autoCrawlRuns.id, run.id));
  });
  invalidatePublicReadCache();
}

async function recoverInterruptedCrawls(database: CrawlWorkerDatabase, now: Date) {
  // This session owns the worker lock. The grace period is only for pre-upgrade rows without
  // checkpoints. It is not a substitute for stopping old schedulers before the upgrade.
  const inactive = await database.select().from(autoCrawlRuns).where(and(
    eq(autoCrawlRuns.status, 'running'),
    or(isNotNull(autoCrawlRuns.targets), lt(autoCrawlRuns.startedAt, staleRunCutoff(now)))
  ));
  for (const run of inactive) {
    if (run.targets?.length && incompleteTargets(run)?.length === 0) {
      await finishCrawl(database, run, { status: 'completed', errorMessage: null });
    } else {
      const next = run.trigger === 'manual' ? '手动任务不会自动补跑，可按需再次触发。' : '仅在定时采集可用时补跑未完成人物。';
      await finishCrawl(database, run, { status: 'interrupted', errorMessage: `上次采集异常中断。已保留保存成功的结果。${next}` });
    }
  }
}

/** Manual requests return the recorded run immediately; the same worker owns scheduled runs. */
export async function startAutoCrawlRun(options: StartAutoCrawlOptions) {
  const started = await launchAutoCrawl(options);
  if (!started) throw new AutoCrawlActionError('busy');
  return started;
}

async function launchAutoCrawl(options: StartAutoCrawlOptions): Promise<{
  runId: string;
  mode: AutoCrawlPublishMode;
  targetLeaderCount: number;
} | null> {
  if (activeRunId) return null;
  await ensureDatabaseSeeded();
  const worker = await tryAcquireAutoCrawlWorker();
  if (!worker) return null;
  const { database } = worker;
  let handedOff = false;
  try {
    const scheduled = options.trigger === 'scheduled';
    await recoverInterruptedCrawls(database, new Date());
    const [legacyRunning] = await database.select({ id: autoCrawlRuns.id }).from(autoCrawlRuns)
      .where(eq(autoCrawlRuns.status, 'running')).limit(1);
    if (legacyRunning) return null;

    const config = await readAutoCrawlConfig(database);
    const previous = scheduled ? await latestScheduledRun(database) : null;
    const successDate = completedScheduleDate(previous);
    const exhausted = retryExhausted(previous);
    const servedDate = exhausted && previous ? publicationDate(previous.startedAt) : successDate;
    const available = await hasTextAi();
    const failedAt = previous && !successDate && previous.status !== 'interrupted'
      ? previous.finishedAt?.getTime() ?? null : null;
    const shouldSkip = (now: Date) => scheduled && decideScheduledRun({
      enabled: config.enabled,
      hasApiKey: available,
      activeRunId,
      scheduleHourUtc8: config.scheduleHourUtc8,
      lastScheduledDate: servedDate,
      now,
      lastAttemptAt: Math.max(lastScheduleAttemptAt ?? -Infinity, failedAt ?? -Infinity),
      retryCooldownMs: SCHEDULE_RETRY_COOLDOWN_MS,
    }).action === 'skip';
    if (shouldSkip(new Date())) return null;
    if (!scheduled && !available) throw new AutoCrawlActionError('search_unavailable');

    const mode = options.mode ?? config.publishMode;
    const allLeaders = await database.select({
      id: leaders.id, name: leaders.name, nameCn: leaders.nameCn,
      company: leaders.company, title: leaders.title, xHandle: leaders.xHandle,
    }).from(leaders).orderBy(asc(leaders.createdAt), asc(leaders.name), asc(leaders.id));
    const focusSet = new Set(config.focusLeaderIds);
    const rotationPool = focusSet.size ? allLeaders.filter(leader => focusSet.has(leader.id)) : allLeaders;
    const coverage = scheduled ? planRotationCoverage({
      scopeCount: rotationPool.length, configuredBatch: config.leadersPerRun,
      configuredLookback: config.lookbackDays,
    }) : null;
    const batchSize = coverage?.batchSize ?? Math.max(1, Math.min(20, options.leadersCount ?? config.leadersPerRun));
    const explicit = new Set(options.leaderIds ?? []);
    const retry = previous && !successDate && !exhausted ? previous : null;
    const priorTargets = retry ? incompleteTargets(retry) : null;
    const retryIds = new Set(priorTargets?.map(target => target.leaderId)
      ?? retry?.details.filter(detail => detail.error).map(detail => detail.leaderId));
    const retryLeaders = allLeaders.filter(leader => retryIds.has(leader.id));
    const rotationStart = exhausted ? previous?.rotationNextOffset ?? config.roundRobinOffset : config.roundRobinOffset;
    let selectedLeaders: typeof allLeaders;
    if (retryLeaders.length > 0) {
      selectedLeaders = retryLeaders;
    } else if (explicit.size > 0) {
      selectedLeaders = allLeaders.filter(leader => explicit.has(leader.id)).slice(0, 20);
    } else {
      const start = rotationStart % Math.max(1, rotationPool.length);
      selectedLeaders = Array.from({ length: Math.min(batchSize, rotationPool.length) },
        (_, i) => rotationPool[(start + i) % rotationPool.length]);
    }
    const rotationNextOffset = scheduled
      ? retryLeaders.length > 0
        ? retry?.rotationNextOffset ?? config.roundRobinOffset
        : (rotationStart + selectedLeaders.length) % Math.max(1, rotationPool.length)
      : null;
    const startedAt = new Date();
    if (shouldSkip(startedAt)) return null;
    if (scheduled) lastScheduleAttemptAt = startedAt.getTime();
    // Group the actual attempt (not its preparation) under one Beijing day and keep the original
    // publication range accessible when a retry starts on a later day.
    const today = publicationDate(startedAt);
    const elapsedDays = retry && retryLeaders.length > 0
      ? Math.max(0, (Date.parse(today) - Date.parse(publicationDate(retry.startedAt))) / 86_400_000) : 0;
    const lookbackDays = Math.min(MAX_LOOKBACK_DAYS, Math.max(
      1, coverage?.lookbackDays ?? options.lookbackDays ?? config.lookbackDays,
      retryLeaders.length ? (retry?.lookbackDays ?? 1) + elapsedDays : 1,
    ));
    const [run] = await database.insert(autoCrawlRuns).values({
      trigger: options.trigger, mode, status: 'running', startedAt, lookbackDays,
      targets: selectedLeaders.map<AutoCrawlTarget>(leader => ({
        leaderId: leader.id, leaderName: leader.name, leaderNameCn: leader.nameCn,
      })),
      retryOfRunId: retry?.id ?? null, rotationNextOffset,
    }).returning({ id: autoCrawlRuns.id });

    handedOff = true;
    activeRunId = run.id;
    invalidatePublicReadCache();
    if (scheduled) console.log(`[AutoCrawl] Started daily crawl for ${today} (${mode}).`);
    void executeAutoCrawlRun({
      database, runId: run.id, startedAt, mode, lookbackDays, selectedLeaders,
      rotationNextOffset, adminUid: options.adminUid,
    }).finally(async () => {
      try { await worker.release(); }
      finally { activeRunId = null; }
    }).catch(() => console.error('[AutoCrawl] Could not write a run checkpoint; the scheduler will recover it.'));
    return { runId: run.id, mode, targetLeaderCount: selectedLeaders.length };
  } finally {
    if (!handedOff) await worker.release();
  }
}

function runProgress(details: AutoCrawlLeaderLog[]) {
  return {
    leadersScanned: details.filter(d => d.status === 'completed').length,
    leadersFailed: details.filter(d => d.status === 'failed').length,
    itemsDiscovered: details.reduce((n, d) => n + d.discovered, 0),
    itemsPublished: details.reduce((n, d) => n + d.published, 0),
    itemsQueued: details.reduce((n, d) => n + d.queued, 0),
    itemsDeduplicated: details.reduce((n, d) => n + d.deduplicated, 0),
    itemsRejected: details.reduce((n, d) => n + d.rejected, 0),
    details,
  };
}

const CRAWL_AI_ERRORS: Record<AiServiceError['code'], string> = {
  NO_API_KEY: '联网采集服务暂不可用，请检查 AI 设置。',
  AUTH_ERROR: '检索服务授权失败，请检查 AI 设置。',
  RATE_LIMIT: '检索服务限流或达到配额。',
  OVERLOADED: '检索服务繁忙。',
  TIMEOUT: '人物检索超时。',
  NETWORK_ERROR: '无法连接检索服务。',
  MODEL_ERROR: '检索服务返回异常。',
  EMPTY_RESPONSE: '检索服务未返回有效结果。',
};

function feedScanEnabled(): boolean {
  try { return globalThis.process?.env?.AUTO_CRAWL_FEEDS !== '0'; }
  catch { return true; }
}

async function executeAutoCrawlRun(params: {
  database: CrawlWorkerDatabase;
  runId: string;
  startedAt: Date;
  mode: AutoCrawlPublishMode;
  lookbackDays: number;
  selectedLeaders: Array<{
    id: string;
    name: string;
    nameCn: string | null;
    company: string;
    title: string;
    xHandle: string | null;
  }>;
  rotationNextOffset: number | null;
  adminUid?: string;
}): Promise<void> {
  const { database } = params;
  const run = { id: params.runId, startedAt: params.startedAt, rotationNextOffset: params.rotationNextOffset };
  const today = publicationDate(params.startedAt);
  const minAllowedPublishedAt = shiftDateDays(today, -params.lookbackDays);
  const window = { from: minAllowedPublishedAt, to: today };
  const details: AutoCrawlLeaderLog[] = [];

  const persistProgress = async (query: CrawlDatabase = database, override?: AutoCrawlLeaderLog) => {
    const snapshot = override ? details.map(log => log.leaderId === override.leaderId ? override : log) : details;
    await query.update(autoCrawlRuns).set(runProgress(snapshot)).where(eq(autoCrawlRuns.id, run.id));
  };

  try {
    for (const leader of params.selectedLeaders) {
      const log: AutoCrawlLeaderLog = {
        leaderId: leader.id,
        leaderName: leader.name,
        leaderNameCn: leader.nameCn,
        status: 'running',
        sourceChecks: [],
        discovered: 0,
        published: 0,
        queued: 0,
        deduplicated: 0,
        rejected: 0,
      };
      details.push(log);
      await persistProgress();
      let searched = false;
      let searchFailure: unknown = null;
      let result: Awaited<ReturnType<typeof discoverLeaderPublicVoicesWithSearch>> = { items: [], groundingSources: [] };

      try {
        result = await discoverLeaderPublicVoicesWithSearch({
          leaderName: leader.name,
          leaderNameCn: leader.nameCn,
          company: leader.company,
          title: leader.title,
          xHandle: leader.xHandle,
          today,
          lookbackDays: params.lookbackDays,
          domainTags: DOMAIN_TAGS,
        });
        searched = true;
      } catch (error) {
        // A model outage must not cancel the deterministic publisher path below.
        searchFailure = error;
      }

      // Publisher feeds are scanned independently of the model. Each hit is
      // re-read and verified against the article itself before it can be used,
      // so a feed merely locates an item and never supplies evidence.
      const pendingVoices: Array<{ item: DiscoveredPublicVoice; preverified?: VerifiedSource }> = result.items.map(item => ({ item }));
      if (feedScanEnabled()) {
        try {
          const feedHits = await discoverLeaderFeedCandidates({
            leaderName: leader.name, leaderNameCn: leader.nameCn,
            from: shiftDateDays(today, -Math.max(1, params.lookbackDays)), to: today,
          });
          if (feedHits.searched) searched = true;
          const seen = new Set(pendingVoices.map(entry => entry.item.sourceUrl).filter(Boolean).map(url => sourceKey(url!)));
          for (const hit of feedHits.candidates.slice(0, 6)) {
            const hitKey = sourceKey(hit.url);
            if (seen.has(hitKey)) continue;
            // The feed hit carries the publisher's own speaker label ("Vitalik" for
            // "Vitalik Buterin"); it was matched against the tracked name before
            // arriving here, so it is a valid attribution form for this person.
            const check = await verifyCandidateSource({ url: hit.url, evidenceQuote: hit.quote,
              speakerNames: [leader.name, leader.nameCn, hit.speaker], xHandle: leader.xHandle, claimedDate: hit.dateHint ?? '', window });
            log.sourceChecks!.push({ host: new URL(check.url).hostname, outcome: check.holdReason ?? 'verified',
              checkedAt: new Date().toISOString(), xPost: isXPostUrl(check.url) });
            if (!check.quoteVerified || !check.publishedAt) { log.rejected += 1; continue; }
            const voice = await structureVerifiedPublicVoice({
              leaderName: leader.name, leaderNameCn: leader.nameCn, quote: hit.quote,
              sourceTitle: `${new URL(check.url).hostname} · ${leader.name}`, sourceUrl: check.url,
              publishedAt: check.publishedAt, domainTags: DOMAIN_TAGS,
            }).catch(() => null);
            if (!voice) continue;
            seen.add(hitKey);
            pendingVoices.push({ item: voice, preverified: check });
          }
        } catch {
          // Feed transport problems are isolated from the model's results.
        }
      }

      try {
        if (!searched) throw searchFailure ?? new Error('discovery unavailable');
        log.discovered = pendingVoices.length;
        await persistProgress();

        // Grounding links can locate the same publisher's original, but do not supply evidence.
        const resolvedChunks: Array<{ title: string; url: string }> = [];
        for (const chunk of result.groundingSources.slice(0, 6)) {
          const url = await resolveGroundingRedirect(chunk.uri);
          if (url && !isSearchOrMarketPage(new URL(url)) && !resolvedChunks.some(c => sameSource(c.url, url))) {
            resolvedChunks.push({ title: chunk.title, url });
          }
        }

        for (const { item, preverified } of pendingVoices) {
          // The model's date is a hint. Only the source date can rule a linked item out of the window.
          const claimedUrl = preverified ? preverified.url : item.sourceUrl ? await resolveGroundingRedirect(item.sourceUrl) : null;
          const claimed = claimedUrl ? new URL(claimedUrl) : null;
          const hasDirectLink = claimed !== null && !isSearchOrMarketPage(claimed);
          const selectedUrl = hasDirectLink ? claimed.href : matchGroundingChunk({ sourceTitle: item.sourceTitle, sourceUrl: null }, resolvedChunks)?.url;
          if (!selectedUrl) {
            log.rejected += 1;
            continue;
          }

          const check = async (url: string) => {
            const result = await verifyCandidateSource({ url, evidenceQuote: item.evidenceQuote,
              speakerNames: [leader.name, leader.nameCn], xHandle: leader.xHandle, claimedDate: item.publishedAt, window });
            log.sourceChecks!.push({ host: new URL(result.url).hostname, outcome: result.holdReason ?? 'verified',
              checkedAt: new Date().toISOString(), xPost: isXPostUrl(result.url) });
            return result;
          };
          let verified = preverified ?? await check(selectedUrl);
          if (!verified.readable && hasDirectLink && !isXSiteUrl(claimed.href)) {
            const samePublisher = resolvedChunks.filter(chunk => !sameSource(chunk.url, claimed.href) &&
              crawlPublisherKey(new URL(chunk.url)) === crawlPublisherKey(claimed));
            const alternate = matchGroundingChunk({ sourceTitle: item.sourceTitle, sourceUrl: null }, samePublisher);
            if (alternate) {
              const fallback = await check(alternate.url);
              if (fallback.quoteVerified && crawlPublisherKey(new URL(fallback.url)) === crawlPublisherKey(claimed)) verified = fallback;
            }
          }
          const candidateUrl = verified.url;
          const publishedAt = verified.publishedAt ?? '';
          const horizon = publishedAt
            ? normalizeHorizonAndYear(item.timeHorizon ?? 'none', item.targetYear, new Date(`${publishedAt}T00:00:00Z`))
            : { timeHorizon: item.timeHorizon ?? 'none', targetYear: item.targetYear ?? null };
          const inferredPlatform = inferPlatformFromUrl(candidateUrl, item.platform);
          const canPublish = params.mode === 'auto_publish' && verified.quoteVerified;
          if (!canPublish && await isDuplicateHeldStatement(database, leader.id, { ...item, sourceUrl: candidateUrl, publishedAt })) {
            log.deduplicated += 1;
            continue;
          }

          const shared = {
            runId: params.runId,
            leaderId: leader.id,
            platform: inferredPlatform,
            sourceTitle: item.sourceTitle,
            sourceUrl: candidateUrl,
            urlVerified: verified.readable,
            contentVerified: verified.quoteVerified,
            sourceDateVerified: publishedAt !== '',
            publishedAt,
            summary: item.summary,
            evidenceQuote: item.evidenceQuote,
            evidenceTranslation: item.evidenceTranslation,
            domainTag: item.domainTag,
            ...horizon,
            viewpointType: item.viewpointType,
            reasoningPremise: item.reasoningPremise,
          };

          if (!canPublish) {
            await database.transaction(async tx => {
              await tx.insert(autoCrawlCandidates).values({ ...shared, status: 'pending', holdReason: verified.holdReason });
              await persistProgress(tx, { ...log, queued: log.queued + 1 });
            });
            log.queued += 1;
            continue;
          }

          const pubRes = await persistViewpointFromCandidate({
            leaderId: leader.id,
            platform: inferredPlatform,
            sourceTitle: item.sourceTitle,
            sourceUrl: candidateUrl,
            publishedAt,
            summary: item.summary,
            evidenceQuote: item.evidenceQuote,
            evidenceTranslation: item.evidenceTranslation,
            domainTag: item.domainTag,
            viewpointType: item.viewpointType,
            ...horizon,
            reasoningPremise: item.reasoningPremise,
            createdByUid: params.adminUid ?? 'system_auto_crawler',
          }, database, async (tx, publication) => {
            const resolvedByUid = params.adminUid ?? 'system_auto_crawler';
            if (publication.status === 'published') {
              await tx.insert(autoCrawlCandidates).values({
                ...shared,
                status: 'auto_published',
                holdReason: null,
                publishedViewpointId: publication.viewpointId,
                reviewedByUid: resolvedByUid,
                reviewedAt: new Date(),
              });
            }
            await closeMatchingPendingCandidates(tx, shared, publication.viewpointId, resolvedByUid);
            await persistProgress(tx, publication.status === 'published'
              ? { ...log, published: log.published + 1 }
              : { ...log, deduplicated: log.deduplicated + 1 });
          });

          if (pubRes.status === 'duplicate') log.deduplicated += 1;
          else log.published += 1;
        }
        log.status = 'completed';
      } catch (error) {
        log.status = 'failed';
        log.error = error instanceof AiServiceError ? CRAWL_AI_ERRORS[error.code]
          : searched ? '原文处理或入库失败。' : '检索请求失败。';
      }
      log.finishedAt = new Date().toISOString();

      await persistProgress();
    }
  } catch {
    await finishCrawl(database, run, {
      ...runProgress(details), status: 'failed', errorMessage: '任务未能继续，请检查采集服务及数据库状态。',
    });
    return;
  }

  const progress = runProgress(details);
  const outcome = summarizeRunOutcome({
    targeted: params.selectedLeaders.length, scanned: progress.leadersScanned, failed: progress.leadersFailed,
    saved: progress.itemsPublished + progress.itemsQueued,
  });
  // If this transaction fails, keep the "running" checkpoint. The next worker can finalize it
  // without redoing completed people, or retry only the unfinished ones.
  await finishCrawl(database, run, { ...progress, ...outcome });

  if (progress.itemsPublished > 0) {
      void (async () => {
        try {
          if (!(await hasTextAi())) return;
          const [{ buildDailyBriefing, saveDailyBriefingSnapshot }, { generateDailyBriefingSummary }] =
            await Promise.all([import('../db/repository.ts'), import('./gemini.ts')]);
          const briefing = await buildDailyBriefing({});
          const summary = await generateDailyBriefingSummary({
            date: briefing.date,
            scopeSummary: briefing.scopeSummary,
            highlights: briefing.recentHighlights.slice(0, 12).map((v) => ({
              leaderName: v.leader.nameCn || v.leader.name,
              company: v.leader.company,
              domainTag: v.domainTag,
              summary: v.summary,
              publishedAt: v.publishedAt,
            })),
            upcomingDeadlines: briefing.forecastCalendar.upcoming30d.slice(0, 6).map((item) => ({
              leaderName: item.viewpoint.leader.nameCn || item.viewpoint.leader.name,
              domainTag: item.viewpoint.domainTag,
              targetLabel: `${item.targetLabel} (D-${item.daysRemaining})`,
              summary: item.viewpoint.summary,
            })),
            conflicts: briefing.conflictRadar.slice(0, 3).map((c) => ({
              domainTag: c.domainTag,
              leaderA: c.leaderA.leader.nameCn || c.leaderA.leader.name,
              summaryA: c.leaderA.summary,
              leaderB: c.leaderB.leader.nameCn || c.leaderB.leader.name,
              summaryB: c.leaderB.summary,
            })),
            heatingDomains: briefing.domainHeat
              .filter((d) => d.mentions7d > 0)
              .slice(0, 4)
              .map((d) => ({
                domainTag: d.domainTag,
                mentions7d: d.mentions7d,
                uniqueLeaders7d: d.uniqueLeaders7d,
              })),
          });
          await saveDailyBriefingSnapshot({
            date: briefing.date,
            headline: summary.headline,
            bullets: summary.bullets,
            watchItem: summary.watchItem,
            generatedAt: new Date().toISOString(),
            sourceCount: briefing.recentHighlights.length,
          });
          console.log(`[AutoCrawl] Auto-refreshed daily AI briefing snapshot for ${briefing.date}.`);
        } catch {
          console.warn('[AutoCrawl] Auto daily briefing refresh skipped.');
        }
      })();
  }
}

function dateForManualApproval(
  candidate: Pick<typeof autoCrawlCandidates.$inferSelect, 'publishedAt' | 'sourceDateVerified'>,
  confirmedSourceDate?: string,
): string {
  const date = candidate.sourceDateVerified ? candidate.publishedAt : confirmedSourceDate;
  if (!date || !validPublicationDay(date) || date > publicationDate(new Date()) ||
      (candidate.sourceDateVerified && confirmedSourceDate !== undefined && confirmedSourceDate !== date)) {
    throw new AutoCrawlActionError('invalid_date');
  }
  return date;
}

export async function approveAutoCrawlCandidate(
  candidateId: string, adminUid: string, confirmedSourceDate?: string,
): Promise<CandidatePublication> {
  await ensureDatabaseSeeded();
  return publishPendingCandidate(candidateId, adminUid, confirmedSourceDate);
}

async function publishPendingCandidate(
  candidateId: string, adminUid: string, confirmedSourceDate?: string,
): Promise<CandidatePublication> {
  const [snapshot] = await db.select().from(autoCrawlCandidates).where(eq(autoCrawlCandidates.id, candidateId)).limit(1);
  if (!snapshot) throw new AutoCrawlActionError('candidate_missing');
  if (snapshot.status !== 'pending') throw new AutoCrawlActionError('already_reviewed');
  dateForManualApproval(snapshot, confirmedSourceDate);
  if (!publicCrawlCitationUrl(snapshot.sourceUrl)) throw new AutoCrawlActionError('invalid_source');
  const embedding = await embedCandidate(snapshot); // No upstream call while a row is locked.

  const publication = await db.transaction(async tx => {
    // Both auto-publication and manual approval lock the source before any queue rows.
    await tx.execute(sourceIngestionLock);
    const [candidate] = await tx.select().from(autoCrawlCandidates)
      .where(eq(autoCrawlCandidates.id, candidateId)).limit(1).for('update');
    if (!candidate) throw new AutoCrawlActionError('candidate_missing');
    if (candidate.status !== 'pending') throw new AutoCrawlActionError('already_reviewed');
    const sourceUrl = publicCrawlCitationUrl(candidate.sourceUrl)?.href;
    if (!sourceUrl) throw new AutoCrawlActionError('invalid_source');
    const publishedAt = dateForManualApproval(candidate, confirmedSourceDate);
    const timeHorizon = TIME_HORIZONS.find(horizon => horizon === candidate.timeHorizon) ?? 'none';
    const horizon = normalizeHorizonAndYear(timeHorizon, candidate.targetYear, new Date(`${publishedAt}T00:00:00Z`));
    const platform = inferPlatformFromUrl(sourceUrl, candidate.platform);
    const result = await publishCandidateViewpoint(tx, {
      ...candidate, ...horizon, sourceUrl, platform, publishedAt, createdByUid: adminUid,
    }, embedding);
    await tx.update(autoCrawlCandidates).set({
      status: 'approved',
      holdReason: null,
      sourceUrl,
      platform,
      publishedAt,
      sourceDateVerified: true,
      ...horizon,
      publishedViewpointId: result.viewpointId,
      reviewedByUid: adminUid,
      reviewedAt: new Date(),
    }).where(eq(autoCrawlCandidates.id, candidateId));
    return result;
  });
  if (publication.status === 'published') invalidatePublicReadCache();
  return publication;
}

export async function rejectAutoCrawlCandidate(candidateId: string, adminUid: string): Promise<void> {
  const [updated] = await db.update(autoCrawlCandidates).set({
    status: 'rejected',
    reviewedByUid: adminUid,
    reviewedAt: new Date(),
  }).where(and(eq(autoCrawlCandidates.id, candidateId), eq(autoCrawlCandidates.status, 'pending')))
    .returning({ id: autoCrawlCandidates.id });
  if (!updated) throw new AutoCrawlActionError('already_reviewed');
}

export async function approveAllPendingAutoCrawlCandidates(adminUid: string, ids: string[]): Promise<AutoCrawlBatchApprovalResult> {
  const result: AutoCrawlBatchApprovalResult = { approved: 0, duplicates: 0, skipped: 0, failed: 0, items: [] };
  if (!ids.length) return result;
  await ensureDatabaseSeeded();
  for (const id of new Set(ids)) {
    try {
      // Bulk approval never supplies an unverified original date on the administrator's behalf.
      const publication = await publishPendingCandidate(id, adminUid);
      result.items.push({ id, ...publication });
      if (publication.status === 'published') result.approved += 1;
      else result.duplicates += 1;
    } catch (error) {
      if (error instanceof AutoCrawlActionError && (
        error.code === 'candidate_missing' || error.code === 'already_reviewed' ||
        error.code === 'invalid_source' || error.code === 'invalid_date'
      )) {
        result.items.push({ id, status: 'skipped', reason: error.code, message: error.message });
        result.skipped += 1;
      } else {
        result.items.push({ id, status: 'failed', reason: 'write_failed', message: '处理失败，请刷新队列后重试这一条。' });
        result.failed += 1;
      }
    }
  }
  if (result.failed) console.error(`[AutoCrawl] ${result.failed} batch approval item(s) failed.`);
  return result;
}

function visibleCrawlRun(row: CrawlRun) {
  const { rotationNextOffset: _offset, ...run } = row;
  if (run.targets) return run;
  // Older records may contain raw provider errors or SQL from before safe error categories.
  return {
    ...run,
    errorMessage: run.errorMessage ? '历史任务有异常，未保留可展示的错误分类。' : null,
    details: run.details.map(detail => ({ ...detail, error: detail.error ? '历史任务采集失败，原因未知。' : undefined })),
  };
}

async function crawlPublicationAudit(runs: readonly CrawlRun[]) {
  const ids = runs.filter(run => run.itemsPublished > 0).map(run => run.id);
  const audit = new Map<string, { total: number; x: number }>();
  if (!ids.length) return audit;
  const rows = await db.select({ runId: autoCrawlCandidates.runId, sourceUrl: autoCrawlCandidates.sourceUrl })
    .from(autoCrawlCandidates).where(and(
      inArray(autoCrawlCandidates.runId, ids), eq(autoCrawlCandidates.status, 'auto_published'),
    ));
  for (const candidate of rows) {
    if (!candidate.runId) continue;
    const entry = audit.get(candidate.runId) ?? { total: 0, x: 0 };
    entry.total++;
    if (isXPostUrl(candidate.sourceUrl)) entry.x++;
    audit.set(candidate.runId, entry);
  }
  return audit;
}

export async function getAutoCrawlRunLogs(date = publicationDate(new Date()), page = 1) {
  await ensureDatabaseSeeded();
  const { start, end } = beijingDayBounds(date);
  const pageSize = 15;
  const rows = await db.select().from(autoCrawlRuns).where(and(
    gte(autoCrawlRuns.startedAt, start), lt(autoCrawlRuns.startedAt, end),
  )).orderBy(desc(autoCrawlRuns.startedAt), desc(autoCrawlRuns.id))
    .limit(pageSize + 1).offset((page - 1) * pageSize);
  const displayed = rows.slice(0, pageSize);
  const previousIds = [...new Set(displayed.flatMap(run => run.retryOfRunId ? [run.retryOfRunId] : []))];
  const [previousRuns, publicationAudit] = await Promise.all([
    previousIds.length ? db.select({ id: autoCrawlRuns.id, startedAt: autoCrawlRuns.startedAt })
      .from(autoCrawlRuns).where(inArray(autoCrawlRuns.id, previousIds)) : [],
    crawlPublicationAudit(displayed),
  ]);
  const previousDates = new Map(previousRuns.map(run => [run.id, publicationDate(run.startedAt)]));
  return {
    date, page, hasNext: rows.length > pageSize,
    runs: displayed.map(row => {
      const audit = publicationAudit.get(row.id);
      return {
        ...visibleCrawlRun(row), retryOfDate: previousDates.get(row.retryOfRunId ?? '') ?? null,
        itemsPublishedOnX: (audit?.total ?? 0) === row.itemsPublished ? audit?.x ?? 0 : null,
      };
    }),
  };
}

export async function getAutoCrawlDashboardState() {
  await ensureDatabaseSeeded();
  const [storedConfig, scheduledRun, runs, candidates, hasApiKey] = await Promise.all([
    readAutoCrawlConfig(db),
    latestScheduledRun(db),
    db.select().from(autoCrawlRuns).orderBy(desc(autoCrawlRuns.startedAt), desc(autoCrawlRuns.id)).limit(1),
    db
      .select({
        id: autoCrawlCandidates.id,
        runId: autoCrawlCandidates.runId,
        leaderId: autoCrawlCandidates.leaderId,
        leaderName: leaders.name,
        leaderNameCn: leaders.nameCn,
        leaderCompany: leaders.company,
        leaderAvatarUrl: leaders.avatarUrl,
        leaderAvatarInitials: leaders.avatarInitials,
        leaderAvatarTone: leaders.avatarTone,
        status: autoCrawlCandidates.status,
        platform: autoCrawlCandidates.platform,
        sourceTitle: autoCrawlCandidates.sourceTitle,
        sourceUrl: autoCrawlCandidates.sourceUrl,
        urlVerified: autoCrawlCandidates.urlVerified,
        contentVerified: autoCrawlCandidates.contentVerified,
        holdReason: autoCrawlCandidates.holdReason,
        sourceDateVerified: autoCrawlCandidates.sourceDateVerified,
        publishedAt: autoCrawlCandidates.publishedAt,
        summary: autoCrawlCandidates.summary,
        evidenceQuote: autoCrawlCandidates.evidenceQuote,
        evidenceTranslation: autoCrawlCandidates.evidenceTranslation,
        domainTag: autoCrawlCandidates.domainTag,
        viewpointType: autoCrawlCandidates.viewpointType,
        timeHorizon: autoCrawlCandidates.timeHorizon,
        targetYear: autoCrawlCandidates.targetYear,
        reasoningPremise: autoCrawlCandidates.reasoningPremise,
        publishedViewpointId: autoCrawlCandidates.publishedViewpointId,
        createdAt: autoCrawlCandidates.createdAt,
      })
      .from(autoCrawlCandidates)
      .innerJoin(leaders, eq(autoCrawlCandidates.leaderId, leaders.id))
      .where(eq(autoCrawlCandidates.status, 'pending'))
      .orderBy(desc(autoCrawlCandidates.createdAt), desc(autoCrawlCandidates.id))
      .limit(101),
    hasTextAi(),
  ]);
  const config = { ...storedConfig, lastScheduledDate: completedScheduleDate(scheduledRun) };
  const currentRunId = runs[0]?.status === 'running' ? runs[0].id : null;
  const now = new Date();
  const today = publicationDate(now);
  const { start } = beijingDayBounds(today);
  const [earlierStart] = scheduledRun && publicationDate(scheduledRun.startedAt) === today
    ? await db.select({ startedAt: autoCrawlRuns.startedAt }).from(autoCrawlRuns).where(and(
      eq(autoCrawlRuns.trigger, 'scheduled'), gte(autoCrawlRuns.startedAt, start), lt(autoCrawlRuns.startedAt, scheduledRun.startedAt),
    )).orderBy(asc(autoCrawlRuns.startedAt)).limit(1) : [];
  const scheduleToday = describeScheduleToday({
    now, enabled: config.enabled, scheduleHourUtc8: config.scheduleHourUtc8, hasApiKey,
    anotherRunActive: currentRunId !== null,
    latestScheduled: scheduledRun, firstStartedAt: earlierStart?.startedAt ?? null,
  });

  return {
    config,
    scheduleToday,
    isRunning: currentRunId !== null,
    activeRunId: currentRunId,
    hasApiKey,
    nextScheduledRunLabel: config.enabled && !hasApiKey ? '联网采集服务暂不可用' : computeNextScheduledRunLabel({
      ...config,
      lastScheduledDate: retryExhausted(scheduledRun) && scheduledRun
        ? publicationDate(scheduledRun.startedAt) : config.lastScheduledDate,
    }, now),
    runs: runs.map(visibleCrawlRun),
    hasMorePending: candidates.length > 100,
    pendingCandidates: candidates.slice(0, 100).map(candidate => {
      const sourceUrl = publicCrawlCitationUrl(candidate.sourceUrl)?.href ?? '';
      return { ...candidate, sourceUrl, platform: inferPlatformFromUrl(sourceUrl, candidate.platform) };
    }),
  };
}

/**
 * Starts the daily auto-crawl background scheduler inside the Express server.
 * Checks once every minute whether the configured Beijing Time daily hour has arrived.
 */
export function startAutoCrawlScheduler(): void {
  if (schedulerTimer) return;

  const checkSchedule = async () => {
    if (scheduleCheckInFlight) return;
    scheduleCheckInFlight = true;
    try {
      await launchAutoCrawl({ trigger: 'scheduled' });
    } catch {
      console.error('[AutoCrawl] Scheduled check failed; will retry.');
    } finally {
      scheduleCheckInFlight = false;
    }
  };

  void checkSchedule();
  schedulerTimer = setInterval(() => {
    void checkSchedule();
  }, 60_000);
  if (typeof schedulerTimer.unref === 'function') {
    schedulerTimer.unref();
  }
}

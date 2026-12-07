import { and, asc, desc, eq, inArray, lt } from 'drizzle-orm';
import { db, sourceIngestionLock } from '../db/index.ts';
import {
  atomicViewpoints,
  autoCrawlCandidates,
  autoCrawlRuns,
  leaders,
  rawContents,
  systemSettings,
  type AutoCrawlLeaderLog,
} from '../db/schema.ts';
import { ensureDatabaseSeeded } from '../db/seed.ts';
import { DOMAIN_TAGS, type PlatformType } from './constants.ts';
import {
  discoverLeaderPublicVoicesWithSearch,
  generateEmbedding,
  hasTextAi,
  type DiscoveredPublicVoice,
} from './gemini.ts';
import { AiServiceError } from './aiServiceError.ts';
import { manualPublicSourceUrl, sourceKey } from './sourceEvidence.ts';
import { readPublicSource } from './readPublicSource.ts';
import {
  AUTO_CRAWL_DEFAULTS_VERSION,
  MAX_LOOKBACK_DAYS,
  decideScheduledRun,
  planRotationCoverage,
  resolveStoredPublishMode,
  staleRunCutoff,
  summarizeRunOutcome,
} from './autoCrawlPolicy.ts';
import {
  matchGroundingChunk,
  normalizeForMatch,
  quoteFoundInSource,
  resolvePublishedDate,
  sameSource,
  textSimilarity,
} from './autoCrawlVerify.ts';
import { invalidatePublicReadCache } from './serverCache.ts';

export const AUTO_CRAWL_CONFIG_KEY = 'auto_crawl_config';

export type AutoCrawlPublishMode = 'auto_publish' | 'review_queue';

/** Why a discovered statement was kept out of the public library. */
export type AutoCrawlHoldReason = 'source_unreadable' | 'quote_not_found' | 'date_mismatch';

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

function nowUtc8Parts(now = new Date()): { date: string; hour: number; minute: number } {
  const utc8 = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return {
    date: utc8.toISOString().slice(0, 10),
    hour: utc8.getUTCHours(),
    minute: utc8.getUTCMinutes(),
  };
}

function shiftDateDays(isoDate: string, deltaDays: number): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function normalizeText(value: string): string {
  return normalizeForMatch(value);
}

function jaccardSimilarity(a: string, b: string): number {
  return textSimilarity(a, b);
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
async function resolveGroundingRedirect(candidateUrl: string): Promise<string | null> {
  const initialParsed = isSafePublicHttpUrl(candidateUrl.trim());
  if (!initialParsed) return null;

  const isGroundingRedirect =
    initialParsed.hostname === 'vertexaisearch.cloud.google.com' &&
    initialParsed.pathname.includes('grounding-api-redirect');
  if (!isGroundingRedirect) return initialParsed.toString();

  const requestHeaders = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
  };

  let currentUrl = initialParsed.toString();
  const MAX_REDIRECT_HOPS = 5;
  for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop++) {
    const hopParsed = isSafePublicHttpUrl(currentUrl);
    if (!hopParsed) return null;
    try {
      const res = await fetch(hopParsed.toString(), {
        method: 'HEAD',
        redirect: 'manual',
        headers: requestHeaders,
        signal: AbortSignal.timeout(6000),
      });
      res.body?.cancel().catch(() => {});
      if (res.status < 300 || res.status >= 400) break;
      const location = res.headers.get('location');
      if (!location) break;
      const safeNext = isSafePublicHttpUrl(new URL(location, hopParsed).toString());
      if (!safeNext) return null;
      currentUrl = safeNext.toString();
    } catch {
      return null;
    }
  }

  const finalUrl = isSafePublicHttpUrl(currentUrl);
  if (!finalUrl || finalUrl.hostname === 'vertexaisearch.cloud.google.com') return null;
  return finalUrl.toString();
}

interface VerifiedSource {
  url: string;
  /** The publisher page could be read. */
  readable: boolean;
  /** The quoted words were found on that page. */
  quoteVerified: boolean;
  publishedAt: string | null;
  holdReason: AutoCrawlHoldReason | null;
}

/**
 * Reads the candidate's own source and checks that it really carries the quote within the window.
 * A missing or unreadable link never borrows an unrelated search result.
 */
async function verifyCandidateSource(params: {
  url: string;
  evidenceQuote: string;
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
  if (!parsed) return base;

  let page: Awaited<ReturnType<typeof readPublicSource>>;
  try {
    page = await readPublicSource(parsed);
  } catch {
    return base;
  }

  const date = resolvePublishedDate(params.claimedDate, page.publishedAt, params.window);
  if (!date.date) {
    return { ...base, readable: true, holdReason: 'date_mismatch' };
  }
  if (!quoteFoundInSource(params.evidenceQuote, page.rawText)) {
    return { ...base, readable: true, publishedAt: date.date, holdReason: 'quote_not_found' };
  }
  return { url: params.url, readable: true, quoteVerified: true, publishedAt: date.date, holdReason: null };
}

function inferPlatformFromUrl(url: string, fallback: PlatformType): PlatformType {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes('x.com') || host.includes('twitter.com')) return 'x';
    if (
      host.includes('weibo.com') ||
      host.includes('truthsocial.com') ||
      host.includes('threads.net') ||
      host.includes('substack.com') ||
      host.includes('linkedin.com') ||
      host.startsWith('blog.') ||
      host.startsWith('blogs.')
    ) {
      return 'social';
    }
    if (host.includes('arxiv.org') || host.includes('nature.com') || host.includes('science.org')) {
      return 'paper';
    }
    if (host.includes('youtube.com') || host.includes('youtu.be')) return 'youtube';
  } catch {
    // ignore
  }
  return fallback;
}

export async function getAutoCrawlConfig(): Promise<AutoCrawlConfig> {
  await ensureDatabaseSeeded();
  const rows = await db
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
  const current = await getAutoCrawlConfig();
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
  await db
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

export function isAutoCrawlRunning(): boolean {
  return activeRunId !== null;
}

export function computeNextScheduledRunLabel(config: AutoCrawlConfig): string {
  if (!config.enabled) return '已暂停定时采集';
  const { date, hour } = nowUtc8Parts();
  const hh = String(config.scheduleHourUtc8).padStart(2, '0');
  if (config.lastScheduledDate === date) {
    const tomorrow = new Date(Date.now() + 8 * 60 * 60 * 1000 + 24 * 60 * 60 * 1000);
    return `明日 ${tomorrow.toISOString().slice(0, 10)} ${hh}:00 (北京时间)`;
  }
  if (hour >= config.scheduleHourUtc8) {
    return `今日 ${date} ${hh}:00 (北京时间) · 尚未成功，稍后自动重试`;
  }
  return `今日 ${date} ${hh}:00 (北京时间)`;
}

/**
 * Publishes an auto-crawl candidate into raw_contents + atomic_viewpoints inside an advisory-locked
 * transaction with full duplicate protection.
 */
async function persistViewpointFromCandidate(params: {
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
}): Promise<{ status: 'published' | 'duplicate'; viewpointId: string | null }> {
  const embedding = await generateEmbedding(
    `${params.summary}\n${params.evidenceQuote}\n${params.reasoningPremise ?? ''}`
  ).catch(() => null);

  return db.transaction(async (tx) => {
    await tx.execute(sourceIngestionLock);

    const canonicalKey = sourceKey(params.sourceUrl);
    const quoteNorm = normalizeText(params.evidenceQuote);

    // Check existing viewpoints for this leader to prevent duplicates
    const existingVps = await tx
      .select({
        id: atomicViewpoints.id,
        summary: atomicViewpoints.summary,
        quote: atomicViewpoints.evidenceQuote,
        rawUrl: rawContents.sourceUrl,
      })
      .from(atomicViewpoints)
      .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(eq(atomicViewpoints.leaderId, params.leaderId));

    for (const existing of existingVps) {
      if (normalizeText(existing.quote) === quoteNorm) {
        return { status: 'duplicate', viewpointId: existing.id };
      }
      if (existing.rawUrl && sourceKey(existing.rawUrl) === canonicalKey) {
        if (jaccardSimilarity(existing.summary, params.summary) >= 0.45) {
          return { status: 'duplicate', viewpointId: existing.id };
        }
      }
      if (jaccardSimilarity(existing.summary, params.summary) >= 0.72) {
        return { status: 'duplicate', viewpointId: existing.id };
      }
    }

    const pubDate = new Date(`${params.publishedAt}T00:00:00Z`);
    const safePubDate = Number.isNaN(pubDate.getTime()) ? new Date() : pubDate;

    // Upsert raw_content by unique source_url
    let rawId: string;
    const existingRaw = await tx
      .select({ id: rawContents.id, rawText: rawContents.rawText })
      .from(rawContents)
      .where(eq(rawContents.sourceUrl, params.sourceUrl))
      .limit(1);

    if (existingRaw[0]) {
      rawId = existingRaw[0].id;
      if (!existingRaw[0].rawText.includes(params.evidenceQuote)) {
        await tx
          .update(rawContents)
          .set({ rawText: `${existingRaw[0].rawText}\n\n${params.evidenceQuote}` })
          .where(eq(rawContents.id, rawId));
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
          publishedAt: safePubDate,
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
        publishedAt: safePubDate,
      })
      .returning({ id: atomicViewpoints.id });

    invalidatePublicReadCache();
    return { status: 'published', viewpointId: insertedVp.id };
  });
}

async function isDuplicateAgainstExisting(
  leaderId: string,
  canonicalUrl: string,
  item: DiscoveredPublicVoice
): Promise<boolean> {
  const urlKey = sourceKey(canonicalUrl);
  const quoteNorm = normalizeText(item.evidenceQuote);

  const [existingVps, existingCands] = await Promise.all([
    db
      .select({
        summary: atomicViewpoints.summary,
        quote: atomicViewpoints.evidenceQuote,
        rawUrl: rawContents.sourceUrl,
      })
      .from(atomicViewpoints)
      .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(eq(atomicViewpoints.leaderId, leaderId)),
    db
      .select({
        summary: autoCrawlCandidates.summary,
        quote: autoCrawlCandidates.evidenceQuote,
        sourceUrl: autoCrawlCandidates.sourceUrl,
        status: autoCrawlCandidates.status,
      })
      .from(autoCrawlCandidates)
      .where(
        and(
          eq(autoCrawlCandidates.leaderId, leaderId),
          inArray(autoCrawlCandidates.status, ['pending', 'approved', 'auto_published'])
        )
      ),
  ]);

  for (const existing of existingVps) {
    if (normalizeText(existing.quote) === quoteNorm) return true;
    if (existing.rawUrl && sourceKey(existing.rawUrl) === urlKey) {
      if (jaccardSimilarity(existing.summary, item.summary) >= 0.45) return true;
    }
    if (jaccardSimilarity(existing.summary, item.summary) >= 0.72) return true;
  }

  for (const cand of existingCands) {
    if (normalizeText(cand.quote) === quoteNorm) return true;
    if (sourceKey(cand.sourceUrl) === urlKey && jaccardSimilarity(cand.summary, item.summary) >= 0.45) {
      return true;
    }
    if (jaccardSimilarity(cand.summary, item.summary) >= 0.72) return true;
  }

  return false;
}

export interface StartAutoCrawlOptions {
  trigger: 'scheduled' | 'manual';
  mode?: AutoCrawlPublishMode;
  leaderIds?: string[];
  leadersCount?: number;
  lookbackDays?: number;
  adminUid?: string;
}

/**
 * Starts an auto-crawl run in the background (returning the newly created run row immediately)
 * so the Admin UI can poll live progress without HTTP request timeouts.
 */
export async function startAutoCrawlRun(options: StartAutoCrawlOptions): Promise<{
  runId: string;
  mode: AutoCrawlPublishMode;
  targetLeaderCount: number;
}> {
  if (!(await hasTextAi())) {
    throw new AiServiceError('AI 服务尚未配置。请在「AI 设置」中配置 DeepSeek API Key 后重试。', 503, 'NO_API_KEY');
  }
  if (activeRunId) {
    throw new Error('当前已有正在执行的采集任务，请等待本轮完成后再启动。');
  }

  await ensureDatabaseSeeded();
  const config = await getAutoCrawlConfig();
  const mode: AutoCrawlPublishMode = options.mode ?? config.publishMode;

  const allLeaders = await db
    .select({
      id: leaders.id,
      name: leaders.name,
      nameCn: leaders.nameCn,
      company: leaders.company,
      title: leaders.title,
      xHandle: leaders.xHandle,
    })
    .from(leaders)
    .orderBy(asc(leaders.createdAt), asc(leaders.name));

  const explicitSelection = Boolean(options.leaderIds && options.leaderIds.length > 0);
  const focusSet = new Set(config.focusLeaderIds);
  const rotationPool = config.focusLeaderIds.length > 0 ? allLeaders.filter((l) => focusSet.has(l.id)) : allLeaders;

  // A scheduled pass must come back to everybody before their statements leave the lookback window.
  // Manual runs keep exactly what the operator asked for.
  const coverage =
    options.trigger === 'scheduled' && !explicitSelection
      ? planRotationCoverage({
          scopeCount: rotationPool.length,
          configuredBatch: config.leadersPerRun,
          configuredLookback: config.lookbackDays,
        })
      : null;
  const lookbackDays = Math.max(
    1,
    Math.min(MAX_LOOKBACK_DAYS, coverage?.lookbackDays ?? options.lookbackDays ?? config.lookbackDays)
  );
  const batchSize = coverage?.batchSize ?? Math.max(1, Math.min(20, options.leadersCount ?? config.leadersPerRun));

  let selectedLeaders: typeof allLeaders = [];
  let advanceRoundRobin = false;

  if (explicitSelection) {
    const idSet = new Set(options.leaderIds);
    selectedLeaders = allLeaders.filter((l) => idSet.has(l.id)).slice(0, 20);
  } else if (rotationPool.length > 0) {
    const start = config.roundRobinOffset % rotationPool.length;
    for (let i = 0; i < Math.min(batchSize, rotationPool.length); i++) {
      selectedLeaders.push(rotationPool[(start + i) % rotationPool.length]);
    }
    advanceRoundRobin = true;
  }

  const [runRow] = await db
    .insert(autoCrawlRuns)
    .values({
      trigger: options.trigger,
      mode,
      status: 'running',
      leadersScanned: 0,
      leadersFailed: 0,
      lookbackDays,
      itemsDiscovered: 0,
      itemsPublished: 0,
      itemsQueued: 0,
      itemsDeduplicated: 0,
      itemsRejected: 0,
      details: [],
    })
    .returning({ id: autoCrawlRuns.id });

  activeRunId = runRow.id;

  // Launch background execution safely
  void executeAutoCrawlRun({
    runId: runRow.id,
    trigger: options.trigger,
    mode,
    lookbackDays,
    selectedLeaders,
    advanceRoundRobin,
    nextOffset: (config.roundRobinOffset + selectedLeaders.length) % Math.max(1, rotationPool.length),
    adminUid: options.adminUid,
  });

  return {
    runId: runRow.id,
    mode,
    targetLeaderCount: selectedLeaders.length,
  };
}

// A scheduled pass that produced no usable data must not count as "today done". Release the day's
// slot (behind the retry cooldown) so the scheduler can try again later the same Beijing day.
async function releaseScheduledSlotAfterFailure(trigger: 'scheduled' | 'manual'): Promise<void> {
  if (trigger !== 'scheduled') return;
  lastScheduleAttemptAt = Date.now();
  await saveAutoCrawlConfig({ lastScheduledDate: null });
}

async function executeAutoCrawlRun(params: {
  runId: string;
  trigger: 'scheduled' | 'manual';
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
  advanceRoundRobin: boolean;
  nextOffset: number;
  adminUid?: string;
}): Promise<void> {
  const today = nowUtc8Parts().date;
  const minAllowedPublishedAt = shiftDateDays(today, -Math.max(1, Math.min(MAX_LOOKBACK_DAYS, params.lookbackDays)));
  const window = { from: minAllowedPublishedAt, to: today };
  const details: AutoCrawlLeaderLog[] = [];
  let leadersScanned = 0;
  let leadersFailed = 0;
  let itemsDiscovered = 0;
  let itemsPublished = 0;
  let itemsQueued = 0;
  let itemsDeduplicated = 0;
  let itemsRejected = 0;

  const persistProgress = async () => {
    await db
      .update(autoCrawlRuns)
      .set({
        leadersScanned,
        leadersFailed,
        itemsDiscovered,
        itemsPublished,
        itemsQueued,
        itemsDeduplicated,
        itemsRejected,
        details,
      })
      .where(eq(autoCrawlRuns.id, params.runId));
  };

  try {
    for (const leader of params.selectedLeaders) {
      const log: AutoCrawlLeaderLog = {
        leaderId: leader.id,
        leaderName: leader.name,
        leaderNameCn: leader.nameCn,
        discovered: 0,
        published: 0,
        queued: 0,
        deduplicated: 0,
        rejected: 0,
      };

      try {
        const result = await discoverLeaderPublicVoicesWithSearch({
          leaderName: leader.name,
          leaderNameCn: leader.nameCn,
          company: leader.company,
          title: leader.title,
          xHandle: leader.xHandle,
          today,
          lookbackDays: params.lookbackDays,
          domainTags: DOMAIN_TAGS,
        });
        leadersScanned += 1;

        // Grounding links are only used to identify the item's own source, never as a substitute.
        const resolvedChunks: Array<{ title: string; url: string }> = [];
        for (const chunk of result.groundingSources.slice(0, 6)) {
          const url = await resolveGroundingRedirect(chunk.uri);
          if (url && !resolvedChunks.some((c) => c.url === url)) {
            resolvedChunks.push({ title: chunk.title, url });
          }
        }

        log.discovered = result.items.length;
        itemsDiscovered += result.items.length;

        for (const item of result.items) {
          // Hard publication-date freshness gate: never ingest historical dates outside lookback window
          if (
            !/^\d{4}-\d{2}-\d{2}$/.test(item.publishedAt) ||
            item.publishedAt < minAllowedPublishedAt ||
            item.publishedAt > today
          ) {
            log.rejected += 1;
            itemsRejected += 1;
            continue;
          }

          const claimedUrl = item.sourceUrl ? await resolveGroundingRedirect(item.sourceUrl) : null;
          const matched = matchGroundingChunk(
            { sourceTitle: item.sourceTitle, sourceUrl: claimedUrl },
            resolvedChunks
          );
          const candidateUrl = claimedUrl ?? matched?.url ?? null;
          if (!candidateUrl) {
            log.rejected += 1;
            itemsRejected += 1;
            continue;
          }

          if (await isDuplicateAgainstExisting(leader.id, candidateUrl, item)) {
            log.deduplicated += 1;
            itemsDeduplicated += 1;
            continue;
          }

          const verified = await verifyCandidateSource({
            url: candidateUrl,
            evidenceQuote: item.evidenceQuote,
            claimedDate: item.publishedAt,
            window,
          });
          const publishedAt = verified.publishedAt ?? item.publishedAt;
          const inferredPlatform = inferPlatformFromUrl(candidateUrl, item.platform);
          const canPublish = params.mode === 'auto_publish' && verified.quoteVerified;

          const shared = {
            runId: params.runId,
            leaderId: leader.id,
            platform: inferredPlatform,
            sourceTitle: item.sourceTitle,
            sourceUrl: candidateUrl,
            urlVerified: verified.readable,
            contentVerified: verified.quoteVerified,
            publishedAt,
            summary: item.summary,
            evidenceQuote: item.evidenceQuote,
            evidenceTranslation: item.evidenceTranslation,
            domainTag: item.domainTag,
            viewpointType: item.viewpointType,
            timeHorizon: item.timeHorizon,
            targetYear: item.targetYear,
            reasoningPremise: item.reasoningPremise,
          };

          if (!canPublish) {
            await db.insert(autoCrawlCandidates).values({
              ...shared,
              status: 'pending',
              holdReason: verified.holdReason,
            });
            log.queued += 1;
            itemsQueued += 1;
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
            timeHorizon: item.timeHorizon,
            targetYear: item.targetYear,
            reasoningPremise: item.reasoningPremise,
            createdByUid: params.adminUid ?? 'system_auto_crawler',
          });

          if (pubRes.status === 'duplicate') {
            log.deduplicated += 1;
            itemsDeduplicated += 1;
            continue;
          }

          await db.insert(autoCrawlCandidates).values({
            ...shared,
            status: 'auto_published',
            holdReason: null,
            publishedViewpointId: pubRes.viewpointId,
            reviewedByUid: params.adminUid ?? 'system_auto_crawler',
            reviewedAt: new Date(),
          });

          log.published += 1;
          itemsPublished += 1;
        }
      } catch (leaderErr) {
        leadersFailed += 1;
        log.error = leaderErr instanceof Error ? leaderErr.message : '检索失败';
      }

      details.push(log);

      // Persist incremental progress so the Admin UI sees live updates
      await persistProgress();
    }

    if (params.advanceRoundRobin) {
      await saveAutoCrawlConfig({ roundRobinOffset: params.nextOffset });
    }

    const outcome = summarizeRunOutcome({
      targeted: params.selectedLeaders.length,
      scanned: leadersScanned,
      failed: leadersFailed,
    });

    await db
      .update(autoCrawlRuns)
      .set({
        status: outcome.status,
        errorMessage: outcome.errorMessage,
        leadersScanned,
        leadersFailed,
        itemsDiscovered,
        itemsPublished,
        itemsQueued,
        itemsDeduplicated,
        itemsRejected,
        details,
        finishedAt: new Date(),
      })
      .where(eq(autoCrawlRuns.id, params.runId));

    if (outcome.status === 'failed') {
      await releaseScheduledSlotAfterFailure(params.trigger);
    }

    invalidatePublicReadCache();

    // Auto-precipitate today's AI morning briefing snapshot when new voices are published
    if (itemsPublished > 0) {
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
        } catch (briefErr) {
          console.warn('[AutoCrawl] Auto daily briefing refresh skipped:', briefErr);
        }
      })();
    }
  } catch (fatalErr) {
    await db
      .update(autoCrawlRuns)
      .set({
        status: 'failed',
        errorMessage: fatalErr instanceof Error ? fatalErr.message : '采集任务异常中断',
        leadersScanned,
        leadersFailed,
        itemsDiscovered,
        itemsPublished,
        itemsQueued,
        itemsDeduplicated,
        itemsRejected,
        details,
        finishedAt: new Date(),
      })
      .where(eq(autoCrawlRuns.id, params.runId));
    await releaseScheduledSlotAfterFailure(params.trigger);
  } finally {
    if (activeRunId === params.runId) {
      activeRunId = null;
    }
  }
}

export async function approveAutoCrawlCandidate(
  candidateId: string,
  adminUid: string
): Promise<{ status: 'published' | 'duplicate'; viewpointId: string | null }> {
  const rows = await db
    .select()
    .from(autoCrawlCandidates)
    .where(eq(autoCrawlCandidates.id, candidateId))
    .limit(1);

  const cand = rows[0];
  if (!cand) {
    throw new Error('待审条目不存在');
  }
  if (cand.status !== 'pending') {
    return { status: 'duplicate', viewpointId: cand.publishedViewpointId };
  }

  const result = await persistViewpointFromCandidate({
    leaderId: cand.leaderId,
    platform: cand.platform,
    sourceTitle: cand.sourceTitle,
    sourceUrl: cand.sourceUrl,
    publishedAt: cand.publishedAt,
    summary: cand.summary,
    evidenceQuote: cand.evidenceQuote,
    evidenceTranslation: cand.evidenceTranslation,
    domainTag: cand.domainTag,
    viewpointType: cand.viewpointType,
    timeHorizon: cand.timeHorizon,
    targetYear: cand.targetYear,
    reasoningPremise: cand.reasoningPremise,
    createdByUid: adminUid,
  });

  await db
    .update(autoCrawlCandidates)
    .set({
      status: 'approved',
      holdReason: null,
      publishedViewpointId: result.viewpointId,
      reviewedByUid: adminUid,
      reviewedAt: new Date(),
    })
    .where(eq(autoCrawlCandidates.id, candidateId));

  return result;
}

export async function rejectAutoCrawlCandidate(candidateId: string, adminUid: string): Promise<void> {
  await db
    .update(autoCrawlCandidates)
    .set({
      status: 'rejected',
      reviewedByUid: adminUid,
      reviewedAt: new Date(),
    })
    .where(and(eq(autoCrawlCandidates.id, candidateId), eq(autoCrawlCandidates.status, 'pending')));
}

export async function approveAllPendingAutoCrawlCandidates(
  adminUid: string,
  ids?: string[]
): Promise<{ approved: number; duplicates: number }> {
  const pendingRows = await db
    .select({ id: autoCrawlCandidates.id })
    .from(autoCrawlCandidates)
    .where(
      ids && ids.length > 0
        ? and(eq(autoCrawlCandidates.status, 'pending'), inArray(autoCrawlCandidates.id, ids))
        : eq(autoCrawlCandidates.status, 'pending')
    )
    .orderBy(asc(autoCrawlCandidates.createdAt));

  let approved = 0;
  let duplicates = 0;
  for (const row of pendingRows) {
    const res = await approveAutoCrawlCandidate(row.id, adminUid);
    if (res.status === 'published') approved += 1;
    else duplicates += 1;
  }
  return { approved, duplicates };
}

export async function getAutoCrawlDashboardState() {
  await ensureDatabaseSeeded();
  const [config, runs, candidates] = await Promise.all([
    getAutoCrawlConfig(),
    db.select().from(autoCrawlRuns).orderBy(desc(autoCrawlRuns.startedAt)).limit(15),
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
      .orderBy(desc(autoCrawlCandidates.createdAt))
      .limit(100),
  ]);

  return {
    config,
    isRunning: isAutoCrawlRunning(),
    activeRunId,
    hasApiKey: await hasTextAi(),
    nextScheduledRunLabel: computeNextScheduledRunLabel(config),
    runs,
    pendingCandidates: candidates,
  };
}

/**
 * Starts the daily auto-crawl background scheduler inside the Express server.
 * Checks once every minute whether the configured Beijing Time daily hour has arrived.
 */
export function startAutoCrawlScheduler(): void {
  if (schedulerTimer) return;

  // Clean up any stale running jobs left over from a previous process restart
  void db
    .update(autoCrawlRuns)
    .set({
      status: 'failed',
      errorMessage: '服务重启导致上一次后台采集未完成，已自动重置状态。',
      finishedAt: new Date(),
    })
    .where(and(eq(autoCrawlRuns.status, 'running'), lt(autoCrawlRuns.startedAt, staleRunCutoff(new Date()))))
    .catch(() => {});

  const checkSchedule = async () => {
    if (scheduleCheckInFlight) return;
    scheduleCheckInFlight = true;
    try {
      const config = await getAutoCrawlConfig();
      const now = new Date();
      const decision = decideScheduledRun({
        enabled: config.enabled,
        hasApiKey: await hasTextAi(),
        activeRunId,
        scheduleHourUtc8: config.scheduleHourUtc8,
        lastScheduledDate: config.lastScheduledDate,
        now,
        lastAttemptAt: lastScheduleAttemptAt,
      });
      if (decision.action === 'skip') return;

      const date = nowUtc8Parts(now).date;
      lastScheduleAttemptAt = now.getTime();
      await startAutoCrawlRun({ trigger: 'scheduled' });
      // Only a run that actually started counts as served. A failed start stays retryable today.
      await saveAutoCrawlConfig({ lastScheduledDate: date });
      lastScheduleAttemptAt = null;
      console.log(`[AutoCrawl] Started daily scheduled crawl for ${date} (${config.publishMode}).`);
    } catch (err) {
      console.error('[AutoCrawl] Scheduled check failed, will retry:', err);
    } finally {
      scheduleCheckInFlight = false;
    }
  };

  schedulerTimer = setInterval(() => {
    void checkSchedule();
  }, 60_000);
  if (typeof schedulerTimer.unref === 'function') {
    schedulerTimer.unref();
  }
}

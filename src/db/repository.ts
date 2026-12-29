import { and, asc, count, desc, eq, gte, inArray, like, lt, lte, ne, notInArray, or, sql } from 'drizzle-orm';
import { db, sourceIngestionLock } from './index.ts';
import {
  atomicViewpoints,
  autoCrawlCandidates,
  autoCrawlRuns,
  leaderChatMessages,
  leaders,
  notebookItems,
  paperProductBridges,
  rawContents,
  researchNotebooks,
  roundtableSessions,
  systemSettings,
  userWatchlists,
  type CoreValueItem,
  type LeaderSkillConfig,
} from './schema.ts';
import { ensureDatabaseSeeded } from './seed.ts';
import { legacyConferenceAgenda } from './seedContentCorrections.ts';
import { checkedLegacyRecentQuarterArchive } from './seedRecentQuarter2026.ts';
import { knownLegacySourceDate } from './seedProvenanceFix.ts';
import { getLeaderBiography } from './leaderBiographies.ts';
import { resolveLeaderPortrait } from './leaderPortraits.ts';
import { buildDefaultLeaderSkill } from './leaderSkillsSeed.ts';
import {
  DOMAIN_TAGS,
  MATRIX_HORIZONS,
  type BridgeStage,
  type DomainTag,
  type MatrixHorizon,
  type NotebookItemType,
  type PlatformType,
  type TimeHorizon,
  type VerificationStatus,
  type ViewpointType,
} from '../lib/constants.ts';
import {
  effectiveSourcePlatform, manualPublicSourceUrl, publicEvidenceUrl, publicSourceArchive,
  sourceKey, X_POST_URL_PATTERN, X_SITE_URL_PATTERN,
} from '../lib/sourceEvidence.ts';
import { compareCredibilityRates, credibilityRates } from '../lib/credibility.ts';
import { dateDetailsError, sameDateDetails, type DateDetails } from '../lib/viewpointDates.ts';
import { rememberSeedQuoteKey } from '../lib/viewpointSeedIdentity.ts';
import { beijingDayBounds, publicationDate, publicationWindow } from '../lib/publicationWindow.ts';
import { selectBriefingUnread } from '../lib/briefingUnread.ts';
import { groupPublicStatements } from '../lib/autoCrawlVerify.ts';
import { scheduledRetryState } from '../lib/autoCrawlPolicy.ts';
import { hasReviewEvidence, predictionReviewStatus } from '../lib/format.ts';
import {
  addCalendarMonths,
  buildForecastTimeline,
  currentForecastAsOf,
  forecastProgress,
  forecastReviewWrite,
  forecastTarget,
  forecastWindowKey,
  matchReviewedForecast,
  matchesForecastReviewFilter,
  publicForecastReview,
  settledForecastOutcome,
} from '../lib/forecastTimeline.ts';
import { resolveLeaderAliasTargets } from '../lib/leaderSearch.ts';
import { cachedPublicRead, invalidatePublicReadCache } from '../lib/serverCache.ts';
import type {
  CoverageResponse,
  CredibilityLeaderboardResponse,
  DailyBriefingAiSnapshot,
  DailyBriefingResponse,
  DailyConflictPair,
  DailyForecastDeadlineItem,
  DomainHeatItem,
  HorizonMatrixResponse,
  LeaderChatMessageRecord,
  LeaderCredibilityEntry,
  LeaderProfileResponse,
  LeaderRecord,
  NotebookItemRecord,
  PaperProductBridgeRecord,
  PkComparisonResponse,
  RoundtableResponse,
  ResearchNotebookRecord,
  TrackRecordSummary,
  ViewpointRecord,
  WatchlistConfig,
  WeeklyDigestResponse,
} from '../types/research.ts';

// Lean SQL projections for list/feed/matrix queries — omits heavy `embedding` vectors,
// `leaders.skillConfig`/`coreValues` JSONB, and `rawContents.rawText` transcripts.
const VIEWPOINT_LIST_SELECT = {
  id: atomicViewpoints.id,
  leaderId: atomicViewpoints.leaderId,
  rawContentId: atomicViewpoints.rawContentId,
  summary: atomicViewpoints.summary,
  evidenceQuote: atomicViewpoints.evidenceQuote,
  evidenceTranslation: atomicViewpoints.evidenceTranslation,
  videoTimestampSec: atomicViewpoints.videoTimestampSec,
  screenshotUrl: atomicViewpoints.screenshotUrl,
  sourceCitation: atomicViewpoints.sourceCitation,
  viewpointType: atomicViewpoints.viewpointType,
  domainTag: atomicViewpoints.domainTag,
  timeHorizon: atomicViewpoints.timeHorizon,
  targetYear: atomicViewpoints.targetYear,
  reasoningPremise: atomicViewpoints.reasoningPremise,
  verificationStatus: atomicViewpoints.verificationStatus,
  verificationNote: atomicViewpoints.verificationNote,
  verificationEvidenceUrl: atomicViewpoints.verificationEvidenceUrl,
  verifiedAt: atomicViewpoints.verifiedAt,
  reviewedByUid: atomicViewpoints.reviewedByUid,
  archivedReviewSuppressed: atomicViewpoints.archivedReviewSuppressed,
  sourceDateVerified: atomicViewpoints.sourceDateVerified,
  dateDetails: atomicViewpoints.dateDetails,
  publishedAt: atomicViewpoints.publishedAt,
  createdAt: atomicViewpoints.createdAt,
};

const LEADER_BRIEF_SELECT = {
  id: leaders.id,
  name: leaders.name,
  nameCn: leaders.nameCn,
  title: leaders.title,
  company: leaders.company,
  avatarInitials: leaders.avatarInitials,
  avatarTone: leaders.avatarTone,
  avatarUrl: leaders.avatarUrl,
  xHandle: leaders.xHandle,
};

const RAW_BRIEF_SELECT = {
  id: rawContents.id,
  platform: rawContents.platform,
  sourceUrl: rawContents.sourceUrl,
  title: rawContents.title,
};

const RAW_DETAIL_SELECT = {
  ...RAW_BRIEF_SELECT,
  rawText: rawContents.rawText,
};

type ViewpointRowInput = {
  vp: Omit<typeof atomicViewpoints.$inferSelect, 'embedding' | 'originalQuoteFingerprint'>;
  leader: Pick<
    typeof leaders.$inferSelect,
    'id' | 'name' | 'nameCn' | 'title' | 'company' | 'avatarInitials' | 'avatarTone' | 'avatarUrl' | 'xHandle'
  >;
  raw: {
    id: string;
    platform: string;
    sourceUrl: string;
    title: string | null;
    rawText?: string;
  } | null;
};

function serializeViewpointRow(row: ViewpointRowInput): ViewpointRecord {
  return {
    id: row.vp.id,
    leaderId: row.vp.leaderId,
    rawContentId: row.vp.rawContentId,
    summary: row.vp.summary,
    evidenceQuote: row.vp.evidenceQuote,
    evidenceTranslation: row.vp.evidenceTranslation,
    videoTimestampSec: row.vp.videoTimestampSec,
    screenshotUrl: row.vp.screenshotUrl ?? null,
    sourceCitation: row.vp.sourceCitation ?? null,
    viewpointType: row.vp.viewpointType as ViewpointType,
    domainTag: row.vp.domainTag as DomainTag,
    timeHorizon: row.vp.timeHorizon as TimeHorizon,
    targetYear: row.vp.targetYear,
    reasoningPremise: row.vp.reasoningPremise,
    verificationStatus: (row.vp.verificationStatus || 'pending') as VerificationStatus,
    verificationNote: row.vp.verificationNote ?? null,
    verificationEvidenceUrl: row.vp.verificationEvidenceUrl ?? null,
    createdAt: row.vp.createdAt.toISOString(),
    verifiedAt: row.vp.verifiedAt ? row.vp.verifiedAt.toISOString() : null,
    humanReviewed: Boolean(row.vp.reviewedByUid),
    archivedReviewSuppressed: row.vp.archivedReviewSuppressed,
    publishedAt: row.vp.publishedAt.toISOString(),
    sourceDateVerified: Boolean(row.raw && row.vp.sourceDateVerified),
    dateDetails: row.vp.dateDetails,
    sourcePublishedDate: row.raw && row.vp.sourceDateVerified
      ? publicationDate(row.vp.publishedAt)
      : row.raw ? knownLegacySourceDate(row.raw.sourceUrl) : null,
    conferenceAgenda: row.raw
      ? legacyConferenceAgenda(row.leader.name, row.raw.sourceUrl, row.vp.evidenceQuote)
      : undefined,
    leader: {
      id: row.leader.id,
      name: row.leader.name,
      nameCn: row.leader.nameCn,
      title: row.leader.title,
      company: row.leader.company,
      avatarInitials: row.leader.avatarInitials,
      avatarTone: row.leader.avatarTone,
      avatarUrl: resolveLeaderPortrait(row.leader.name, row.leader.avatarUrl).url,
      xHandle: row.leader.xHandle,
    },
    source: row.raw
      ? {
          id: row.raw.id,
          platform: effectiveSourcePlatform(row.raw.platform, row.raw.sourceUrl) as PlatformType,
          sourceUrl: row.raw.sourceUrl,
          ...((row.vp.sourceDateVerified
            ? checkedLegacyRecentQuarterArchive(row.raw, row.leader.name, row.vp.evidenceQuote)
            : null) ?? publicSourceArchive(row.raw)),
        }
      : null,
  };
}

function toViewpointRecord(row: ViewpointRowInput): ViewpointRecord {
  const record = publicForecastReview(serializeViewpointRow(row));
  if (record.viewpointType !== 'prediction') return record;
  return {
    ...record,
    forecastTargetLabel: forecastTarget(record)?.label ?? null,
    forecastReviewStatus: predictionReviewStatus(record),
  };
}

export async function listLeaders(): Promise<LeaderRecord[]> {
  try {
    await ensureDatabaseSeeded();
    return await cachedPublicRead('leaders:all', async () => {
      const [allLeaders, groupedStats] = await Promise.all([
        db.select().from(leaders).orderBy(leaders.name),
        readPublicStatementGroups({}).then(({ hiddenIds }) => db
          .select({
            leaderId: atomicViewpoints.leaderId,
            count: count(),
            latest: sql<Date | string | null>`max(case when ${atomicViewpoints.sourceDateVerified} then ${atomicViewpoints.publishedAt} else null end)`,
          })
          .from(atomicViewpoints)
          .where(hiddenIds.size ? notInArray(atomicViewpoints.id, [...hiddenIds]) : undefined)
          .groupBy(atomicViewpoints.leaderId)),
      ]);

      const stats = new Map<string, { count: number; latest: string | null }>();
      for (const row of groupedStats) {
        stats.set(row.leaderId, {
          count: Number(row.count ?? 0),
          latest: row.latest ? new Date(row.latest).toISOString() : null,
        });
      }

      return allLeaders.map((l) => {
        const st = stats.get(l.id);
        return {
          id: l.id,
          name: l.name,
          nameCn: l.nameCn,
          title: l.title,
          company: l.company,
          category: l.category,
          avatarInitials: l.avatarInitials,
          avatarTone: l.avatarTone,
          avatarUrl: resolveLeaderPortrait(l.name, l.avatarUrl).url,
          xHandle: l.xHandle,
          youtubeKeywords: l.youtubeKeywords ?? [],
          coreValues: (l.coreValues ?? []) as CoreValueItem[],
          skillConfig: l.skillConfig ?? buildDefaultLeaderSkill(l),
          viewpointCount: st?.count ?? 0,
          latestPublishedAt: st?.latest ?? null,
        };
      });
    });
  } catch (error) {
    console.error('listLeaders failed:', error);
    throw new Error('加载大佬列表失败，请稍后重试。', { cause: error });
  }
}

export async function getPeopleCoverage(now = new Date()): Promise<CoverageResponse> {
  await ensureDatabaseSeeded();
  const through = publicationDate(now);
  const from = addCalendarMonths(through, -24);
  const quarterFrom = addCalendarMonths(through, -3);
  const [people, viewpoints] = await Promise.all([
    db.select({ id: leaders.id, name: leaders.name, nameCn: leaders.nameCn, category: leaders.category }).from(leaders),
    db.select({
      leaderId: atomicViewpoints.leaderId,
      date: atomicViewpoints.publishedAt,
      verified: atomicViewpoints.sourceDateVerified,
      platform: rawContents.platform,
      url: rawContents.sourceUrl,
    }).from(atomicViewpoints).leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id)),
  ]);
  const stats = new Map(people.map(person => [person.id, {
    viewpoints: 0, recentVerified: 0, verifiedLastQuarter: 0,
    independent: new Set<string>(), platforms: new Set<PlatformType>(),
    latestPublishedDate: null as string | null,
  }]));
  for (const viewpoint of viewpoints) {
    const person = stats.get(viewpoint.leaderId);
    if (!person) continue;
    person.viewpoints += 1;
    if (!viewpoint.verified || !viewpoint.url || !manualPublicSourceUrl(viewpoint.url)) continue;
    const date = publicationDate(viewpoint.date);
    if (date > through) continue;
    if (!person.latestPublishedDate || date > person.latestPublishedDate) person.latestPublishedDate = date;
    if (date >= quarterFrom) person.verifiedLastQuarter += 1;
    if (date < from) continue;
    person.recentVerified += 1;
    person.independent.add(sourceKey(viewpoint.url));
    if (viewpoint.platform) person.platforms.add(effectiveSourcePlatform(viewpoint.platform, viewpoint.url) as PlatformType);
  }
  return {
    from, quarterFrom, through,
    people: people.map(person => {
      const row = stats.get(person.id)!;
      return { ...person, viewpoints: row.viewpoints, recentVerified: row.recentVerified,
        verifiedLastQuarter: row.verifiedLastQuarter, includeInRecentCoverage: person.name !== 'Charlie Munger',
        independentSources: row.independent.size, platforms: [...row.platforms], latestPublishedDate: row.latestPublishedDate };
    }),
  };
}

export async function createLeader(input: {
  name: string;
  nameCn?: string | null;
  title: string;
  company: string;
  category: string;
  avatarUrl?: string | null;
  xHandle?: string | null;
  youtubeKeywords?: string[];
  coreValues?: CoreValueItem[];
}): Promise<LeaderRecord> {
  try {
    await ensureDatabaseSeeded();
    const initials = input.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? '')
      .join('') || 'LD';
    const tones = ['slate', 'blue', 'emerald', 'indigo', 'amber', 'zinc', 'teal'];
    const avatarTone = tones[input.name.length % tones.length];

    const defaultSkill = buildDefaultLeaderSkill({
      name: input.name.trim(),
      nameCn: input.nameCn?.trim() || null,
      title: input.title.trim(),
      company: input.company.trim(),
      category: input.category.trim(),
      coreValues: input.coreValues ?? [],
    });

    const [created] = await db
      .insert(leaders)
      .values({
        name: input.name.trim(),
        nameCn: input.nameCn?.trim() || null,
        title: input.title.trim(),
        company: input.company.trim(),
        category: input.category.trim(),
        avatarInitials: initials,
        avatarTone,
        avatarUrl: input.avatarUrl?.trim() || null,
        xHandle: input.xHandle?.trim() || null,
        youtubeKeywords: input.youtubeKeywords ?? [],
        coreValues: input.coreValues ?? [],
        skillConfig: defaultSkill,
      })
      .returning();

    invalidatePublicReadCache();
    return {
      id: created.id,
      name: created.name,
      nameCn: created.nameCn,
      title: created.title,
      company: created.company,
      category: created.category,
      avatarInitials: created.avatarInitials,
      avatarTone: created.avatarTone,
      avatarUrl: created.avatarUrl ?? null,
      xHandle: created.xHandle,
      youtubeKeywords: created.youtubeKeywords ?? [],
      coreValues: (created.coreValues ?? []) as CoreValueItem[],
      skillConfig: created.skillConfig ?? defaultSkill,
      viewpointCount: 0,
      latestPublishedAt: null,
    };
  } catch (error) {
    console.error('createLeader failed:', error);
    throw new Error('新增大佬失败，请检查字段后重试。', { cause: error });
  }
}

export async function updateLeaderAvatar(
  id: string,
  avatarUrl: string | null
): Promise<boolean> {
  try {
    await ensureDatabaseSeeded();
    const updated = await db
      .update(leaders)
      // An empty URL explicitly clears a bundled portrait. Null allows the bundled default.
      .set({ avatarUrl: avatarUrl?.trim() ?? '' })
      .where(eq(leaders.id, id))
      .returning({ id: leaders.id });
    if (updated.length > 0) invalidatePublicReadCache();
    return updated.length > 0;
  } catch (error) {
    console.error('updateLeaderAvatar failed:', error);
    throw new Error('更新大佬头像失败。', { cause: error });
  }
}

export async function deleteLeader(id: string): Promise<boolean> {
  try {
    await ensureDatabaseSeeded();
    const deleted = await db.delete(leaders).where(eq(leaders.id, id)).returning({ id: leaders.id });
    if (deleted.length > 0) invalidatePublicReadCache();
    return deleted.length > 0;
  } catch (error) {
    console.error('deleteLeader failed:', error);
    throw new Error('删除大佬失败。', { cause: error });
  }
}

interface ViewpointFilters {
  dateBasis?: 'source' | 'recorded';
  day?: string;
  days?: number | null;
  asOf?: Date;
  domainTag?: string | null;
  leaderIds?: string[];
  viewpointType?: string | null;
  timeHorizon?: string | null;
  timeHorizons?: string[];
  platform?: string | null;
  search?: string | null;
  verification?: 'reviewed' | 'pending' | null;
  watchLeaderIds?: string[];
  watchDomains?: string[];
}

function viewpointQuery(filters: ViewpointFilters) {
  const conditions = [];
  const dateColumn = filters.dateBasis === 'recorded' ? atomicViewpoints.createdAt : atomicViewpoints.publishedAt;
  if (filters.day || (filters.days && filters.days > 0)) {
    if (filters.dateBasis !== 'recorded') conditions.push(eq(atomicViewpoints.sourceDateVerified, true));
    if (filters.day) {
      const start = new Date(`${filters.day}T00:00:00+08:00`);
      const nextDay = new Date(start.getTime() + 86_400_000);
      conditions.push(gte(dateColumn, start), lt(dateColumn, nextDay));
    } else {
      const { start, end } = publicationWindow(filters.days!, filters.asOf);
      conditions.push(gte(dateColumn, start), lte(dateColumn, end));
    }
  }
  if (filters.domainTag && filters.domainTag !== 'all') conditions.push(eq(atomicViewpoints.domainTag, filters.domainTag));
  if (filters.leaderIds?.length) conditions.push(inArray(atomicViewpoints.leaderId, filters.leaderIds));
  if (filters.viewpointType && filters.viewpointType !== 'all') conditions.push(eq(atomicViewpoints.viewpointType, filters.viewpointType));
  if (filters.timeHorizons?.length) conditions.push(inArray(atomicViewpoints.timeHorizon, filters.timeHorizons));
  else if (filters.timeHorizon && filters.timeHorizon !== 'all') conditions.push(eq(atomicViewpoints.timeHorizon, filters.timeHorizon));
  if (filters.platform && filters.platform !== 'all') {
    // Resolve before paging/counting, just like the platform exposed by the API.
    conditions.push(sql`(case when btrim(${rawContents.sourceUrl}) ~* ${X_POST_URL_PATTERN} then 'x'
      when btrim(${rawContents.sourceUrl}) ~* ${X_SITE_URL_PATTERN} then 'social'
      when ${rawContents.platform} = 'x' then 'news' else ${rawContents.platform} end) = ${filters.platform}`);
  }
  if (filters.watchLeaderIds || filters.watchDomains) {
    conditions.push(or(
      filters.watchLeaderIds?.length ? inArray(atomicViewpoints.leaderId, filters.watchLeaderIds) : undefined,
      filters.watchDomains?.length ? inArray(atomicViewpoints.domainTag, filters.watchDomains) : undefined
    ) ?? sql`false`);
  }

  const term = filters.search?.trim().toLowerCase();
  if (term) {
    const fields = [
      atomicViewpoints.summary, atomicViewpoints.evidenceQuote, atomicViewpoints.evidenceTranslation,
      atomicViewpoints.reasoningPremise, leaders.name, leaders.nameCn, leaders.company,
      atomicViewpoints.domainTag, atomicViewpoints.sourceCitation, rawContents.title,
    ];
    const searchClauses = fields.map(field => sql`strpos(lower(coalesce(${field}, '')), ${term}) > 0`);
    const aliasTargets = resolveLeaderAliasTargets(term);
    if (aliasTargets.length > 0) {
      searchClauses.push(inArray(sql`lower(${leaders.name})`, aliasTargets));
    }
    conditions.push(or(...searchClauses));
  }
  return and(...conditions);
}

function viewpointsCacheKey(
  filters: ViewpointFilters,
  pagination?: { limit: number; offset: number }
): string {
  // Bucket `asOf` to the current minute so repeated tab clicks hit the 60s server cache
  const asOfDayBucket = filters.days
    ? publicationDate(filters.asOf ?? new Date())
    : '';
  return JSON.stringify({
    dateBasis: filters.dateBasis ?? 'source',
    day: filters.day ?? '',
    days: filters.days ?? null,
    asOfDayBucket,
    domainTag: filters.domainTag ?? null,
    leaderIds: filters.leaderIds?.length ? [...filters.leaderIds].sort() : null,
    viewpointType: filters.viewpointType ?? null,
    timeHorizon: filters.timeHorizon ?? null,
    timeHorizons: filters.timeHorizons?.length ? [...filters.timeHorizons].sort() : null,
    platform: filters.platform ?? null,
    search: filters.search?.trim().toLowerCase() || null,
    verification: filters.verification ?? null,
    watchLeaderIds: filters.watchLeaderIds?.length ? [...filters.watchLeaderIds].sort() : null,
    watchDomains: filters.watchDomains?.length ? [...filters.watchDomains].sort() : null,
    pagination: pagination ?? null,
  });
}

function readPublicStatementGroups(filters: ViewpointFilters) {
  // Deduplicate only after matching the filters: otherwise a search for the alternate
  // title, platform or recorded day can miss a statement whose preferred copy is outside the scope.
  const load = async () => {
    const rows = await db.select({
      id: atomicViewpoints.id,
      leaderId: atomicViewpoints.leaderId,
      viewpointType: atomicViewpoints.viewpointType,
      publishedAt: atomicViewpoints.publishedAt,
      sourceDateVerified: atomicViewpoints.sourceDateVerified,
      reviewedByUid: atomicViewpoints.reviewedByUid,
      summary: atomicViewpoints.summary,
      evidenceQuote: atomicViewpoints.evidenceQuote,
      sourceUrl: rawContents.sourceUrl,
      title: rawContents.title,
      leaderName: leaders.name,
      archivedReviewSuppressed: atomicViewpoints.archivedReviewSuppressed,
    }).from(atomicViewpoints)
      .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
      .innerJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(and(eq(atomicViewpoints.sourceDateVerified, true), viewpointQuery(filters)))
      .orderBy(asc(atomicViewpoints.createdAt), asc(atomicViewpoints.id));
    return groupPublicStatements(rows.map(row => ({
      ...row,
      humanReviewed: !!row.reviewedByUid,
      archivedReview: matchReviewedForecast(row.sourceUrl, row.leaderName, row.evidenceQuote)
        ? (row.archivedReviewSuppressed ? 'withdrawn' : 'matched')
        : undefined,
    })));
  };
  // Free-text queries are skipped from the shared 300-entry cache to prevent cache eviction amplification.
  if (filters.search?.trim()) return load();
  return cachedPublicRead(`viewpoint-statement-groups:${viewpointsCacheKey(filters)}`, load);
}

async function readViewpoints(filters: ViewpointFilters, pagination?: { limit: number; offset: number }): Promise<{ viewpoints: ViewpointRecord[]; total: number; readStartedAt: string }> {
  await ensureDatabaseSeeded();
  const { verification, ...scope } = filters;
  const asOf = verification ? currentForecastAsOf() : '';
  const load = async () => {
    const readStartedAt = new Date().toISOString();
    if (verification) {
      if (scope.viewpointType && !['all', 'prediction'].includes(scope.viewpointType)) return { viewpoints: [], total: 0, readStartedAt };
      // The effective outcome can be from an archived, editorially verified review.
      // Filter the cached prediction scope before slicing so totals and pages agree with the cards.
      const source = await readViewpoints({ ...scope, viewpointType: 'prediction' });
      const matches = source.viewpoints.filter(v => matchesForecastReviewFilter(v, verification, asOf));
      return {
        viewpoints: pagination ? matches.slice(pagination.offset, pagination.offset + pagination.limit) : matches,
        total: matches.length,
        readStartedAt: source.readStartedAt,
      };
    }
    const { hiddenIds, relatedSources } = await readPublicStatementGroups(filters);
    const serialize = (row: ViewpointRowInput) => {
      const viewpoint = toViewpointRecord(row);
      const related = relatedSources.get(viewpoint.id);
      return related?.length ? { ...viewpoint, relatedSources: related } : viewpoint;
    };
    const condition = and(viewpointQuery(filters), hiddenIds.size
      ? notInArray(atomicViewpoints.id, [...hiddenIds]) : undefined);
    const order = filters.dateBasis === 'recorded'
      ? [desc(atomicViewpoints.createdAt), desc(atomicViewpoints.id)]
      : [desc(atomicViewpoints.sourceDateVerified), desc(atomicViewpoints.publishedAt),
        desc(atomicViewpoints.createdAt), desc(atomicViewpoints.id)];
    const query = db.select({
      vp: VIEWPOINT_LIST_SELECT,
      leader: LEADER_BRIEF_SELECT,
      raw: RAW_BRIEF_SELECT,
    })
      .from(atomicViewpoints)
      .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
      .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(condition)
      .orderBy(...order);
    if (!pagination) {
      const rows = await query;
      return { viewpoints: rows.map(serialize), total: rows.length, readStartedAt };
    }
    const [rows, [result]] = await Promise.all([
      query.limit(pagination.limit).offset(pagination.offset),
      db.select({ total: count() }).from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(condition),
    ]);
    return { viewpoints: rows.map(serialize), total: result.total, readStartedAt };
  };
  if (filters.search?.trim()) return load();
  const key = `vps:${asOf}:${viewpointsCacheKey(filters, pagination)}`;
  return cachedPublicRead(key, load);
}

export async function listViewpoints(filters: ViewpointFilters): Promise<ViewpointRecord[]> {
  return (await readViewpoints(filters)).viewpoints;
}

export async function listViewpointPage(filters: ViewpointFilters, limit: number, offset: number) {
  const { viewpoints, total } = await readViewpoints(filters, { limit, offset });
  return { viewpoints, total };
}

export async function listViewpointReviewDrafts(): Promise<ViewpointRecord[]> {
  await ensureDatabaseSeeded();
  const rows = await db.select({ vp: VIEWPOINT_LIST_SELECT, leader: LEADER_BRIEF_SELECT, raw: RAW_BRIEF_SELECT })
    .from(atomicViewpoints)
    .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
    .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
    .orderBy(desc(atomicViewpoints.sourceDateVerified), desc(atomicViewpoints.publishedAt));
  return rows.map(serializeViewpointRow);
}

export async function getViewpoint(id: string, includeReviewDraft = false) {
  await ensureDatabaseSeeded();
  const load = async () => {
    const [row] = await db.select({
      vp: VIEWPOINT_LIST_SELECT,
      leader: LEADER_BRIEF_SELECT,
      raw: RAW_DETAIL_SELECT,
    })
      .from(atomicViewpoints).innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
      .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(eq(atomicViewpoints.id, id)).limit(1);
    if (!row) return null;
    if (includeReviewDraft) return serializeViewpointRow(row);
    const viewpoint = toViewpointRecord(row);
    if (!viewpoint.sourceDateVerified || !viewpoint.sourcePublishedDate) return viewpoint;
    const { relatedSources } = await readPublicStatementGroups({
      leaderIds: [viewpoint.leaderId], day: viewpoint.sourcePublishedDate,
    });
    const alternates = relatedSources.get(id);
    return alternates?.length ? { ...viewpoint, relatedSources: alternates } : viewpoint;
  };
  return includeReviewDraft ? load() : cachedPublicRead(`vp:${id}`, load);
}

export async function listViewpointsWithEmbeddings(filters: Pick<ViewpointFilters, 'domainTag' | 'leaderIds'> = {}): Promise<
  Array<ViewpointRecord & { embedding: number[] | null }>
> {
  try {
    await ensureDatabaseSeeded();
    // Cache the broad corpus once; scoped reads filter in SQL without storing a separate copy per query.
    const load = async () => {
      const rows = await db
        .select({
          vp: VIEWPOINT_LIST_SELECT,
          embedding: atomicViewpoints.embedding,
          leader: LEADER_BRIEF_SELECT,
          raw: RAW_BRIEF_SELECT,
        })
        .from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(and(eq(atomicViewpoints.sourceDateVerified, true), viewpointQuery(filters)))
        .orderBy(desc(atomicViewpoints.publishedAt));

      return rows.map((row) => ({
        ...toViewpointRecord(row),
        embedding: (row.embedding as number[] | null) ?? null,
      }));
    };
    return (filters.domainTag && filters.domainTag !== 'all') || filters.leaderIds?.length
      ? await load()
      : await cachedPublicRead('vps:embeddings:verified', load);
  } catch (error) {
    console.error('listViewpointsWithEmbeddings failed:', error);
    throw new Error('检索知识库失败。', { cause: error });
  }
}

export async function getLeaderProfile(leaderId: string): Promise<LeaderProfileResponse | null> {
  try {
    await ensureDatabaseSeeded();
    return await cachedPublicRead(`leader-profile:${leaderId}`, async () => {
      const [[leader], allViewpoints] = await Promise.all([
        db.select().from(leaders).where(eq(leaders.id, leaderId)).limit(1),
        listViewpoints({ leaderIds: [leaderId] }),
      ]);
      if (!leader) return null;

    const forecastTimeline = buildForecastTimeline(allViewpoints);
    const roadmap = Object.fromEntries(MATRIX_HORIZONS.map(horizon => [
      horizon,
      forecastTimeline.windows.find(window => window.key === forecastWindowKey(horizon))!.entries.map(entry => entry.viewpoint),
    ])) as LeaderProfileResponse['roadmap'];

    // Group chronologically ascending by domain -> year for Opinion Evolution Timeline
    const domainYearMap = new Map<string, Map<number, ViewpointRecord[]>>();
    const sortedAsc = [...allViewpoints].sort(
      (a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
    );
    for (const v of sortedAsc) {
      const year = v.sourceDateVerified ? Number(v.sourcePublishedDate?.slice(0, 4)) : 0;
      if (!domainYearMap.has(v.domainTag)) {
        domainYearMap.set(v.domainTag, new Map());
      }
      const yearMap = domainYearMap.get(v.domainTag)!;
      if (!yearMap.has(year)) {
        yearMap.set(year, []);
      }
      yearMap.get(year)!.push(v);
    }

    const evolutionByDomain: LeaderProfileResponse['evolutionByDomain'] = {};
    for (const [domain, yearMap] of domainYearMap.entries()) {
      evolutionByDomain[domain] = Array.from(yearMap.entries())
        .sort(([a], [b]) => (a || Infinity) - (b || Infinity))
        .map(([year, vps]) => ({ year, viewpoints: vps }));
    }

    const asOf = currentForecastAsOf();
    const outcomeCounts = { fulfilled: 0, partially_met: 0, delayed: 0, falsified: 0 };
    const evidencedReviews: ViewpointRecord[] = [];
    let pending = 0;
    for (const v of allViewpoints) {
      const review = forecastProgress(v, asOf);
      const outcome = settledForecastOutcome(review?.label);
      if (review && outcome) {
        outcomeCounts[outcome] += 1;
        evidencedReviews.push({ ...v, verificationStatus: outcome, verificationNote: review.note, verificationEvidenceUrl: review.url });
      } else if (v.viewpointType === 'prediction') {
        pending += 1;
      }
    }
    const trackRecord: TrackRecordSummary = {
      totalCalibrated: evidencedReviews.length,
      fulfilled: outcomeCounts.fulfilled,
      partiallyMet: outcomeCounts.partially_met,
      delayed: outcomeCounts.delayed,
      falsified: outcomeCounts.falsified,
      pending,
      calibratedViewpoints: evidencedReviews,
    };

    const portrait = resolveLeaderPortrait(leader.name, leader.avatarUrl);
    return {
      biography: getLeaderBiography(leader.name),
      portraitCredit: portrait.credit,
      leader: {
        id: leader.id,
        name: leader.name,
        nameCn: leader.nameCn,
        title: leader.title,
        company: leader.company,
        category: leader.category,
        avatarInitials: leader.avatarInitials,
        avatarTone: leader.avatarTone,
        avatarUrl: portrait.url,
        xHandle: leader.xHandle,
        youtubeKeywords: leader.youtubeKeywords ?? [],
        coreValues: (leader.coreValues ?? []) as CoreValueItem[],
        skillConfig: leader.skillConfig ?? buildDefaultLeaderSkill(leader),
        viewpointCount: allViewpoints.length,
        latestPublishedAt: allViewpoints.find(v => v.sourceDateVerified)?.publishedAt ?? null,
      },
      forecastTimeline,
      roadmap,
      evolutionByDomain,
      trackRecord,
      allViewpoints,
    };
    });
  } catch (error) {
    console.error('getLeaderProfile failed:', error);
    throw new Error('加载大佬主页失败。', { cause: error });
  }
}

export async function getHorizonMatrix(params: {
  timeHorizon: MatrixHorizon;
  domainTag?: string;
  leaderIds?: string[];
}): Promise<HorizonMatrixResponse> {
  try {
    const domain = DOMAIN_TAGS.find(tag => tag === params.domainTag);
    const sortedLeaderIds = params.leaderIds?.length ? [...params.leaderIds].sort().join(',') : '';
    const cacheKey = `horizon-matrix:${params.timeHorizon}:${domain ?? 'all'}:${sortedLeaderIds}:${currentForecastAsOf()}`;

    return await cachedPublicRead(cacheKey, async () => {
      const idSet = new Set(params.leaderIds);
      const [allLeaders, viewpoints] = await Promise.all([listLeaders(), listViewpoints({ domainTag: domain })]);
      const timeline = buildForecastTimeline(idSet.size ? viewpoints.filter(v => idSet.has(v.leaderId)) : viewpoints);
      const window = timeline.windows.find(item => item.key === forecastWindowKey(params.timeHorizon))!;
      const activeDomains = domain ? [domain] : [...DOMAIN_TAGS];
      const leaderSet = new Set(window.entries.map(entry => entry.viewpoint.leaderId));
      const activeLeaders = allLeaders.filter(leader => (idSet.size ? idSet : leaderSet).has(leader.id));

      return {
        timeHorizon: params.timeHorizon,
        timeline,
        targetLabel: `${window.from} 至 ${window.through}`,
        leaders: activeLeaders,
        domains: activeDomains,
        cells: {},
        synthesis: { consensus: [], divergence: [], updatedAt: null },
      };
    });
  } catch (error) {
    console.error('getHorizonMatrix failed:', error);
    throw new Error('加载年限对比矩阵失败。', { cause: error });
  }
}

export async function getPkComparison(params: {
  leaderAId: string;
  leaderBId: string;
  domainTag?: string;
}): Promise<PkComparisonResponse | null> {
  try {
    await ensureDatabaseSeeded();
    const filterDomain = params.domainTag && params.domainTag !== 'all' ? params.domainTag : null;
    const cacheKey = `pk:${params.leaderAId}:${params.leaderBId}:${filterDomain ?? 'all'}`;
    return await cachedPublicRead(cacheKey, async () => {
      const allLeaders = await listLeaders();
      const leaderA = allLeaders.find((l) => l.id === params.leaderAId);
      const leaderB = allLeaders.find((l) => l.id === params.leaderBId);
      if (!leaderA || !leaderB) return null;

      const [viewpointsA, viewpointsB] = await Promise.all([
        listViewpoints({
          leaderIds: [leaderA.id],
          domainTag: filterDomain,
        }),
        listViewpoints({
          leaderIds: [leaderB.id],
          domainTag: filterDomain,
        }),
      ]);

      return {
        domainTag: (filterDomain ?? 'all') as DomainTag | 'all',
        leaderA,
        leaderB,
        viewpointsA,
        viewpointsB,
      };
    });
  } catch (error) {
    console.error('getPkComparison failed:', error);
    throw new Error('加载双人 PK 对比失败。', { cause: error });
  }
}

export class PredictionReviewValidationError extends Error {}
export class SourceEditValidationError extends Error {}

export async function updateViewpoint(
  id: string,
  patch: {
    summary?: string;
    evidenceQuote?: string;
    evidenceTranslation?: string | null;
    videoTimestampSec?: number | null;
    screenshotUrl?: string | null;
    sourceCitation?: string | null;
    sourceUrl?: string;
    sourceEditScope?: 'viewpoint' | 'shared';
    publishedAt?: string;
    dateDetails?: DateDetails | null;
    sourceDateVerified?: boolean;
    viewpointType?: ViewpointType;
    domainTag?: DomainTag;
    timeHorizon?: TimeHorizon;
    targetYear?: number | null;
    reasoningPremise?: string | null;
    verificationStatus?: VerificationStatus;
    verificationNote?: string | null;
    verificationEvidenceUrl?: string | null;
  },
  reviewerUid?: string,
): Promise<ViewpointRecord | null> {
  try {
    await ensureDatabaseSeeded();
    const updated = await db.transaction(async tx => {
      if (patch.sourceUrl) await tx.execute(sourceIngestionLock);
      const [existing] = await tx.select().from(atomicViewpoints)
        .where(eq(atomicViewpoints.id, id)).for('update').limit(1);
      if (!existing) return null;

      const status = patch.verificationStatus ?? existing.verificationStatus;
      const note = patch.verificationNote === undefined ? existing.verificationNote : patch.verificationNote?.trim() || null;
      const evidenceUrl = patch.verificationEvidenceUrl === undefined
        ? existing.verificationEvidenceUrl : patch.verificationEvidenceUrl?.trim() || null;
      const resultChanged = status !== existing.verificationStatus
        || (note?.trim() || null) !== (existing.verificationNote?.trim() || null)
        || (evidenceUrl?.trim() || null) !== (existing.verificationEvidenceUrl?.trim() || null)
        || (patch.viewpointType === 'prediction' && existing.viewpointType !== 'prediction');
      const confirming = Boolean(reviewerUid && (patch.viewpointType ?? existing.viewpointType) === 'prediction' && status !== 'pending');
      if (confirming && (!hasReviewEvidence({ verificationNote: note, verificationEvidenceUrl: evidenceUrl }) || !manualPublicSourceUrl(evidenceUrl))) {
        throw new PredictionReviewValidationError('确认预测复盘需要填写核验说明和公开佐证链接。');
      }

      const { sourceUrl, sourceEditScope, publishedAt, ...fields } = patch;
      const updatePayload: Partial<typeof atomicViewpoints.$inferInsert> = {
        ...fields,
        verificationNote: patch.verificationNote === undefined ? undefined : note,
        verificationEvidenceUrl: patch.verificationEvidenceUrl === undefined ? undefined : evidenceUrl,
      };
      if (publishedAt !== undefined && publishedAt !== publicationDate(existing.publishedAt)) updatePayload.publishedAt = new Date(`${publishedAt}T00:00:00+08:00`);
      if (fields.dateDetails === undefined && updatePayload.publishedAt) {
        updatePayload.dateDetails = {};
      }
      if (updatePayload.dateDetails !== undefined) {
        const problem = dateDetailsError(updatePayload.dateDetails, publishedAt ?? publicationDate(existing.publishedAt));
        if (problem) throw new SourceEditValidationError(problem);
      }
      const originalQuoteFingerprint = rememberSeedQuoteKey(existing, patch.evidenceQuote);
      if (originalQuoteFingerprint) updatePayload.originalQuoteFingerprint = originalQuoteFingerprint;
      let revisedSourceId = existing.rawContentId;
      let sourceChanged = false;
      if (sourceUrl) {
        const [old] = existing.rawContentId
          ? await tx.select().from(rawContents).where(eq(rawContents.id, existing.rawContentId)).limit(1)
          : [];
        if (sourceUrl !== old?.sourceUrl) {
          sourceChanged = true;
          const [destination] = await tx.select({ id: rawContents.id }).from(rawContents)
            .where(eq(rawContents.sourceUrl, sourceUrl)).limit(1);
          if (sourceEditScope === 'shared' && old) {
            if (destination) throw new SourceEditValidationError('该链接已在来源库。可选择只修改当前引文。');
            await tx.update(rawContents).set({ sourceUrl }).where(eq(rawContents.id, old.id));
            await tx.update(atomicViewpoints).set({ sourceDateVerified: false, dateDetails: {}, ...forecastReviewWrite({ invalidated: true }) })
              .where(and(eq(atomicViewpoints.rawContentId, old.id), ne(atomicViewpoints.id, id)));
          } else if (destination) {
            revisedSourceId = destination.id;
          } else {
            const [newSource] = await tx.insert(rawContents).values({
              leaderId: existing.leaderId,
              sourceUrl, platform: old?.platform ?? 'manual',
              title: fields.sourceCitation === undefined ? existing.sourceCitation : fields.sourceCitation,
              rawText: fields.evidenceQuote ?? existing.evidenceQuote,
              publishedAt: updatePayload.publishedAt ?? existing.publishedAt,
            }).returning({ id: rawContents.id });
            revisedSourceId = newSource.id;
          }
          updatePayload.rawContentId = revisedSourceId;
        }
      }
      if (sourceChanged && fields.dateDetails === undefined) updatePayload.dateDetails = {};
      const datesChanged = Boolean(updatePayload.publishedAt)
        || (updatePayload.dateDetails !== undefined && !sameDateDetails(updatePayload.dateDetails, existing.dateDetails));
      if (patch.sourceDateVerified === undefined && (datesChanged || sourceChanged || originalQuoteFingerprint)) {
        updatePayload.sourceDateVerified = false;
      }
      if (patch.sourceDateVerified === true) {
        const [source] = revisedSourceId ? await tx.select({ url: rawContents.sourceUrl }).from(rawContents)
          .where(eq(rawContents.id, revisedSourceId)).limit(1) : [];
        if (!source || !publicEvidenceUrl(source.url)) {
          throw new SourceEditValidationError('核对出处需要有效的公开来源链接。');
        }
        if (publicationDate(updatePayload.publishedAt ?? existing.publishedAt) > publicationDate(new Date())) {
          throw new SourceEditValidationError('原始发布日期晚于今天，请核对。');
        }
      }
      if (!revisedSourceId) updatePayload.sourceDateVerified = false;
      const claimChanged = [
        [patch.evidenceQuote, existing.evidenceQuote], [patch.summary, existing.summary],
        [patch.viewpointType, existing.viewpointType], [patch.targetYear, existing.targetYear],
        [patch.timeHorizon, existing.timeHorizon],
      ].some(([next, prior]) => next !== undefined && next !== prior)
        || (patch.reasoningPremise !== undefined && (patch.reasoningPremise?.trim() || null) !== (existing.reasoningPremise?.trim() || null))
        || (existing.sourceDateVerified && updatePayload.sourceDateVerified === false)
        || datesChanged || sourceChanged;
      if (confirming) {
        const [source] = revisedSourceId ? await tx.select({ url: rawContents.sourceUrl }).from(rawContents)
          .where(eq(rawContents.id, revisedSourceId)).limit(1) : [];
        if (!source || !(updatePayload.sourceDateVerified ?? existing.sourceDateVerified) || !manualPublicSourceUrl(source.url)) {
          throw new PredictionReviewValidationError('请先核对预测原话及其公开出处，再确认复盘。');
        }
      }
      Object.assign(updatePayload, forecastReviewWrite({
        reviewerUid: confirming ? reviewerUid : undefined,
        requestedStatus: patch.verificationStatus,
        invalidated: resultChanged || claimChanged,
      }));
      if (Object.values(updatePayload).some(value => value !== undefined)) {
        await tx.update(atomicViewpoints).set(updatePayload).where(eq(atomicViewpoints.id, id));
      }

      const [row] = await tx.select({
        vp: VIEWPOINT_LIST_SELECT,
        leader: LEADER_BRIEF_SELECT,
        raw: RAW_DETAIL_SELECT,
      })
        .from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(eq(atomicViewpoints.id, id)).limit(1);
      return row ? toViewpointRecord(row) : null;
    });
    if (updated) invalidatePublicReadCache();
    return updated;
  } catch (error) {
    if (error instanceof PredictionReviewValidationError || error instanceof SourceEditValidationError) throw error;
    console.error('updateViewpoint failed:', error);
    throw new Error('更新观点失败。', { cause: error });
  }
}

export async function deleteViewpoint(id: string): Promise<boolean> {
  try {
    await ensureDatabaseSeeded();
    const deleted = await db
      .delete(atomicViewpoints)
      .where(eq(atomicViewpoints.id, id))
      .returning({ id: atomicViewpoints.id });
    if (deleted.length > 0) invalidatePublicReadCache();
    return deleted.length > 0;
  } catch (error) {
    console.error('deleteViewpoint failed:', error);
    throw new Error('删除观点失败。', { cause: error });
  }
}

export async function saveIngestedContent(params: {
  leaderId: string;
  platform: PlatformType;
  sourceUrl: string;
  title: string | null;
  rawText: string;
  publishedAt: Date;
  sourceDateVerified?: boolean;
  status: 'processed' | 'noise';
  createdByUid: string;
  viewpoints: Array<{
    summary: string;
    evidenceQuote: string;
    evidenceTranslation: string | null;
    videoTimestampSec: number | null;
    screenshotUrl?: string | null;
    sourceCitation?: string | null;
    viewpointType: ViewpointType;
    domainTag: DomainTag;
    timeHorizon: TimeHorizon;
    targetYear: number | null;
    reasoningPremise: string;
    embedding: number[] | null;
  }>;
}): Promise<{ rawContentId: string; viewpoints: ViewpointRecord[] }> {
  try {
    await ensureDatabaseSeeded();

    const saved = await db.transaction(async tx => {
      await tx.execute(sourceIngestionLock);
      const [raw] = await tx
        .insert(rawContents)
        .values({
          leaderId: params.leaderId,
          platform: params.platform,
          sourceUrl: params.sourceUrl,
          title: params.title,
          rawText: params.rawText,
          publishedAt: params.publishedAt,
          status: params.status,
          createdByUid: params.createdByUid,
        })
        .onConflictDoUpdate({
          target: rawContents.sourceUrl,
          set: {
            rawText: sql`case when strpos(${rawContents.rawText}, ${params.rawText}) > 0 then ${rawContents.rawText}
              else concat_ws(E'\n\n', nullif(${rawContents.rawText}, ''), ${params.rawText}::text) end`,
            title: params.title,
            status: params.status,
            publishedAt: params.publishedAt,
          },
        })
        .returning();

      const existing = await tx.select({ quote: atomicViewpoints.evidenceQuote }).from(atomicViewpoints)
        .where(and(eq(atomicViewpoints.rawContentId, raw.id), eq(atomicViewpoints.leaderId, params.leaderId)));
      const normalize = (quote: string) => quote.normalize('NFKC').trim().replace(/\s+/g, ' ');
      const seen = new Set(existing.map(row => normalize(row.quote)));
      const insertedIds: string[] = [];
      for (const vp of params.viewpoints) {
        const key = normalize(vp.evidenceQuote);
        if (seen.has(key)) continue;
        seen.add(key);
        const [inserted] = await tx
          .insert(atomicViewpoints)
          .values({
            leaderId: params.leaderId,
            rawContentId: raw.id,
            summary: vp.summary,
            evidenceQuote: vp.evidenceQuote,
            evidenceTranslation: vp.evidenceTranslation,
            videoTimestampSec: vp.videoTimestampSec,
            screenshotUrl: vp.screenshotUrl ?? null,
            sourceCitation: vp.sourceCitation ?? null,
            viewpointType: vp.viewpointType,
            domainTag: vp.domainTag,
            timeHorizon: vp.timeHorizon,
            targetYear: vp.targetYear,
            reasoningPremise: vp.reasoningPremise,
            embedding: vp.embedding,
            sourceDateVerified: params.sourceDateVerified ?? false,
            publishedAt: params.publishedAt,
          })
          .returning({ id: atomicViewpoints.id });
        insertedIds.push(inserted.id);
      }

      if (insertedIds.length === 0) {
        return { rawContentId: raw.id, viewpoints: [] };
      }

      const rows = await tx
        .select({
          vp: VIEWPOINT_LIST_SELECT,
          leader: LEADER_BRIEF_SELECT,
          raw: RAW_DETAIL_SELECT,
        })
        .from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(inArray(atomicViewpoints.id, insertedIds));

      return {
        rawContentId: raw.id,
        viewpoints: rows.map(toViewpointRecord),
      };
    });
    invalidatePublicReadCache();
    return saved;
  } catch (error) {
    console.error('saveIngestedContent failed:', error);
    throw new Error('入库保存失败，请检查链接是否重复或稍后重试。', { cause: error });
  }
}

export async function getLeaderWithSkill(leaderId: string): Promise<{
  leader: LeaderRecord;
  skill: LeaderSkillConfig;
  viewpoints: ViewpointRecord[];
} | null> {
  try {
    await ensureDatabaseSeeded();
    return await cachedPublicRead(`leader-skill:${leaderId}`, async () => {
      const [[row], viewpoints] = await Promise.all([
        db.select().from(leaders).where(eq(leaders.id, leaderId)).limit(1),
        listViewpoints({ leaderIds: [leaderId] }),
      ]);
      if (!row) return null;

      const skill = row.skillConfig ?? buildDefaultLeaderSkill(row);

      return {
        leader: {
          id: row.id,
          name: row.name,
          nameCn: row.nameCn,
          title: row.title,
          company: row.company,
          category: row.category,
          avatarInitials: row.avatarInitials,
          avatarTone: row.avatarTone,
          avatarUrl: resolveLeaderPortrait(row.name, row.avatarUrl).url,
          xHandle: row.xHandle,
          youtubeKeywords: row.youtubeKeywords ?? [],
          coreValues: (row.coreValues ?? []) as CoreValueItem[],
          skillConfig: skill,
          viewpointCount: viewpoints.length,
          latestPublishedAt: viewpoints.find(v => v.sourceDateVerified)?.publishedAt ?? null,
        },
        skill,
        viewpoints,
      };
    });
  } catch (error) {
    console.error('getLeaderWithSkill failed:', error);
    throw new Error('加载大佬 Skill 配置失败。', { cause: error });
  }
}

export async function updateLeaderSkill(
  leaderId: string,
  skillConfig: LeaderSkillConfig
): Promise<LeaderSkillConfig | null> {
  try {
    await ensureDatabaseSeeded();
    const payload: LeaderSkillConfig = {
      ...skillConfig,
      updatedAt: new Date().toISOString(),
    };
    const [updated] = await db
      .update(leaders)
      .set({ skillConfig: payload })
      .where(eq(leaders.id, leaderId))
      .returning({ skillConfig: leaders.skillConfig });

    if (updated) invalidatePublicReadCache();
    return updated?.skillConfig ?? null;
  } catch (error) {
    console.error('updateLeaderSkill failed:', error);
    throw new Error('保存大佬 Skill 配置失败。', { cause: error });
  }
}

export async function resetLeaderSkill(leaderId: string): Promise<LeaderSkillConfig | null> {
  try {
    await ensureDatabaseSeeded();
    const [row] = await db.select().from(leaders).where(eq(leaders.id, leaderId)).limit(1);
    if (!row) return null;

    const resetSkill: LeaderSkillConfig = {
      ...buildDefaultLeaderSkill(row),
      updatedAt: new Date().toISOString(),
    };
    const [updated] = await db
      .update(leaders)
      .set({ skillConfig: resetSkill })
      .where(eq(leaders.id, leaderId))
      .returning({ skillConfig: leaders.skillConfig });

    if (updated) invalidatePublicReadCache();
    return updated?.skillConfig ?? null;
  } catch (error) {
    console.error('resetLeaderSkill failed:', error);
    throw new Error('重置大佬 Skill 配置失败。', { cause: error });
  }
}

export async function listLeaderChatMessages(
  userUid: string,
  leaderId: string
): Promise<LeaderChatMessageRecord[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(leaderChatMessages)
      .where(
        and(
          eq(leaderChatMessages.userUid, userUid),
          eq(leaderChatMessages.leaderId, leaderId)
        )
      )
      .orderBy(asc(leaderChatMessages.createdAt));

    if (rows.length === 0) return [];

    const vps = await listViewpoints({ leaderIds: [leaderId] });
    const vpById = new Map(vps.map((v) => [v.id, v]));

    return rows.map((r) => {
      const ids = (r.citedViewpointIds ?? []) as string[];
      const citations = ids
        .map((id, idx) => {
          const found = vpById.get(id);
          return found ? { index: idx + 1, viewpoint: found } : null;
        })
        .filter((x): x is { index: number; viewpoint: ViewpointRecord } => x !== null);

      return {
        id: r.id,
        role: r.role as 'user' | 'assistant',
        content: r.content,
        skillName: r.skillName ?? null,
        citations,
        createdAt: r.createdAt.toISOString(),
      };
    });
  } catch (error) {
    console.error('listLeaderChatMessages failed:', error);
    throw new Error('加载对话历史失败。', { cause: error });
  }
}

export async function saveLeaderChatTurn(params: {
  userUid: string;
  leaderId: string;
  userContent: string;
  assistantContent: string;
  skillName: string;
  citedViewpointIds: string[];
}): Promise<void> {
  try {
    const now = new Date();
    const assistantTime = new Date(now.getTime() + 10);
    await db.insert(leaderChatMessages).values([
      {
        userUid: params.userUid,
        leaderId: params.leaderId,
        role: 'user',
        content: params.userContent,
        skillName: params.skillName,
        citedViewpointIds: [],
        createdAt: now,
      },
      {
        userUid: params.userUid,
        leaderId: params.leaderId,
        role: 'assistant',
        content: params.assistantContent,
        skillName: params.skillName,
        citedViewpointIds: params.citedViewpointIds,
        createdAt: assistantTime,
      },
    ]);
  } catch (error) {
    console.error('saveLeaderChatTurn failed:', error);
    throw new Error('保存对话记录失败。', { cause: error });
  }
}

export async function clearLeaderChatMessages(
  userUid: string,
  leaderId: string
): Promise<void> {
  try {
    await db
      .delete(leaderChatMessages)
      .where(
        and(
          eq(leaderChatMessages.userUid, userUid),
          eq(leaderChatMessages.leaderId, leaderId)
        )
      );
  } catch (error) {
    console.error('clearLeaderChatMessages failed:', error);
    throw new Error('清空对话历史失败。', { cause: error });
  }
}

export async function listRoundtableSessions(userUid: string): Promise<RoundtableResponse[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(roundtableSessions)
      .where(eq(roundtableSessions.userUid, userUid))
      .orderBy(desc(roundtableSessions.createdAt))
      .limit(20);
    return rows.map((row) => ({
      ...row.payload,
      id: row.id,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('listRoundtableSessions failed:', error);
    throw new Error('加载圆桌会诊历史失败。', { cause: error });
  }
}

export async function saveRoundtableSession(
  userUid: string,
  session: RoundtableResponse
): Promise<RoundtableResponse> {
  try {
    const [inserted] = await db
      .insert(roundtableSessions)
      .values({
        userUid,
        prompt: session.prompt,
        payload: session,
      })
      .returning();
    return {
      ...session,
      id: inserted.id,
      createdAt: inserted.createdAt.toISOString(),
    };
  } catch (error) {
    console.error('saveRoundtableSession failed:', error);
    throw new Error('保存圆桌会诊记录失败。', { cause: error });
  }
}

export async function deleteRoundtableSession(
  userUid: string,
  sessionId: string
): Promise<boolean> {
  try {
    const deleted = await db
      .delete(roundtableSessions)
      .where(
        and(
          eq(roundtableSessions.id, sessionId),
          eq(roundtableSessions.userUid, userUid)
        )
      )
      .returning({ id: roundtableSessions.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('deleteRoundtableSession failed:', error);
    throw new Error('删除圆桌记录失败。', { cause: error });
  }
}

// ============================================================
// Watchlist & Weekly Consensus-Shift Digest
// ============================================================

export async function getUserWatchlist(userUid: string): Promise<WatchlistConfig> {
  try {
    await ensureDatabaseSeeded();
    const [row] = await db
      .select()
      .from(userWatchlists)
      .where(eq(userWatchlists.userUid, userUid))
      .limit(1);

    if (!row) {
      return { leaderIds: [], domains: [], persisted: true, updatedAt: null };
    }
    return {
      leaderIds: row.leaderIds ?? [],
      domains: (row.domains ?? []) as DomainTag[],
      persisted: true,
      updatedAt: row.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error('getUserWatchlist failed:', error);
    throw new Error('加载我的关注配置失败。', { cause: error });
  }
}

export async function saveUserWatchlist(
  userUid: string,
  input: { leaderIds: string[]; domains: DomainTag[] }
): Promise<WatchlistConfig> {
  try {
    await ensureDatabaseSeeded();
    const now = new Date();
    const [saved] = await db
      .insert(userWatchlists)
      .values({
        userUid,
        leaderIds: input.leaderIds,
        domains: input.domains,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userWatchlists.userUid,
        set: {
          leaderIds: input.leaderIds,
          domains: input.domains,
          updatedAt: now,
        },
      })
      .returning();

    return {
      leaderIds: saved.leaderIds ?? [],
      domains: (saved.domains ?? []) as DomainTag[],
      persisted: true,
      updatedAt: saved.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error('saveUserWatchlist failed:', error);
    throw new Error('保存我的关注配置失败。', { cause: error });
  }
}

export async function buildWeeklyDigest(params: {
  leaderIds?: string[];
  domains?: DomainTag[];
  archiveOffset?: number;
  archiveLimit?: number;
  archiveAsOf?: string;
}): Promise<WeeklyDigestResponse> {
  try {
    await ensureDatabaseSeeded();
    const cacheKey = `digest:${JSON.stringify({
      leaderIds: params.leaderIds?.length ? [...params.leaderIds].sort() : null,
      domains: params.domains?.length ? [...params.domains].sort() : null,
      archiveOffset: params.archiveOffset ?? 0,
      archiveLimit: params.archiveLimit ?? null,
      archiveAsOf: params.archiveAsOf ?? publicationDate(new Date()),
    })}`;
    return await cachedPublicRead(cacheKey, async () => {
    const allVps = await listViewpoints({});
    const leaderSet =
      params.leaderIds && params.leaderIds.length > 0 ? new Set(params.leaderIds) : null;
    const domainSet =
      params.domains && params.domains.length > 0 ? new Set(params.domains) : null;

    const scopedVps = allVps.filter((v) => {
      if (leaderSet && domainSet) {
        return leaderSet.has(v.leaderId) || domainSet.has(v.domainTag);
      }
      if (leaderSet) return leaderSet.has(v.leaderId);
      if (domainSet) return domainSet.has(v.domainTag);
      return true;
    });

    const now = params.archiveAsOf ? new Date(Math.min(Date.now(), Date.parse(params.archiveAsOf))) : new Date();
    const { start, timeZone } = publicationWindow(7, now);
    const windowStart = start.toISOString();
    const generatedAt = now.toISOString();
    const inWindow = (date: string) => date >= windowStart && date <= generatedAt;
    const recentVps = scopedVps.filter(v => v.sourceDateVerified && inWindow(v.publishedAt));
    const backfilled = scopedVps.filter(v => v.sourceDateVerified && v.publishedAt < windowStart && inWindow(v.createdAt))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
    const effectiveVps = scopedVps.filter(v => v.sourceDateVerified && v.publishedAt <= generatedAt);

    // Compare statements from the same person and domain across calendar years.
    const grouped = new Map<string, ViewpointRecord[]>();
    for (const v of effectiveVps) {
      const key = `${v.leaderId}::${v.domainTag}`;
      const list = grouped.get(key) ?? [];
      list.push(v);
      grouped.set(key, list);
    }

    const attitudeShifts: WeeklyDigestResponse['attitudeShifts'] = [];
    for (const [, vps] of grouped.entries()) {
      const sortedAsc = [...vps].sort(
        (a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
      );
      const earliest = sortedAsc[0];
      const latest = sortedAsc[sortedAsc.length - 1];
      const earlierYear = Number(earliest.sourcePublishedDate?.slice(0, 4));
      const laterYear = Number(latest.sourcePublishedDate?.slice(0, 4));
      if (laterYear > earlierYear && inWindow(latest.publishedAt)) {
        attitudeShifts.push({
          leaderId: latest.leaderId,
          leaderName: latest.leader.name,
          domainTag: latest.domainTag,
          earlierYear,
          laterYear,
          earlierViewpointId: earliest.id,
          earlierSummary: earliest.summary,
          laterSummary: latest.summary,
          shiftAnalysis: `${earlierYear} 年与 ${laterYear} 年同赛道发言对照`,
          viewpointId: latest.id,
        });
      }
    }
    attitudeShifts.sort((a, b) => b.laterYear - a.laterYear);

    // Group recent statements by domain and use one evidence link per speaker.

    const byDomain = new Map<DomainTag, ViewpointRecord[]>();
    for (const v of recentVps) {
      const arr = byDomain.get(v.domainTag) ?? [];
      arr.push(v);
      byDomain.set(v.domainTag, arr);
    }

    const convergenceSignals: WeeklyDigestResponse['convergenceSignals'] = [];
    for (const [domain, vps] of byDomain.entries()) {
      const speakerExamples = new Map<string, ViewpointRecord>();
      for (const viewpoint of vps) {
        if (!speakerExamples.has(viewpoint.leaderId)) speakerExamples.set(viewpoint.leaderId, viewpoint);
      }
      if (speakerExamples.size < 2) continue;

      const examples = [...speakerExamples.values()];
      convergenceSignals.push({
        domainTag: domain,
        signalTitle: `${domain} · ${examples.length} 位人物发言`,
        detail: `本周共收录该赛道 ${vps.length} 条公开观点。`,
        leaders: examples.map(viewpoint => viewpoint.leader.name),
        viewpointIds: examples.slice(0, 4).map(viewpoint => viewpoint.id),
      });
    }
    convergenceSignals.sort((a, b) => b.leaders.length - a.leaders.length);

    const scopeParts: string[] = [];
    if (leaderSet) scopeParts.push(`已关注 ${leaderSet.size} 位大佬`);
    if (domainSet) scopeParts.push(`已关注 ${Array.from(domainSet).join(' / ')}`);
    const scopeSummary =
      scopeParts.length > 0 ? scopeParts.join(' · ') : '全部人物与赛道';

    return {
      generatedAt,
      windowStart,
      timeZone,
      backfilled: backfilled.slice(params.archiveOffset ?? 0, params.archiveLimit === undefined
        ? undefined : (params.archiveOffset ?? 0) + params.archiveLimit),
      backfilledTotal: backfilled.length,
      basicSummary: [
        `本周收录 ${recentVps.length} 条公开发言，另外补录 ${backfilled.length} 条历史材料。`,
        ...recentVps.slice(0, 3).map(viewpoint => `${viewpoint.leader.nameCn || viewpoint.leader.name} · ${viewpoint.summary}`),
      ].join('\n'),
      aiAvailable: false,
      scopeSummary,
      headline:
        convergenceSignals[0]?.signalTitle ??
        (recentVps.length ? `本期有 ${recentVps.length} 条发言` : '本期关注范围内没有新发言'),
      attitudeShifts: attitudeShifts.slice(0, 4),
      convergenceSignals: convergenceSignals.slice(0, 4),
      watchlistHighlights: recentVps,
      aiExecutiveSummary: null,
    };
    });
  } catch (error) {
    console.error('buildWeeklyDigest failed:', error);
    throw new Error('生成本周公开发言简报失败。', { cause: error });
  }
}

// ============================================================
// Personal Research Thesis Notebooks CRUD
// ============================================================

export async function listUserNotebooks(userUid: string): Promise<ResearchNotebookRecord[]> {
  try {
    await ensureDatabaseSeeded();
    const notebooks = await db
      .select()
      .from(researchNotebooks)
      .where(eq(researchNotebooks.userUid, userUid))
      .orderBy(desc(researchNotebooks.updatedAt));

    if (notebooks.length === 0) return [];

    const notebookIds = notebooks.map((n) => n.id);
    const items = await db
      .select()
      .from(notebookItems)
      .where(inArray(notebookItems.notebookId, notebookIds))
      .orderBy(desc(notebookItems.createdAt));

    const vpIds = Array.from(
      new Set(items.map((i) => i.viewpointId).filter((x): x is string => Boolean(x)))
    );
    const vpMap = new Map<string, ViewpointRecord>();
    if (vpIds.length > 0) {
      const vpRows = await db
        .select({
          vp: VIEWPOINT_LIST_SELECT,
          leader: LEADER_BRIEF_SELECT,
          raw: RAW_BRIEF_SELECT,
        })
        .from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(inArray(atomicViewpoints.id, vpIds));
      for (const r of vpRows) {
        vpMap.set(r.vp.id, toViewpointRecord(r));
      }
    }

    const itemsByNotebook = new Map<string, NotebookItemRecord[]>();
    for (const item of items) {
      const arr = itemsByNotebook.get(item.notebookId) ?? [];
      arr.push({
        id: item.id,
        notebookId: item.notebookId,
        itemType: item.itemType as NotebookItemType,
        viewpointId: item.viewpointId,
        title: item.title,
        excerpt: item.excerpt,
        personalNote: item.personalNote,
        metadata: (item.metadata ?? {}) as Record<string, unknown>,
        createdAt: item.createdAt.toISOString(),
        viewpoint: item.viewpointId ? vpMap.get(item.viewpointId) ?? null : null,
      });
      itemsByNotebook.set(item.notebookId, arr);
    }

    return notebooks.map((n) => ({
      id: n.id,
      title: n.title,
      tracking: n.tracking,
      readIds: n.readIds,
      thesisSummary: n.thesisSummary,
      domainTag: n.domainTag as DomainTag,
      createdAt: n.createdAt.toISOString(),
      updatedAt: n.updatedAt.toISOString(),
      items: itemsByNotebook.get(n.id) ?? [],
    }));
  } catch (error) {
    console.error('listUserNotebooks failed:', error);
    throw new Error('加载个人研报本失败。', { cause: error });
  }
}

export async function importGuestWorkspace(userUid: string, deviceId: string, books: Array<{
  id: string; title: string; thesisSummary?: string | null; domainTag?: DomainTag;
  tracking?: ResearchNotebookRecord['tracking']; readIds?: string[];
  items: Array<Pick<NotebookItemRecord, 'id' | 'title' | 'excerpt' | 'itemType'> & Partial<Pick<NotebookItemRecord,'metadata'|'viewpointId'|'personalNote'>>>;
}>, watchlist: {leaderIds: string[]; domains: DomainTag[]}) {
  await ensureDatabaseSeeded();
  await db.transaction(async tx => {
    for (const book of books) {
      const key = JSON.stringify([userUid, deviceId, book.id]);
      const [notebook] = await tx.insert(researchNotebooks).values({
        userUid, guestImportKey:key, title:book.title, domainTag:book.domainTag, thesisSummary:book.thesisSummary,
        tracking:book.tracking, readIds:book.readIds,
      }).onConflictDoUpdate({target:researchNotebooks.guestImportKey, set:{guestImportKey:key}})
        .returning({id:researchNotebooks.id});
      const sourceIds = book.items.flatMap(item => item.viewpointId ? [item.viewpointId] : []);
      const valid = new Set(sourceIds.length ? (await tx.select({id:atomicViewpoints.id}).from(atomicViewpoints)
        .where(inArray(atomicViewpoints.id,sourceIds))).map(v=>v.id) : []);
      if (book.items.length) {
        const rows = book.items.map(item => ({
          notebookId: notebook.id,
          userUid,
          guestImportKey: JSON.stringify([userUid, deviceId, book.id, item.id]),
          itemType: item.itemType,
          title: item.title,
          excerpt: item.excerpt,
          personalNote: item.personalNote,
          viewpointId: item.viewpointId && valid.has(item.viewpointId) ? item.viewpointId : null,
          metadata: item.metadata,
        }));
        for (let i = 0; i < rows.length; i += 250) {
          await tx.insert(notebookItems).values(rows.slice(i, i + 250)).onConflictDoNothing({ target: notebookItems.guestImportKey });
        }
      }
    }
    await tx.insert(userWatchlists).values({userUid, ...watchlist}).onConflictDoUpdate({
      target:userWatchlists.userUid,
      set:{updatedAt:new Date(), leaderIds:sql`ARRAY(SELECT DISTINCT unnest(coalesce(${userWatchlists.leaderIds}, ARRAY[]::text[]) || excluded.leader_ids))`,
        domains:sql`ARRAY(SELECT DISTINCT unnest(coalesce(${userWatchlists.domains}, ARRAY[]::text[]) || excluded.domains))`},
    });
  });
}

export async function createUserNotebook(
  userUid: string,
  input: { title: string; thesisSummary?: string | null; domainTag?: DomainTag }
): Promise<ResearchNotebookRecord> {
  try {
    await ensureDatabaseSeeded();
    const [created] = await db
      .insert(researchNotebooks)
      .values({
        userUid,
        title: input.title.trim(),
        thesisSummary: input.thesisSummary?.trim() || null,
        domainTag: input.domainTag ?? 'AI与世界模型',
      })
      .returning();

    return {
      id: created.id,
      title: created.title,
      thesisSummary: created.thesisSummary,
      domainTag: created.domainTag as DomainTag,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
      items: [],
    };
  } catch (error) {
    console.error('createUserNotebook failed:', error);
    throw new Error('创建研报本失败。', { cause: error });
  }
}

export async function updateUserNotebook(
  userUid: string,
  notebookId: string,
  patch: { title?: string; thesisSummary?: string | null; domainTag?: DomainTag; tracking?: ResearchNotebookRecord['tracking']; markReadId?: string }
): Promise<boolean> {
  try {
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.title !== undefined) updateData.title = patch.title.trim();
    if (patch.thesisSummary !== undefined)
      updateData.thesisSummary = patch.thesisSummary?.trim() || null;
    if (patch.domainTag !== undefined) updateData.domainTag = patch.domainTag;
    if (patch.tracking !== undefined) updateData.tracking = patch.tracking;
    if (patch.markReadId) updateData.readIds = sql`array_append(array_remove(coalesce(${researchNotebooks.readIds}, ARRAY[]::text[]), ${patch.markReadId}::text), ${patch.markReadId}::text)`;

    const updated = await db
      .update(researchNotebooks)
      .set(updateData)
      .where(and(eq(researchNotebooks.id, notebookId), eq(researchNotebooks.userUid, userUid)))
      .returning({ id: researchNotebooks.id });
    return updated.length > 0;
  } catch (error) {
    console.error('updateUserNotebook failed:', error);
    throw new Error('更新研报本失败。', { cause: error });
  }
}

export async function deleteUserNotebook(userUid: string, notebookId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(researchNotebooks)
      .where(and(eq(researchNotebooks.id, notebookId), eq(researchNotebooks.userUid, userUid)))
      .returning({ id: researchNotebooks.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('deleteUserNotebook failed:', error);
    throw new Error('删除研报本失败。', { cause: error });
  }
}

export async function addNotebookItem(
  userUid: string,
  notebookId: string,
  input: {
    itemType: NotebookItemType;
    viewpointId?: string | null;
    title: string;
    excerpt: string;
    personalNote?: string | null;
    metadata?: Record<string, unknown>;
  }
): Promise<NotebookItemRecord | null> {
  try {
    const inserted = await db.transaction(async tx => {
      const [nb] = await tx
        .select({ id: researchNotebooks.id })
        .from(researchNotebooks)
        .where(and(eq(researchNotebooks.id, notebookId), eq(researchNotebooks.userUid, userUid)))
        .limit(1);
      if (!nb) return null;

      const [row] = await tx
        .insert(notebookItems)
        .values({
          notebookId,
          userUid,
          itemType: input.itemType,
          viewpointId: input.viewpointId ?? null,
          title: input.title.trim(),
          excerpt: input.excerpt.trim(),
          personalNote: input.personalNote?.trim() || null,
          metadata: input.metadata ?? {},
        })
        .returning();

      await tx
        .update(researchNotebooks)
        .set({ updatedAt: new Date() })
        .where(eq(researchNotebooks.id, notebookId));

      return row;
    });
    if (!inserted) return null;

    let viewpoint: ViewpointRecord | null = null;
    if (inserted.viewpointId) {
      const vpRows = await db
        .select({
          vp: VIEWPOINT_LIST_SELECT,
          leader: LEADER_BRIEF_SELECT,
          raw: RAW_BRIEF_SELECT,
        })
        .from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(eq(atomicViewpoints.id, inserted.viewpointId))
        .limit(1);
      if (vpRows[0]) viewpoint = toViewpointRecord(vpRows[0]);
    }

    return {
      id: inserted.id,
      notebookId: inserted.notebookId,
      itemType: inserted.itemType as NotebookItemType,
      viewpointId: inserted.viewpointId,
      title: inserted.title,
      excerpt: inserted.excerpt,
      personalNote: inserted.personalNote,
      metadata: (inserted.metadata ?? {}) as Record<string, unknown>,
      createdAt: inserted.createdAt.toISOString(),
      viewpoint,
    };
  } catch (error) {
    console.error('addNotebookItem failed:', error);
    throw new Error('收藏条目到研报本失败。', { cause: error });
  }
}

export async function updateNotebookItemNote(
  userUid: string,
  itemId: string,
  personalNote: string | null
): Promise<boolean> {
  try {
    const updated = await db
      .update(notebookItems)
      .set({ personalNote: personalNote?.trim() || null })
      .where(and(eq(notebookItems.id, itemId), eq(notebookItems.userUid, userUid)))
      .returning({ id: notebookItems.id });
    return updated.length > 0;
  } catch (error) {
    console.error('updateNotebookItemNote failed:', error);
    throw new Error('更新笔记失败。', { cause: error });
  }
}

export async function deleteNotebookItem(userUid: string, itemId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(notebookItems)
      .where(and(eq(notebookItems.id, itemId), eq(notebookItems.userUid, userUid)))
      .returning({ id: notebookItems.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('deleteNotebookItem failed:', error);
    throw new Error('移除研报条目失败。', { cause: error });
  }
}

// ============================================================
// Paper-to-Product Bridge Queries
// ============================================================

export async function listPaperProductBridges(filters?: {
  domainTag?: string | null;
  stage?: string | null;
}): Promise<PaperProductBridgeRecord[]> {
  try {
    await ensureDatabaseSeeded();
    const cacheKey = `bridges:${filters?.domainTag ?? 'all'}:${filters?.stage ?? 'all'}`;
    return await cachedPublicRead(cacheKey, async () => {
      const conditions = [];
      if (filters?.domainTag && filters.domainTag !== 'all') {
        conditions.push(eq(paperProductBridges.domainTag, filters.domainTag));
      }
      if (filters?.stage && filters.stage !== 'all') {
        conditions.push(eq(paperProductBridges.stage, filters.stage));
      }

      const rows = await db
        .select()
        .from(paperProductBridges)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(asc(paperProductBridges.estimatedLagMonths));

      if (rows.length === 0) return [];

      const neededVpIds = new Set<string>();
      for (const r of rows) {
        neededVpIds.add(r.paperViewpointId);
        for (const id of r.industryViewpointIds ?? []) {
          neededVpIds.add(id);
        }
      }

      const vpRows = await db
        .select({
          vp: VIEWPOINT_LIST_SELECT,
          leader: LEADER_BRIEF_SELECT,
          raw: RAW_BRIEF_SELECT,
        })
        .from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(inArray(atomicViewpoints.id, Array.from(neededVpIds)));

      const vpById = new Map(vpRows.map((r) => [r.vp.id, toViewpointRecord(r)]));

      return rows
        .map((r) => {
          const paperVp = vpById.get(r.paperViewpointId);
          if (!paperVp) return null;
          const industryVps = (r.industryViewpointIds ?? [])
            .map((id) => vpById.get(id))
            .filter((x): x is ViewpointRecord => Boolean(x));

          return {
            id: r.id,
            themeTitle: r.themeTitle,
            domainTag: r.domainTag as DomainTag,
            stage: r.stage as BridgeStage,
            estimatedLagMonths: r.estimatedLagMonths,
            translationMechanism: r.translationMechanism,
            commercialSignal: r.commercialSignal,
            paperViewpoint: paperVp,
            industryViewpoints: industryVps,
          };
        })
        .filter((x): x is PaperProductBridgeRecord => x !== null);
    });
  } catch (error) {
    console.error('listPaperProductBridges failed:', error);
    throw new Error('加载科研→产业联动追踪失败。', { cause: error });
  }
}

// ============================================================
// Daily 3-Minute Briefing & Historical Snapshot Storage
// ============================================================

const DAILY_BRIEFING_KEY_PREFIX = 'daily_briefing:';
const SKEPTICAL_STANCE_RE =
  /泡沫|过热|不可能|难以|炒作|悲观|夸大|误判|瓶颈|撞墙|放缓|不会|推迟|延后|谨慎|bubble|hype|unlikely|impossible|overrated|wall|bottleneck|cautious|slowdown|won't|not\s+ready|years\s+away/i;
const BULLISH_STANCE_RE =
  /爆发|指数|全面|超越|实现|普及|翻倍|十倍|万亿|突破|很快|即将|两年内|三年内|必然|breakthrough|exponential|trillion|surpass|achieve|ubiquitous|rapid|soon|inevitable|10x|within\s+(?:a|one|two|three)\s+year/i;

function shiftCalendarDay(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().slice(0, 10);
}

function diffCalendarDays(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((toMs - fromMs) / 86_400_000);
}

function effectiveDateKey(vp: ViewpointRecord): string {
  return vp.sourcePublishedDate || publicationDate(new Date(vp.publishedAt));
}

export async function getSavedDailyBriefingSnapshot(
  date: string
): Promise<DailyBriefingAiSnapshot | null> {
  try {
    await ensureDatabaseSeeded();
    const [row] = await db
      .select({ value: systemSettings.value })
      .from(systemSettings)
      .where(eq(systemSettings.key, `${DAILY_BRIEFING_KEY_PREFIX}${date}`))
      .limit(1);
    if (!row?.value) return null;
    const parsed = JSON.parse(row.value) as Partial<DailyBriefingAiSnapshot>;
    if (!parsed.headline || !Array.isArray(parsed.bullets)) return null;
    return {
      date: parsed.date || date,
      headline: parsed.headline,
      bullets: parsed.bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0),
      watchItem: typeof parsed.watchItem === 'string' ? parsed.watchItem : '',
      generatedAt: parsed.generatedAt || new Date().toISOString(),
      sourceCount: typeof parsed.sourceCount === 'number' ? parsed.sourceCount : 0,
    };
  } catch (error) {
    console.warn('getSavedDailyBriefingSnapshot failed:', error);
    return null;
  }
}

export async function saveDailyBriefingSnapshot(
  snapshot: DailyBriefingAiSnapshot
): Promise<void> {
  try {
    await ensureDatabaseSeeded();
    const key = `${DAILY_BRIEFING_KEY_PREFIX}${snapshot.date}`;
    const value = JSON.stringify(snapshot);
    await db
      .insert(systemSettings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value, updatedAt: new Date() },
      });
    invalidatePublicReadCache();
  } catch (error) {
    console.error('saveDailyBriefingSnapshot failed:', error);
    throw new Error('保存每日早报快照失败。', { cause: error });
  }
}

export async function listSavedDailyBriefingDates(limit = 14): Promise<string[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = await db
      .select({ key: systemSettings.key })
      .from(systemSettings)
      .where(like(systemSettings.key, `${DAILY_BRIEFING_KEY_PREFIX}%`))
      .orderBy(desc(systemSettings.key))
      .limit(limit);
    return rows
      .map((r) => r.key.slice(DAILY_BRIEFING_KEY_PREFIX.length))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
  } catch {
    return [];
  }
}

function detectConflictPairs(vps: ViewpointRecord[], maxPairs = 4): DailyConflictPair[] {
  const byDomain = new Map<DomainTag, ViewpointRecord[]>();
  for (const vp of vps) {
    const arr = byDomain.get(vp.domainTag) ?? [];
    arr.push(vp);
    byDomain.set(vp.domainTag, arr);
  }

  const scoredPairs: Array<{ score: number; pair: DailyConflictPair }> = [];

  for (const [domain, list] of byDomain.entries()) {
    // Keep up to 1 most informative recent viewpoint per leader in this domain
    const perLeader = new Map<string, ViewpointRecord>();
    for (const vp of list) {
      const existing = perLeader.get(vp.leaderId);
      if (!existing) {
        perLeader.set(vp.leaderId, vp);
      } else if (vp.viewpointType === 'prediction' && existing.viewpointType !== 'prediction') {
        perLeader.set(vp.leaderId, vp);
      }
    }
    const candidates = Array.from(perLeader.values()).slice(0, 14);
    if (candidates.length < 2) continue;

    let bestForDomain: { score: number; pair: DailyConflictPair } | null = null;

    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        const a = candidates[i];
        const b = candidates[j];
        const textA = `${a.summary} ${a.evidenceQuote} ${a.reasoningPremise ?? ''}`;
        const textB = `${b.summary} ${b.evidenceQuote} ${b.reasoningPremise ?? ''}`;
        const aSkeptical = SKEPTICAL_STANCE_RE.test(textA);
        const aBullish = BULLISH_STANCE_RE.test(textA);
        const bSkeptical = SKEPTICAL_STANCE_RE.test(textB);
        const bBullish = BULLISH_STANCE_RE.test(textB);

        const yearA = a.targetYear && a.targetYear >= 2024 && a.targetYear <= 2050 ? a.targetYear : null;
        const yearB = b.targetYear && b.targetYear >= 2024 && b.targetYear <= 2050 ? b.targetYear : null;
        const yearGap = yearA && yearB ? Math.abs(yearA - yearB) : 0;

        let score = 0;
        let reason = '';
        let topicLabel = `${domain}路线分歧`;

        if (yearGap >= 3) {
          score += 50 + Math.min(yearGap * 4, 24);
          reason = `预测时间线相差 ${yearGap} 年（${yearA} vs ${yearB}）`;
          topicLabel = `${domain}时间线分歧`;
        }

        const polarityOpposite =
          (aSkeptical && bBullish && !aBullish) || (bSkeptical && aBullish && !bBullish);
        if (polarityOpposite) {
          score += 45;
          if (!reason) {
            reason = '乐观加速派与审慎约束派直接对立';
            topicLabel = `${domain}立场对撞`;
          } else {
            reason += ' · 立场一激进一审慎';
          }
        }

        if (score === 0) continue;

        // Boost fresher viewpoints
        const recencyA = effectiveDateKey(a);
        const recencyB = effectiveDateKey(b);
        if (recencyA >= '2026-01-01' || recencyB >= '2026-01-01') score += 12;
        if (a.viewpointType === 'prediction' && b.viewpointType === 'prediction') score += 8;

        if (!bestForDomain || score > bestForDomain.score) {
          bestForDomain = {
            score,
            pair: {
              id: `${domain}::${a.id}::${b.id}`,
              domainTag: domain,
              topicLabel,
              reason,
              leaderA: a,
              leaderB: b,
            },
          };
        }
      }
    }

    if (bestForDomain) {
      scoredPairs.push(bestForDomain);
    }
  }

  scoredPairs.sort((a, b) => b.score - a.score);
  return scoredPairs.slice(0, maxPairs).map((x) => x.pair);
}

async function dailyBriefingCrawlSummary(date: string): Promise<DailyBriefingResponse['crawlSummary']> {
  const { start, end } = beijingDayBounds(date);
  try {
    const [[configRow], scheduledRuns, [latestPublication]] = await Promise.all([
      db.select({ value: systemSettings.value }).from(systemSettings)
        .where(eq(systemSettings.key, 'auto_crawl_config')).limit(1),
      db.select({
        status: autoCrawlRuns.status,
        itemsPublished: autoCrawlRuns.itemsPublished,
        leadersFailed: autoCrawlRuns.leadersFailed,
        startedAt: autoCrawlRuns.startedAt,
        finishedAt: autoCrawlRuns.finishedAt,
        errorMessage: autoCrawlRuns.errorMessage,
        retryOfRunId: autoCrawlRuns.retryOfRunId,
      }).from(autoCrawlRuns).where(and(
        eq(autoCrawlRuns.trigger, 'scheduled'),
        gte(autoCrawlRuns.startedAt, start), lt(autoCrawlRuns.startedAt, end),
      )).orderBy(desc(autoCrawlRuns.startedAt), desc(autoCrawlRuns.id)),
      // Use the recorded publication time, not when the crawl happened to finish.
      db.select({ publishedAt: autoCrawlCandidates.reviewedAt }).from(autoCrawlCandidates).where(and(
        eq(autoCrawlCandidates.status, 'auto_published'), lt(autoCrawlCandidates.reviewedAt, end),
      )).orderBy(desc(autoCrawlCandidates.reviewedAt)).limit(1),
    ]);
    const config = configRow ? JSON.parse(configRow.value) as { enabled?: unknown; scheduleHourUtc8?: unknown } : {};
    const hour = config.scheduleHourUtc8;
    const [latest] = scheduledRuns;
    return {
      enabled: config.enabled !== false,
      scheduleHourUtc8: typeof hour === 'number' && Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : 8,
      scheduledRun: latest ? { status: latest.status, itemsPublished: latest.itemsPublished, leadersFailed: latest.leadersFailed } : null,
      scheduledPublishedTotal: scheduledRuns.reduce((total, run) => total + run.itemsPublished, 0),
      retryState: scheduledRetryState(latest ?? null),
      lastPublishedAt: latestPublication?.publishedAt?.toISOString() ?? null,
    };
  } catch {
    return null; // A read failure is not evidence that there was no run.
  }
}

export async function buildDailyBriefing(params: {
  date?: string;
  since?: string;
  includeRecentUnread?: boolean;
  leaderIds?: string[];
  domains?: DomainTag[];
}): Promise<DailyBriefingResponse> {
  try {
    await ensureDatabaseSeeded();
    const today = publicationDate(new Date());
    const { start } = beijingDayBounds(params.date ?? today);
    const targetDate = params.date && Number.isFinite(start.getTime()) && params.date <= today && publicationDate(start) === params.date
      ? params.date : today;

    const leaderIdsSorted = params.leaderIds?.length ? [...params.leaderIds].sort() : null;
    const domainsSorted = params.domains?.length ? [...params.domains].sort() : null;
    const isDefaultScope = !leaderIdsSorted && !domainsSorted;

    const cacheKey = `daily-briefing:${targetDate}:${JSON.stringify({
      l: leaderIdsSorted,
      d: domainsSorted,
    })}`;

    const core = await cachedPublicRead(cacheKey, async () => {
      // An existing viewpoints cache hit keeps its own cutoff; this response cannot
      // acknowledge a newer time range than the viewpoint list actually read.
      const [{ viewpoints: allVps, readStartedAt: generatedAt }, bridges, savedSnapshot, savedDates, crawlSummary, recordedDay] = await Promise.all([
        readViewpoints({}),
        listPaperProductBridges({}),
        isDefaultScope ? getSavedDailyBriefingSnapshot(targetDate) : Promise.resolve(null),
        listSavedDailyBriefingDates(10),
        dailyBriefingCrawlSummary(targetDate),
        readViewpoints({ dateBasis: 'recorded', day: targetDate }, { limit: 20, offset: 0 }),
      ]);

      const leaderSet = leaderIdsSorted ? new Set(leaderIdsSorted) : null;
      const domainSet = domainsSorted ? new Set(domainsSorted) : null;

      const scopedVps = allVps.filter((v) => {
        if (leaderSet && domainSet) {
          return leaderSet.has(v.leaderId) || domainSet.has(v.domainTag);
        }
        if (leaderSet) return leaderSet.has(v.leaderId);
        if (domainSet) return domainSet.has(v.domainTag);
        return true;
      });

      const verifiedAsOf = scopedVps.filter(
        (v) => v.sourceDateVerified && effectiveDateKey(v) <= targetDate
      );

      const twoDayStart = shiftCalendarDay(targetDate, -1);
      const fourDayStart = shiftCalendarDay(targetDate, -3);
      const cutoff7d = shiftCalendarDay(targetDate, -6);
      const cutoffPrev7dStart = shiftCalendarDay(targetDate, -13);
      const cutoffPrev7dEnd = shiftCalendarDay(targetDate, -7);
      const cutoff30d = shiftCalendarDay(targetDate, -29);

      const twoDayItems = verifiedAsOf.filter((v) => effectiveDateKey(v) >= twoDayStart);
      // Keep the legacy field names for existing API clients. These are inclusive Beijing dates.
      const recent24hCount = twoDayItems.length;
      const recent72hCount = verifiedAsOf.filter((v) => effectiveDateKey(v) >= fourDayStart).length;
      const recentHighlights = twoDayItems.slice(0, 12);

      // Forecast verification calendar
      const timeline = buildForecastTimeline(scopedVps, targetDate);
      const isFinalOutcome = (label?: string) =>
        Boolean(settledForecastOutcome(label));

      const window1m = timeline.windows[0]?.entries ?? [];
      const upcoming30dAll: DailyForecastDeadlineItem[] = window1m
        .filter((e) => Boolean(e.target) && !isFinalOutcome(e.progress?.label))
        .map((e) => ({
          viewpoint: e.viewpoint,
          targetLabel: e.target!.label,
          endsOn: e.target!.endsOn,
          daysRemaining: diffCalendarDays(targetDate, e.target!.endsOn),
          claimType: e.claimType,
          scope: e.scope,
        }))
        .sort((a, b) => a.daysRemaining - b.daysRemaining);

      const overdueUnverifiedAll: DailyForecastDeadlineItem[] = timeline.expired
        .filter((e) => Boolean(e.target) && !isFinalOutcome(e.progress?.label))
        .map((e) => ({
          viewpoint: e.viewpoint,
          targetLabel: e.target!.label,
          endsOn: e.target!.endsOn,
          daysRemaining: diffCalendarDays(targetDate, e.target!.endsOn),
          claimType: e.claimType,
          scope: e.scope,
        }))
        .sort((a, b) => b.endsOn.localeCompare(a.endsOn));

      const verifiedEntries = [
        ...timeline.expired,
        ...timeline.windows.flatMap((w) => w.entries),
        ...timeline.beyond,
        ...timeline.undated,
      ]
        .filter((e) => Boolean(e.progress) && isFinalOutcome(e.progress?.label))
        .sort((a, b) => b.progress!.date.localeCompare(a.progress!.date))
        .slice(0, 6)
        .map((e) => ({
          viewpoint: e.viewpoint,
          label: e.progress!.label,
          date: e.progress!.date,
          note: e.progress!.note,
          url: e.progress!.url,
        }));

      // Conflict radar across same-domain leaders
      const conflictRadar = detectConflictPairs(verifiedAsOf, 4);

      // Cross-year stance shifts for the same leader & domain
      const groupedByLeaderDomain = new Map<string, ViewpointRecord[]>();
      for (const v of verifiedAsOf) {
        const key = `${v.leaderId}::${v.domainTag}`;
        const arr = groupedByLeaderDomain.get(key) ?? [];
        arr.push(v);
        groupedByLeaderDomain.set(key, arr);
      }
      const stanceShifts: WeeklyDigestResponse['attitudeShifts'] = [];
      for (const [, list] of groupedByLeaderDomain.entries()) {
        if (list.length < 2) continue;
        const sortedAsc = [...list].sort((a, b) =>
          effectiveDateKey(a).localeCompare(effectiveDateKey(b))
        );
        const earliest = sortedAsc[0];
        const latest = sortedAsc[sortedAsc.length - 1];
        const earlierYear = Number(effectiveDateKey(earliest).slice(0, 4));
        const laterYear = Number(effectiveDateKey(latest).slice(0, 4));
        if (laterYear > earlierYear && latest.summary !== earliest.summary) {
          stanceShifts.push({
            leaderId: latest.leaderId,
            leaderName: latest.leader.nameCn
              ? `${latest.leader.nameCn} · ${latest.leader.name}`
              : latest.leader.name,
            domainTag: latest.domainTag,
            earlierYear,
            laterYear,
            earlierViewpointId: earliest.id,
            earlierSummary: earliest.summary,
            laterSummary: latest.summary,
            shiftAnalysis: `${earlierYear} → ${laterYear} 跨年同赛道发言对照`,
            viewpointId: latest.id,
          });
        }
      }
      stanceShifts.sort((a, b) => b.laterYear - a.laterYear || a.earlierYear - b.earlierYear);

      // Domain heat index (7d vs previous 7d + 30d baseline)
      const domainHeat: DomainHeatItem[] = DOMAIN_TAGS.map((tag) => {
        const inDomain = verifiedAsOf.filter((v) => v.domainTag === tag);
        const in7d = inDomain.filter((v) => effectiveDateKey(v) >= cutoff7d);
        const inPrev7d = inDomain.filter((v) => {
          const d = effectiveDateKey(v);
          return d >= cutoffPrev7dStart && d <= cutoffPrev7dEnd;
        });
        const in30d = inDomain.filter((v) => effectiveDateKey(v) >= cutoff30d);
        const leaderIds7d = new Set(in7d.map((v) => v.leaderId));
        const nameSource = in7d.length > 0 ? in7d : in30d;
        const uniqueNames: string[] = [];
        for (const vp of nameSource) {
          const display = vp.leader.nameCn || vp.leader.name;
          if (!uniqueNames.includes(display)) uniqueNames.push(display);
          if (uniqueNames.length >= 4) break;
        }
        const delta7d = in7d.length - inPrev7d.length;
        let status: DomainHeatItem['status'] = 'steady';
        if (in7d.length >= 3 || (leaderIds7d.size >= 2 && delta7d > 0) || (in7d.length >= 2 && delta7d >= 2)) {
          status = 'heating';
        } else if (delta7d < 0 && in7d.length === 0 && inPrev7d.length >= 2) {
          status = 'cooling';
        }

        return {
          domainTag: tag,
          mentions7d: in7d.length,
          mentionsPrev7d: inPrev7d.length,
          delta7d,
          mentions30d: in30d.length,
          uniqueLeaders7d: leaderIds7d.size,
          leaderNames: uniqueNames,
          status,
          latestViewpointId: inDomain[0]?.id ?? null,
        };
      }).sort(
        (a, b) =>
          b.mentions7d - a.mentions7d ||
          b.delta7d - a.delta7d ||
          b.mentions30d - a.mentions30d
      );

      // Lab-to-Market commercialization alerts
      const scopedBridges = domainSet
        ? bridges.filter((b) => domainSet.has(b.domainTag))
        : bridges;
      const prioritizedBridges = [
        ...scopedBridges.filter(
          (b) => b.stage === 'mass_deployment' || b.stage === 'early_capex'
        ),
        ...scopedBridges.filter(
          (b) => b.stage !== 'mass_deployment' && b.stage !== 'early_capex'
        ),
      ].slice(0, 4);

      // Historical replay dates: today + saved AI snapshot dates + recent active viewpoint dates
      const recentActiveDates: string[] = [];
      for (const vp of allVps) {
        if (!vp.sourceDateVerified) continue;
        const d = effectiveDateKey(vp);
        if (d <= today && !recentActiveDates.includes(d)) {
          recentActiveDates.push(d);
          if (recentActiveDates.length >= 7) break;
        }
      }
      const availableDates = Array.from(new Set([today, ...savedDates, ...recentActiveDates]))
        .sort((a, b) => b.localeCompare(a))
        .slice(0, 10);

      const scopeParts: string[] = [];
      if (leaderSet) scopeParts.push(`已关注 ${leaderSet.size} 位人物`);
      if (domainSet) scopeParts.push(`已关注 ${Array.from(domainSet).join(' / ')}`);
      const scopeSummary = scopeParts.length > 0 ? scopeParts.join(' · ') : '全库人物与赛道';

      return {
        verifiedAsOf,
        response: {
          date: targetDate,
          generatedAt,
          timeZone: 'Asia/Shanghai',
          scopeSummary,
          aiAvailable: false,
          aiSnapshot: savedSnapshot,
          availableDates,
          recordedCount: recordedDay.total,
          unreadCount: 0,
          recent24hCount,
          recent72hCount,
          newItems: [] as ViewpointRecord[],
          recentHighlights,
          forecastCalendar: {
            upcoming30d: upcoming30dAll.slice(0, 16),
            upcoming30dTotal: upcoming30dAll.length,
            overdueUnverified: overdueUnverifiedAll.slice(0, 10),
            overdueUnverifiedTotal: overdueUnverifiedAll.length,
            recentlyVerified: verifiedEntries,
          },
          conflictRadar,
          stanceShifts: stanceShifts.slice(0, 4),
          domainHeat,
          bridgeAlerts: prioritizedBridges.map((b) => ({
            id: b.id,
            themeTitle: b.themeTitle,
            domainTag: b.domainTag,
            stage: b.stage,
            estimatedLagMonths: b.estimatedLagMonths,
            commercialSignal: b.commercialSignal,
            paperViewpoint: b.paperViewpoint,
          })),
          crawlSummary,
        } satisfies DailyBriefingResponse,
      };
    });

    // Older clients may still send a timestamp. Current clients get the recent IDs and mark only
    // the entries actually shown, even if later rows committed with an older transaction timestamp.
    const newItems = selectBriefingUnread(core.verifiedAsOf, effectiveDateKey, {
      since: params.since,
      oldestPublicationDate: shiftCalendarDay(targetDate, -1),
      generatedAt: core.response.generatedAt,
      includeRecent: params.includeRecentUnread && targetDate === today,
    });

    return {
      ...core.response,
      unreadCount: newItems.length,
      newItems,
    };
  } catch (error) {
    console.error('buildDailyBriefing failed:', error);
    throw new Error('生成今日投研早报失败。', { cause: error });
  }
}

// ============================================================
// Leader Prediction Credibility Leaderboard
// ============================================================

export async function getLeaderCredibilityLeaderboard(): Promise<CredibilityLeaderboardResponse> {
  try {
    await ensureDatabaseSeeded();
    const asOf = currentForecastAsOf();
    return await cachedPublicRead(`leaderboard:credibility:${asOf}`, async () => {
      const [allLeaders, allVps] = await Promise.all([listLeaders(), listViewpoints({})]);
      const timeline = buildForecastTimeline(allVps, asOf);

      type Bucket = {
        totalPredictions: number;
        upcomingCount: number;
        fulfilled: number;
        partiallyMet: number;
        delayed: number;
        falsified: number;
        overdueUnverified: number;
        reviewedIds: Set<string>;
        reviewedItems: LeaderCredibilityEntry['reviewedItems'];
      };

      const buckets = new Map<string, Bucket>();
      const getBucket = (leaderId: string): Bucket => {
        let b = buckets.get(leaderId);
        if (!b) {
          b = {
            totalPredictions: 0,
            upcomingCount: 0,
            fulfilled: 0,
            partiallyMet: 0,
            delayed: 0,
            falsified: 0,
            overdueUnverified: 0,
            reviewedIds: new Set<string>(),
            reviewedItems: [],
          };
          buckets.set(leaderId, b);
        }
        return b;
      };

      const recordOutcome = (
        bucket: Bucket,
        vp: ViewpointRecord,
        statusLabel: string,
        date: string,
        note: string,
        url: string
      ): boolean => {
        const outcome = settledForecastOutcome(statusLabel);
        if (!outcome) return false;
        if (bucket.reviewedIds.has(vp.id)) return true;
        bucket.reviewedIds.add(vp.id);
        if (outcome === 'fulfilled') bucket.fulfilled += 1;
        else if (outcome === 'partially_met') bucket.partiallyMet += 1;
        else if (outcome === 'delayed') bucket.delayed += 1;
        else if (outcome === 'falsified') bucket.falsified += 1;

        bucket.reviewedItems.push({
          viewpoint: vp,
          statusLabel,
          date,
          note,
          url,
        });
        return true;
      };

      const datedEntries = [
        ...timeline.expired,
        ...timeline.windows.flatMap((w) => w.entries),
        ...timeline.beyond,
      ];

      for (const entry of datedEntries) {
        const b = getBucket(entry.viewpoint.leaderId);
        b.totalPredictions += 1;
        const finalized =
          entry.progress
            ? recordOutcome(
                b,
                entry.viewpoint,
                entry.progress.label,
                entry.progress.date,
                entry.progress.note,
                entry.progress.url
              )
            : false;
        if (!finalized) {
          if (entry.target && entry.target.endsOn < asOf) {
            b.overdueUnverified += 1;
          } else {
            b.upcomingCount += 1;
          }
        }
      }

      // Undated predictions can have published outcomes, but cannot be pending by deadline.
      for (const entry of [...timeline.undated, ...timeline.unverified]) {
        const b = getBucket(entry.viewpoint.leaderId);
        b.totalPredictions += 1;
        const progress = entry.progress;
        if (progress) {
          recordOutcome(
            b,
            entry.viewpoint,
            progress.label,
            progress.date,
            progress.note,
            progress.url
          );
        }
      }

      let leadersWithTrackRecord = 0;
      let totalReviewedPredictions = 0;
      let totalFulfilled = 0;
      let totalPartiallyMet = 0;
      let totalDelayed = 0;
      let totalFalsified = 0;
      let totalOverdueUnverified = 0;

      const entries: LeaderCredibilityEntry[] = allLeaders.map((l) => {
        const b = getBucket(l.id);
        const totalReviewed = b.fulfilled + b.partiallyMet + b.delayed + b.falsified;
        const { accuracyRate, delayRate } = credibilityRates(b);

        if (totalReviewed > 0) leadersWithTrackRecord += 1;
        totalReviewedPredictions += totalReviewed;
        totalFulfilled += b.fulfilled;
        totalPartiallyMet += b.partiallyMet;
        totalDelayed += b.delayed;
        totalFalsified += b.falsified;
        totalOverdueUnverified += b.overdueUnverified;

        b.reviewedItems.sort((a, bItem) => bItem.date.localeCompare(a.date));

        return {
          leader: {
            id: l.id,
            name: l.name,
            nameCn: l.nameCn,
            title: l.title,
            company: l.company,
            category: l.category,
            avatarInitials: l.avatarInitials,
            avatarTone: l.avatarTone,
            avatarUrl: l.avatarUrl,
          },
          totalPredictions: b.totalPredictions,
          upcomingCount: b.upcomingCount,
          totalReviewed,
          fulfilled: b.fulfilled,
          partiallyMet: b.partiallyMet,
          delayed: b.delayed,
          falsified: b.falsified,
          overdueUnverified: b.overdueUnverified,
          accuracyRate,
          delayRate,
          reviewedItems: b.reviewedItems,
        };
      });

      entries.sort((a, b) => compareCredibilityRates(a, b, 'accuracyRate'));

      return {
        asOf,
        summary: {
          totalLeaders: allLeaders.length,
          leadersWithTrackRecord,
          totalReviewedPredictions,
          totalFulfilled,
          totalPartiallyMet,
          totalDelayed,
          totalFalsified,
          totalOverdueUnverified,
        },
        entries,
      };
    });
  } catch (error) {
    console.error('getLeaderCredibilityLeaderboard failed:', error);
    throw new Error('加载大佬预测信用榜失败。', { cause: error });
  }
}

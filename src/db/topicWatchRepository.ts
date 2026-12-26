import { createHash, randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import type { TopicAnalysisEvidence, TopicAnalysisInput, TopicCandidate, TopicCandidateCompletion, TopicCandidateState, TopicCandidateWork, TopicConfig, TopicCoverageStatus, TopicDailyAnalysis, TopicDayResponse, TopicEntryCard, TopicEntryRef, TopicEvidence, TopicFailureReason, TopicFeedPage, TopicFeedQuery, TopicInput, TopicOpsAttempt, TopicOpsPage, TopicOpsStats, TopicPatch, TopicPerspectivePlan, TopicPerspectiveRange, TopicQueuedCandidate, TopicSourceCheckpoint, TopicSourceKind, TopicSourceResult, TopicSubscription, TopicSyncRun, TopicSyncSummary, TopicTrigger, TopicWork } from '../types/topicWatch.ts';
import { summarizeCrawlLogDay, topicAttemptAnomaly } from '../lib/crawlLogDay.ts';
import { beijingDayBounds, publicationDate } from '../lib/publicationWindow.ts';
import { activateUnavailableTopicSources, applyTopicCandidateOutcome, optionalTopicKinds, planTopicWindow, REQUIRED_TOPIC_KINDS, scheduledTopicDayReady, shiftTopicDay, summarizeTopicCoverage, TOPIC_ANALYSIS_ATTEMPTS, TOPIC_CANDIDATE_ATTEMPTS, TOPIC_CANDIDATE_RETRY_MS, TOPIC_DAILY_BUDGET, TOPIC_LEASE_MS, TOPIC_OPS_PAGE_SIZE, TOPIC_RETRY_MS, TOPIC_SOURCE_KINDS, topicSyncProgressState } from '../lib/topicWatchPolicy.ts';
import { foldTopicText } from '../lib/topicWatchText.ts';
import { publicCrawlCitationUrl } from '../lib/sourceEvidence.ts';
import { ensureTopicWatchSchema, topicTransaction } from './topicWatchMigrations.ts';

const opsStatuses = new Set<TopicOpsAttempt['status']>(['running', 'completed', 'partial', 'failed', 'cancelled']);
const coverageStatuses = new Set<TopicCoverageStatus>(['pending', 'searched', 'search_failed', 'unavailable', 'read_limited', 'deferred']);
const failureReasons: readonly TopicFailureReason[] = [
  'search_failed', 'budget', 'people_active', 'deadline', 'source_unreadable', 'wrong_source_kind', 'invalid_link',
  'quote_unverified', 'speaker_unverified', 'date_unverified', 'outside_window', 'relevance_unavailable',
  'excluded', 'not_relevant', 'timeout', 'dns', 'network', 'access_denied', 'rate_limited', 'not_found',
  'unsupported_format', 'too_large', 'empty_content', 'http_error', 'redirect', 'unknown',
];
const opsCount = (value: unknown): number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0;

function readOpsCoverage(rows: TopicSourceCheckpoint[]) {
  const totals = { discovered: 0, inserted: 0, duplicates: 0, blocked: 0 };
  const coverage: TopicOpsAttempt['coverage'] = [];
  for (const entry of rows) {
    if (!entry || !TOPIC_SOURCE_KINDS.includes(entry.kind) || !coverageStatuses.has(entry.status)) continue;
    const reasons: TopicOpsAttempt['coverage'][number]['reasons'] = {};
    for (const key of failureReasons) {
      const count = opsCount(entry.reasons?.[key]);
      if (count) reasons[key] = count;
    }
    for (const key of ['discovered', 'inserted', 'duplicates', 'blocked'] as const) totals[key] += opsCount(entry[key]);
    coverage.push({ kind: entry.kind, status: entry.status, reasons });
  }
  return { ...totals, coverage };
}

interface WorkRunRow {
  id: string; day: string; trigger: TopicTrigger; coverage: TopicSourceCheckpoint[];
  first_started_at: Date; finished_at: Date | null; lease_until: Date | null;
  lease_token: string | null; attempts: number; status: string;
}

interface CandidateRow {
  id: string; topic_id: string; run_id: string | null; rule_key: string; trigger: TopicTrigger; source_kind: TopicSourceKind;
  window_from: string; window_to: string; url: string; quote: string; speaker: string; date_hint: string | null;
  domain: string; state: TopicCandidateState; attempts: number; lease_token: string | null;
  lease_until: Date | null;
}

interface TopicRow {
  id: string;
  owner_uid: string;
  query: string;
  aliases: string[];
  excludes: string[];
  enabled: boolean;
  version: number;
  rule_key: string;
  created_at: Date;
  updated_at: Date;
  rules_changed_at: Date | null;
}

interface EntryRow {
  id: string; topic_id: string; query: string; is_current: boolean;
  evidence_key: string; evidence: TopicEvidence; first_added_at: Date; first_added_day: string; is_backfill: boolean; read_at: Date | null;
}

export interface TopicPerspectiveSource {
  query: string;
  entries: TopicEntryCard[];
  totalEntries: number;
}

const perspectiveSourceLimit = 400;

const pageSize = 25;
const entryTopic = (row: EntryRow) => ({ topicId: row.topic_id, query: row.query, entryId: row.id, usesCurrentRule: row.is_current });
const entryCard = (row: EntryRow): TopicEntryCard => ({
  ...row.evidence, firstAddedAt: row.first_added_at.toISOString(), firstAddedDay: row.first_added_day,
  isBackfill: row.is_backfill, isRead: !!row.read_at, topics: [entryTopic(row)],
});

const canonical = (text: string) => text.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
const canonicalList = (items: string[]) => Array.from(new Set(items.map(canonical))).sort();

function ruleKey(input: TopicInput): string {
  return createHash('sha256').update(JSON.stringify([canonical(input.query), canonicalList(input.aliases), canonicalList(input.excludes)])).digest('hex');
}

function candidateKey(candidate: Pick<TopicCandidate, 'url' | 'quote' | 'speaker'>): string {
  return createHash('sha256').update(JSON.stringify([
    candidate.url, foldTopicText(candidate.quote), foldTopicText(candidate.speaker),
  ])).digest('hex');
}

function candidateDomain(url: string): string {
  try { return new URL(url).hostname.toLowerCase(); } catch { return ''; }
}

function readSubscription(row: TopicRow): TopicSubscription {
  return {
    id: row.id, query: row.query, aliases: row.aliases, excludes: row.excludes, enabled: row.enabled,
    createdAt: row.created_at.toISOString(), updatedAt: row.updated_at.toISOString(), rulesChangedAt: row.rules_changed_at?.toISOString() ?? null,
  };
}

export function readTopicConfig(row: TopicRow): TopicConfig {
  return { ...readSubscription(row), ownerUid: row.owner_uid, ruleKey: row.rule_key, version: row.version };
}

export class TopicWatchConflict extends Error {
  readonly code: 'duplicate_rule' | 'topic_limit';
  constructor(code: TopicWatchConflict['code']) {
    super(code);
    this.code = code;
  }
}

export class TopicWatchRepository {
  protected readonly pool: Pool;
  private readonly peopleActive?: () => Promise<boolean>;
  private ready?: Promise<void>;

  constructor(pool: Pool, peopleActive?: () => Promise<boolean>) { this.pool = pool; this.peopleActive = peopleActive; }

  ensureReady(): Promise<void> {
    return this.ready ??= ensureTopicWatchSchema(this.pool).catch(error => {
      this.ready = undefined;
      throw error;
    });
  }

  private async forOwner<T>(uid: string, run: (client: PoolClient) => Promise<T>): Promise<T> {
    await this.ensureReady();
    return topicTransaction(this.pool, async client => {
      await client.query('SELECT pg_advisory_xact_lock(983415, hashtext($1))', [uid]);
      return run(client);
    });
  }

  async listTopics(uid: string): Promise<TopicSubscription[]> {
    await this.ensureReady();
    const result = await this.pool.query<TopicRow>('SELECT * FROM topic_subscriptions WHERE owner_uid=$1 ORDER BY created_at, id', [uid]);
    return result.rows.map(readSubscription);
  }

  addTopic(uid: string, input: TopicInput): Promise<TopicSubscription> {
    return this.forOwner(uid, async client => {
      const key = ruleKey(input);
      const current = await client.query<{ rule_key: string }>('SELECT rule_key FROM topic_subscriptions WHERE owner_uid=$1', [uid]);
      if (current.rows.some(row => row.rule_key === key)) throw new TopicWatchConflict('duplicate_rule');
      if (current.rows.length >= 5) throw new TopicWatchConflict('topic_limit');
      const result = await client.query<TopicRow>(`
        INSERT INTO topic_subscriptions (id, owner_uid, query, aliases, excludes, rule_key)
        VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
      `, [randomUUID(), uid, input.query, input.aliases, input.excludes, key]);
      return readSubscription(result.rows[0]);
    });
  }

  updateTopic(uid: string, id: string, patch: TopicPatch): Promise<TopicSubscription | null> {
    return this.forOwner(uid, async client => {
      const current = (await client.query<TopicRow>('SELECT * FROM topic_subscriptions WHERE owner_uid=$1 AND id=$2 FOR UPDATE', [uid, id])).rows[0];
      if (!current) return null;
      const input = { query: patch.query ?? current.query, aliases: patch.aliases ?? current.aliases, excludes: patch.excludes ?? current.excludes };
      const key = ruleKey(input);
      const enabled = patch.enabled ?? current.enabled;
      const ruleChanged = key !== current.rule_key;
      if (ruleChanged && (await client.query('SELECT 1 FROM topic_subscriptions WHERE owner_uid=$1 AND rule_key=$2 AND id<>$3', [uid, key, id])).rowCount) {
        throw new TopicWatchConflict('duplicate_rule');
      }
      const changed = ruleChanged || enabled !== current.enabled;
      const result = await client.query<TopicRow>(`
        UPDATE topic_subscriptions SET query=$3, aliases=$4, excludes=$5, enabled=$6, rule_key=$7,
          version=version+$8, updated_at=clock_timestamp(),
          rules_changed_at=CASE WHEN $9::boolean THEN clock_timestamp() ELSE rules_changed_at END
        WHERE owner_uid=$1 AND id=$2 RETURNING *
      `, [uid, id, input.query, input.aliases, input.excludes, enabled, key, changed ? 1 : 0, ruleChanged]);
      if (changed) {
        await client.query(`UPDATE topic_watch_runs SET status='cancelled', finished_at=clock_timestamp(), lease_token=NULL, lease_until=NULL
          WHERE topic_id=$1 AND status='running'`, [id]);
        await client.query(`UPDATE topic_watch_attempts a SET status='cancelled', finished_at=clock_timestamp()
          FROM topic_watch_runs r WHERE a.run_id=r.id AND r.topic_id=$1 AND a.status='running'`, [id]);
        if (ruleChanged) await client.query('DELETE FROM topic_watch_candidates WHERE topic_id=$1 AND rule_key<>$2', [id, key]);
      }
      return readSubscription(result.rows[0]);
    });
  }

  deleteTopic(uid: string, id: string): Promise<boolean> {
    return this.forOwner(uid, async client => (await client.query('DELETE FROM topic_subscriptions WHERE owner_uid=$1 AND id=$2', [uid, id])).rowCount === 1);
  }

  async listTopicOpsLogs(day: string, page: number): Promise<TopicOpsPage> {
    await this.ensureReady();
    const { start, end } = beijingDayBounds(day);
    const { rows } = await this.pool.query<{
      started_at: Date | null; finished_at: Date | null; status: TopicOpsAttempt['status'];
      coverage: TopicSourceCheckpoint[] | null; attempts: number;
    }>(`
      WITH daily AS (
        SELECT a.id, a.started_at, a.finished_at, a.status, a.coverage, r.lease_until
        FROM topic_watch_attempts a JOIN topic_watch_runs r ON r.id=a.run_id
        WHERE a.started_at >= $1 AND a.started_at < $2
      )
      SELECT s.started_at, s.coverage, coalesce(u.attempts,0) AS attempts,
        CASE WHEN s.status='running' AND s.lease_until<=statement_timestamp() THEN 'cancelled' ELSE s.status END AS status,
        CASE WHEN s.status='running' AND s.lease_until<=statement_timestamp() THEN s.lease_until ELSE s.finished_at END AS finished_at
      FROM (SELECT $3::text AS day) d
      LEFT JOIN topic_watch_daily_usage u ON u.day=d.day
      LEFT JOIN daily s ON true
      ORDER BY s.started_at DESC, s.id DESC
    `, [start, end, day]);
    const dailyItems: TopicOpsAttempt[] = [];
    for (const row of rows) {
      if (!row.started_at) continue;
      dailyItems.push({ startedAt: row.started_at.toISOString(), finishedAt: row.finished_at?.toISOString() ?? null,
        status: opsStatuses.has(row.status) ? row.status : 'cancelled',
        ...readOpsCoverage(Array.isArray(row.coverage) ? row.coverage : []),
      });
    }
    const total = dailyItems.length;
    const offset = (page - 1) * TOPIC_OPS_PAGE_SIZE;
    const overview = summarizeCrawlLogDay(dailyItems, TOPIC_OPS_PAGE_SIZE,
      item => ({ discovered: item.discovered, output: item.inserted, anomaly: topicAttemptAnomaly(item) }));
    return { day, page, total, attempts: Math.max(total, rows[0].attempts), overview, items: dailyItems.slice(offset, offset + TOPIC_OPS_PAGE_SIZE) };
  }

  async getTopicOpsStats(day: string): Promise<TopicOpsStats> {
    await this.ensureReady();
    const { start, end } = beijingDayBounds(day);
    const [totals, backlog, reasons, domains] = await Promise.all([
      this.pool.query<{ attempts: number; verified: number; rejected: number; retrying: number; restricted: number }>(`
        SELECT count(*)::int AS attempts,
          count(*) FILTER (WHERE outcome='verified')::int AS verified,
          count(*) FILTER (WHERE outcome='rejected')::int AS rejected,
          count(*) FILTER (WHERE outcome='retrying')::int AS retrying,
          count(*) FILTER (WHERE outcome='restricted')::int AS restricted
        FROM topic_watch_candidate_attempts WHERE attempted_at >= $1 AND attempted_at < $2
      `, [start, end]),
      this.pool.query<{ state: TopicCandidateState; count: number }>(`
        SELECT state, count(*)::int AS count FROM topic_watch_candidates GROUP BY state
      `),
      this.pool.query<{ reason: string; count: number }>(`
        SELECT reason, count(*)::int AS count FROM topic_watch_candidate_attempts
        WHERE attempted_at >= $1 AND attempted_at < $2 AND reason IS NOT NULL
        GROUP BY reason ORDER BY count DESC, reason LIMIT 20
      `, [start, end]),
      this.pool.query<{
        domain: string; attempts: number; accessible: number; verified: number; restricted: number; transient: number;
        blocked_until: Date | null;
      }>(`
        SELECT e.domain, count(*)::int AS attempts,
          count(*) FILTER (WHERE e.domain_outcome='accessible')::int AS accessible,
          count(*) FILTER (WHERE e.outcome='verified')::int AS verified,
          count(*) FILTER (WHERE e.domain_outcome='restricted')::int AS restricted,
          count(*) FILTER (WHERE e.domain_outcome='transient')::int AS transient,
          h.blocked_until
        FROM topic_watch_candidate_attempts e
        LEFT JOIN topic_watch_domain_health h ON h.domain=e.domain
        WHERE e.attempted_at >= $1 AND e.attempted_at < $2
        GROUP BY e.domain, h.blocked_until
        ORDER BY attempts DESC, e.domain LIMIT 30
      `, [start, end]),
    ]);
    const states = new Map(backlog.rows.map(row => [row.state, row.count]));
    return {
      day,
      ...totals.rows[0],
      backlog: {
        pending: states.get('pending') ?? 0,
        retrying: states.get('retrying') ?? 0,
        processing: states.get('processing') ?? 0,
      },
      reasons: reasons.rows.flatMap(row => failureReasons.includes(row.reason as TopicFailureReason)
        ? [{ reason: row.reason as TopicFailureReason, count: row.count }] : []),
      domains: domains.rows.map(row => ({
        domain: row.domain, attempts: row.attempts, accessible: row.accessible, verified: row.verified,
        restricted: row.restricted, transient: row.transient,
        readableRate: row.attempts ? Math.round((row.accessible / row.attempts) * 10_000) / 10_000 : 0,
        breakerActive: !!row.blocked_until && row.blocked_until.getTime() > Date.now(),
        blockedUntil: row.blocked_until?.toISOString() ?? null,
      })),
    };
  }

  async listTopicEntries(uid: string, query: TopicFeedQuery): Promise<TopicFeedPage | null> {
    await this.ensureReady();
    const day = query.day ?? (query.scope === 'today' ? publicationDate(new Date()) : null);
    const keyword = query.keyword?.trim() || null;
    const { rows } = await this.pool.query<EntryRow & { allowed: boolean; total: number }>(`
      WITH owned AS (SELECT id, query, rule_key FROM topic_subscriptions WHERE owner_uid=$1 AND ($2::uuid IS NULL OR id=$2)),
      scoped AS (SELECT e.*, s.query, e.rule_key=s.rule_key AS is_current,
          ($6::text IS NULL OR coalesce(greatest(
            strpos(lower(e.evidence->>'speaker'), lower($6)),
            strpos(lower(e.evidence->>'summary'), lower($6)),
            strpos(lower(e.evidence->>'quote'), lower($6)),
            strpos(lower(e.evidence->>'sourceTitle'), lower($6))
          ), 0) > 0) AS keyword_match
        FROM owned s JOIN topic_watch_entries e ON s.id=e.topic_id
        WHERE ($3::text IS NULL OR e.first_added_day=$3) AND (NOT $4::boolean OR e.read_at IS NULL)),
      grouped AS (SELECT evidence_key, max(first_added_at) AS latest FROM scoped GROUP BY evidence_key HAVING bool_or(keyword_match)),
      selected AS (SELECT * FROM grouped ORDER BY latest DESC, evidence_key DESC LIMIT 25 OFFSET $5),
      counts AS (SELECT EXISTS(SELECT 1 FROM owned) AS allowed, (SELECT count(*)::int FROM grouped) AS total)
      SELECT counts.*, s.* FROM counts LEFT JOIN (selected p JOIN scoped s USING(evidence_key)) ON true
      ORDER BY p.latest DESC, p.evidence_key DESC, s.keyword_match DESC, s.first_added_at DESC, s.id
    `, [uid, query.topicId ?? null, day, query.scope === 'unread', (query.page - 1) * pageSize, keyword]);
    if (query.topicId && !rows[0].allowed) return null;
    const items = new Map<string, TopicEntryCard>();
    for (const row of rows) {
      if (!row.id) continue;
      const existing = items.get(row.evidence_key);
      if (existing) {
        existing.topics.push(entryTopic(row));
        existing.isRead &&= !!row.read_at;
      } else items.set(row.evidence_key, entryCard(row));
    }
    return { items: Array.from(items.values()), total: rows[0].total, page: query.page };
  }

  async getTopicEntry(uid: string, topicId: string, entryId: string): Promise<TopicEntryCard | null> {
    await this.ensureReady();
    const row = (await this.pool.query<EntryRow>(`SELECT e.*, s.query, e.rule_key=s.rule_key AS is_current
      FROM topic_watch_entries e JOIN topic_subscriptions s ON s.id=e.topic_id WHERE s.owner_uid=$1 AND s.id=$2 AND e.id=$3`,
    [uid, topicId, entryId])).rows[0];
    return row ? entryCard(row) : null;
  }

  async readTopicPerspectiveSource(uid: string, topicId: string, fromDay: string | null): Promise<TopicPerspectiveSource | null> {
    await this.ensureReady();
    const topic = (await this.pool.query<{ query: string; rule_key: string }>(`SELECT query, rule_key
      FROM topic_subscriptions WHERE owner_uid=$1 AND id=$2`, [uid, topicId])).rows[0];
    if (!topic) return null;
    const { rows } = await this.pool.query<EntryRow & { total: number }>(`
      SELECT e.*, $3::text AS query, e.rule_key=$4 AS is_current, count(*) OVER()::int AS total
      FROM topic_watch_entries e
      WHERE e.topic_id=$1 AND ($2::text IS NULL OR e.first_added_day>=$2)
      ORDER BY e.first_added_at DESC, e.id DESC LIMIT $5
    `, [topicId, fromDay, topic.query, topic.rule_key, perspectiveSourceLimit]);
    return { query: topic.query, entries: rows.map(entryCard), totalEntries: rows[0]?.total ?? 0 };
  }

  async getTopicPerspectivePlan(uid: string, topicId: string, range: TopicPerspectiveRange, inputHash: string): Promise<TopicPerspectivePlan | null> {
    await this.ensureReady();
    const result = await this.pool.query<{ plan: TopicPerspectivePlan }>(`SELECT c.plan
      FROM topic_watch_perspective_cache c JOIN topic_subscriptions s ON s.id=c.topic_id
      WHERE s.owner_uid=$1 AND s.id=$2 AND c.range=$3 AND c.input_hash=$4`, [uid, topicId, range, inputHash]);
    return result.rows[0]?.plan ?? null;
  }

  async saveTopicPerspectivePlan(uid: string, topicId: string, range: TopicPerspectiveRange, inputHash: string, plan: TopicPerspectivePlan): Promise<boolean> {
    await this.ensureReady();
    const result = await this.pool.query(`
      INSERT INTO topic_watch_perspective_cache (topic_id, range, input_hash, plan, generated_at)
      SELECT s.id, $3, $4, $5::jsonb, clock_timestamp()
      FROM topic_subscriptions s WHERE s.owner_uid=$1 AND s.id=$2
      ON CONFLICT (topic_id, range) DO UPDATE
      SET input_hash=EXCLUDED.input_hash, plan=EXCLUDED.plan, generated_at=EXCLUDED.generated_at
    `, [uid, topicId, range, inputHash, JSON.stringify(plan)]);
    return result.rowCount === 1;
  }

  async markTopicRead(uid: string, items: TopicEntryRef[]): Promise<number> {
    await this.ensureReady();
    const pairs = JSON.stringify(items.map(({ topicId, entryId }) => ({ topic_id: topicId, entry_id: entryId })));
    const result = await this.pool.query(`UPDATE topic_watch_entries e SET read_at=clock_timestamp()
      FROM topic_subscriptions s, jsonb_to_recordset($2::jsonb) AS p(topic_id uuid, entry_id uuid)
      WHERE s.owner_uid=$1 AND s.id=p.topic_id AND e.topic_id=s.id AND e.id=p.entry_id AND e.read_at IS NULL`, [uid, pairs]);
    return result.rowCount ?? 0;
  }

  async getTopicDay(uid: string, topicId: string, day: string): Promise<TopicDayResponse | null> {
    await this.ensureReady();
    const now = new Date();
    const today = publicationDate(now);
    const liveDay = day === today;
    const row = (await this.pool.query<{
      enabled: boolean; has_run: boolean; version: number; run_version: number | null; last_completed: Date | null; attempts_used: number;
      run_day: string | null; first_started_at: Date | null; finished_at: Date | null; lease_until: Date | null;
      status: TopicSyncRun['status'] | null; coverage: TopicSourceCheckpoint[] | null;
      state: TopicDailyAnalysis['state'] | null; last_good: TopicDailyAnalysis['lastGood'];
      analysis_attempts: number | null; pending_candidates: number;
    }>(`SELECT s.enabled, s.version, r.version AS run_version, r.day AS run_day, r.first_started_at, r.finished_at, r.lease_until,
        r.status, r.coverage, a.state, a.last_good, a.attempts AS analysis_attempts, coalesce(u.attempts,0) AS attempts_used,
        (SELECT count(*)::int FROM topic_watch_candidates c WHERE $3=$4 AND c.topic_id=s.id AND c.rule_key=s.rule_key
          AND c.state IN ('pending','retrying','processing')) AS pending_candidates,
        EXISTS(SELECT 1 FROM topic_watch_runs v WHERE v.topic_id=s.id AND v.version=s.version AND v.day<=$3) AS has_run,
        (SELECT max(finished_at) FROM topic_watch_runs c WHERE c.topic_id=s.id AND c.rule_key=s.rule_key AND c.day<=$3 AND c.status='completed') AS last_completed
      FROM topic_subscriptions s LEFT JOIN LATERAL (SELECT * FROM topic_watch_runs
        WHERE topic_id=s.id AND rule_key=s.rule_key AND (day=$3 OR ($3=$4 AND day<$3))
        ORDER BY day DESC, version DESC LIMIT 1) r ON true
      LEFT JOIN topic_watch_analyses a ON a.topic_id=s.id AND a.rule_key=s.rule_key AND a.day=$3
      LEFT JOIN topic_watch_daily_usage u ON u.day=$4
      WHERE s.owner_uid=$1 AND s.id=$2`, [uid, topicId, day, today])).rows[0];
    if (!row) return null;
    let latest: TopicSyncRun | null = null;
    if (row.run_day && row.first_started_at && row.status && row.coverage) {
      const expired = row.status === 'running' && row.lease_until && row.lease_until <= now;
      const totals = row.coverage.reduce((sum, c) => ({ discovered: sum.discovered + c.discovered,
        inserted: sum.inserted + c.inserted, duplicates: sum.duplicates + c.duplicates, blocked: sum.blocked + c.blocked,
      }), { discovered: 0, inserted: 0, duplicates: 0, blocked: 0 });
      latest = { day: row.run_day, startedAt: row.first_started_at.toISOString(),
        finishedAt: (expired ? row.lease_until : row.finished_at)?.toISOString() ?? null,
        status: expired ? summarizeTopicCoverage(row.coverage) : row.status, ...totals,
        coverage: row.coverage.map(({ kind, from, to, gap, status, searched, reasons }) => ({ kind, from, to, gap, status, searched, reasons })),
      };
    }
    let state: TopicSyncSummary['state'];
    if (!liveDay) state = latest?.status ?? 'not_run';
    else if (!row.enabled) state = 'paused';
    else {
      const todayState = latest?.day === day && row.run_version === row.version && latest.status !== 'cancelled'
        ? latest.status : row.has_run ? 'waiting_daily' : 'waiting_first';
      state = topicSyncProgressState(todayState, row.pending_candidates);
    }
    let waitReason: TopicSyncSummary['waitReason'] = null;
    const quotaExhausted = row.attempts_used >= TOPIC_DAILY_BUDGET;
    if (liveDay && (state === 'waiting_first' || (state === 'waiting_daily' && scheduledTopicDayReady(now)))) {
      if (quotaExhausted) waitReason = 'budget';
      else if (await this.peopleActive?.().catch(() => false)) waitReason = 'people_active';
    }
    const analysisState = row.state ?? (state === 'completed' ? 'empty' : 'waiting');
    const canRetry = liveDay && row.enabled && (row.state === 'waiting' || row.state === 'failed') &&
      (row.analysis_attempts ?? 0) < TOPIC_ANALYSIS_ATTEMPTS;
    return {
      sync: { state, lastCompletedAt: row.last_completed?.toISOString() ?? null, latest, waitReason,
        pendingCandidates: row.pending_candidates },
      analysis: { day, state: analysisState, lastGood: row.last_good, retryPending: canRetry && !quotaExhausted,
        ...(canRetry && quotaExhausted ? { waitReason: 'budget' as const } : {}) },
    };
  }

  async claimTopicWork(now: Date): Promise<TopicWork | null> {
    await this.ensureReady();
    const day = publicationDate(now);
    return topicTransaction(this.pool, async client => {
      await client.query('SELECT pg_advisory_xact_lock(983416, 2)');
      const wall = (await client.query<{ wall: Date }>('SELECT clock_timestamp() AS wall')).rows[0].wall;
      // This lease carries no topic or account ID; a paused/deleted topic cannot free a request still in flight.
      if ((await client.query('SELECT 1 FROM topic_watch_worker_slot WHERE lease_until>$1', [wall])).rowCount) return null;
      const expired = (await client.query<WorkRunRow>(`SELECT * FROM topic_watch_runs
        WHERE status='running' AND lease_until<=$1 FOR UPDATE SKIP LOCKED`, [wall])).rows;
      for (const old of expired) {
        await client.query(`UPDATE topic_watch_attempts SET status='cancelled', finished_at=$2 WHERE run_id=$1 AND status='running'`, [old.id, old.lease_until]);
        await client.query(`UPDATE topic_watch_runs SET status=$2, finished_at=$3, lease_until=NULL, lease_token=NULL WHERE id=$1`, [
          old.id, summarizeTopicCoverage(old.coverage), old.lease_until,
        ]);
      }
      const usageDay = publicationDate(wall);
      const usage = await client.query<{ attempts: number }>('SELECT attempts FROM topic_watch_daily_usage WHERE day=$1', [usageDay]);
      if ((usage.rows[0]?.attempts ?? 0) >= TOPIC_DAILY_BUDGET) return null;
      const enabledOptional = optionalTopicKinds(process.env.TOPIC_WATCH_OPTIONAL_SOURCES);
      const enabledSources = [...REQUIRED_TOPIC_KINDS, ...enabledOptional];
      const row = (await client.query<TopicRow>(`
        SELECT s.* FROM topic_subscriptions s LEFT JOIN topic_watch_runs r ON r.topic_id=s.id AND r.version=s.version AND r.day=$1
        LEFT JOIN LATERAL (
          SELECT a.started_at FROM topic_watch_runs previous JOIN topic_watch_attempts a ON a.run_id=previous.id
          WHERE previous.topic_id=s.id ORDER BY a.started_at DESC LIMIT 1
        ) served ON true
        WHERE s.enabled AND (
          (r.id IS NULL AND ($2::boolean OR NOT EXISTS (SELECT 1 FROM topic_watch_runs old WHERE old.topic_id=s.id AND old.version=s.version)))
          OR (r.attempts<2 AND r.status IN ('partial','failed') AND r.finished_at <= $3)
          OR (
            r.status IN ('completed','partial','failed')
            AND EXISTS (
              SELECT 1 FROM jsonb_array_elements(r.coverage) c
              WHERE c->>'status'='unavailable' AND c->>'kind'=ANY($6::text[])
            )
          )
          OR (
            (r.status='completed' OR (r.attempts>=2 AND r.status IN ('partial','failed')))
            AND EXISTS (
              SELECT 1 FROM topic_watch_analyses a
              WHERE a.topic_id=s.id AND a.rule_key=s.rule_key AND a.day BETWEEN $4 AND $1
                AND a.state IN ('waiting','failed') AND a.attempts < $5
            )
          )
        ) ORDER BY COALESCE(served.started_at, s.created_at), s.id LIMIT 1 FOR UPDATE OF s SKIP LOCKED
      `, [day, scheduledTopicDayReady(now), new Date(wall.getTime() - TOPIC_RETRY_MS), shiftTopicDay(day, -6), TOPIC_ANALYSIS_ATTEMPTS, enabledOptional])).rows[0];
      if (!row) return null;
      const config = readTopicConfig(row);
      let run = (await client.query<WorkRunRow>('SELECT * FROM topic_watch_runs WHERE topic_id=$1 AND version=$2 AND day=$3 FOR UPDATE', [config.id, config.version, day])).rows[0];
      if (!run) {
        const before = (await client.query<{ versions: boolean; existing: boolean }>(`
          SELECT EXISTS(SELECT 1 FROM topic_watch_runs WHERE topic_id=$1 AND version=$2) AS versions,
                 EXISTS(SELECT 1 FROM topic_watch_runs WHERE topic_id=$1) AS existing
        `, [config.id, config.version])).rows[0];
        const trigger = !before.existing ? 'first' : before.versions ? 'daily' : 'catchup';
        const plans = (await client.query<{ kind: TopicSourceKind; last_day: string | null; first_requested: string }>(`
          SELECT c->>'kind' AS kind,
                 max(c->>'to') FILTER (WHERE c->>'searched'='true' AND c->>'needsRetry'='false') AS last_day,
                 min(coalesce(c->'gap'->>'from', c->>'from')) AS first_requested
          FROM topic_watch_runs r CROSS JOIN LATERAL jsonb_array_elements(r.coverage) c
          WHERE r.topic_id=$1 AND r.rule_key=$2 AND r.day<=$3 AND c->>'status'<>'unavailable'
          GROUP BY c->>'kind'
        `, [config.id, config.ruleKey, day])).rows;
        const enabled = new Set<TopicSourceKind>(enabledSources);
        const coverage: TopicSourceCheckpoint[] = TOPIC_SOURCE_KINDS.map(kind => {
          const previous = plans.find(item => item.kind === kind);
          // A search that completed during this day did not cover later publications
          // on it. Overlap the boundary day; evidence keys make replay idempotent.
          const from = previous?.last_day ?? previous?.first_requested ?? null;
          return { kind, ...planTopicWindow(trigger, now, from), status: enabled.has(kind) ? 'pending' : 'unavailable',
            searched: false, needsRetry: enabled.has(kind), discovered: 0, inserted: 0, duplicates: 0, blocked: 0, reasons: {} };
        });
        run = (await client.query<WorkRunRow>(`
          INSERT INTO topic_watch_runs (id, topic_id, version, rule_key, day, trigger, status, first_started_at, coverage)
          VALUES ($1,$2,$3,$4,$5,$6,'running',$7,$8::jsonb) RETURNING *
        `, [randomUUID(), config.id, config.version, config.ruleKey, day, trigger, wall, JSON.stringify(coverage)])).rows[0];
      }
      if (run) {
        const coverage = run.coverage;
        const activated = activateUnavailableTopicSources(coverage, enabledOptional);
        if (activated.some((source, index) => source !== coverage[index])) {
          await client.query('UPDATE topic_watch_runs SET coverage=$2::jsonb WHERE id=$1', [run.id, JSON.stringify(activated)]);
          run = { ...run, coverage: activated };
        }
      }
      const leaseToken = randomUUID(), attemptId = randomUUID();
      const leaseUntil = new Date(wall.getTime() + TOPIC_LEASE_MS);
      const remaining = run.coverage.filter(source => source.needsRetry).map(({ kind, from, to, gap }) => ({ kind, from, to, gap }));
      await client.query(`UPDATE topic_watch_runs SET lease_token=$2, lease_until=$3, status='running', attempts=attempts+1, finished_at=NULL WHERE id=$1`, [run.id, leaseToken, leaseUntil]);
      await client.query(`INSERT INTO topic_watch_attempts (id, run_id, started_at, status) VALUES ($1,$2,$3,'running')`, [attemptId, run.id, wall]);
      await client.query(`INSERT INTO topic_watch_worker_slot(singleton, lease_token, lease_until) VALUES (true,$1,$2)
        ON CONFLICT(singleton) DO UPDATE SET lease_token=EXCLUDED.lease_token, lease_until=EXCLUDED.lease_until`, [leaseToken, leaseUntil]);
      await client.query(`INSERT INTO topic_watch_daily_usage(day, attempts) VALUES ($1,1)
        ON CONFLICT(day) DO UPDATE SET attempts=topic_watch_daily_usage.attempts+1`, [usageDay]);
      return { ...config, runId: run.id, attemptId, leaseToken, leaseUntil, remaining, trigger: run.trigger, day };
    });
  }

  async claimTopicCandidateWork(_now: Date): Promise<TopicCandidateWork | null> {
    await this.ensureReady();
    return topicTransaction(this.pool, async client => {
      await client.query('SELECT pg_advisory_xact_lock(983416, 2)');
      const wall = (await client.query<{ wall: Date }>('SELECT clock_timestamp() AS wall')).rows[0].wall;
      if ((await client.query('SELECT 1 FROM topic_watch_worker_slot WHERE lease_until>$1', [wall])).rowCount) return null;
      await client.query(`UPDATE topic_watch_candidates SET state='retrying', next_attempt_at=greatest(clock_timestamp(), lease_until),
        lease_token=NULL, lease_until=NULL, updated_at=clock_timestamp()
        WHERE state='processing' AND lease_until<=$1`, [wall]);
      const picked = (await client.query<CandidateRow>(`
        SELECT c.* FROM topic_watch_candidates c
        JOIN topic_subscriptions s ON s.id=c.topic_id AND s.enabled AND s.rule_key=c.rule_key
        WHERE c.state IN ('pending','retrying') AND coalesce(c.next_attempt_at,c.created_at)<=$1
          AND NOT EXISTS (SELECT 1 FROM topic_watch_domain_health h WHERE h.domain=c.domain AND h.blocked_until>$1)
        ORDER BY coalesce(c.next_attempt_at,c.created_at), c.id LIMIT 1
      `, [wall])).rows[0];
      if (!picked) return null;
      const subscription = (await client.query<TopicRow>('SELECT * FROM topic_subscriptions WHERE id=$1 AND enabled FOR UPDATE', [picked.topic_id])).rows[0];
      if (!subscription || subscription.rule_key !== picked.rule_key) return null;
      const leaseToken = randomUUID(), leaseUntil = new Date(wall.getTime() + TOPIC_LEASE_MS);
      const ids = (await client.query<{ id: string }>(`
        SELECT c.id FROM topic_watch_candidates c
        WHERE c.topic_id=$1 AND c.rule_key=$2 AND c.state IN ('pending','retrying')
          AND coalesce(c.next_attempt_at,c.created_at)<=$3
          AND NOT EXISTS (SELECT 1 FROM topic_watch_domain_health h WHERE h.domain=c.domain AND h.blocked_until>$3)
        ORDER BY coalesce(c.next_attempt_at,c.created_at), c.id LIMIT 4
      `, [picked.topic_id, picked.rule_key, wall])).rows;
      const claimed = (await client.query<CandidateRow>(`
        UPDATE topic_watch_candidates SET state='processing', lease_token=$2, lease_until=$3, updated_at=$4
        WHERE id=ANY($1::uuid[]) AND state IN ('pending','retrying') RETURNING *
      `, [ids.map(row => row.id), leaseToken, leaseUntil, wall])).rows;
      if (!claimed.length) return null;
      await client.query(`INSERT INTO topic_watch_worker_slot(singleton, lease_token, lease_until) VALUES (true,$1,$2)
        ON CONFLICT(singleton) DO UPDATE SET lease_token=EXCLUDED.lease_token, lease_until=EXCLUDED.lease_until`, [leaseToken, leaseUntil]);
      return {
        ...readTopicConfig(subscription), leaseToken, leaseUntil,
        candidates: claimed.map(row => ({ id: row.id, url: row.url, quote: row.quote, speaker: row.speaker,
          attempts: row.attempts, domain: row.domain, kind: row.source_kind, from: row.window_from, to: row.window_to,
          ...(row.date_hint && { dateHint: row.date_hint }) })),
      };
    });
  }

  async canWriteTopicCandidateWork(work: TopicCandidateWork, domain?: string): Promise<boolean> {
    const result = await this.pool.query(`SELECT 1 FROM topic_watch_candidates c
      JOIN topic_subscriptions s ON s.id=c.topic_id AND s.enabled AND s.rule_key=c.rule_key
      WHERE c.topic_id=$1 AND c.lease_token=$2 AND c.state='processing' AND c.lease_until>clock_timestamp()
        AND s.version=$3
        AND ($4::text IS NULL OR NOT EXISTS (SELECT 1 FROM topic_watch_domain_health h
          WHERE h.domain=$4 AND h.blocked_until>clock_timestamp()))`, [work.id, work.leaseToken, work.version, domain ?? null]);
    return (result.rowCount ?? 0) > 0;
  }

  async canWriteTopicWork(work: TopicWork): Promise<boolean> {
    const result = await this.pool.query(`SELECT 1 FROM topic_watch_runs r JOIN topic_subscriptions s ON s.id=r.topic_id
      WHERE r.id=$1 AND s.id=$2 AND s.enabled AND s.version=$3 AND r.version=$3
        AND r.lease_token=$4 AND r.lease_until>clock_timestamp()`, [work.runId, work.id, work.version, work.leaseToken]);
    return result.rowCount === 1;
  }

  protected async lockWork(client: PoolClient, work: TopicWork): Promise<WorkRunRow | null> {
    const topic = await client.query(`SELECT 1 FROM topic_subscriptions WHERE id=$1 AND owner_uid=$2 AND enabled AND version=$3 FOR UPDATE`, [work.id, work.ownerUid, work.version]);
    if (!topic.rowCount) return null;
    const attempt = await client.query(`SELECT 1 FROM topic_watch_attempts WHERE id=$1 AND run_id=$2 AND status='running'`, [work.attemptId, work.runId]);
    if (!attempt.rowCount) return null;
    return (await client.query<WorkRunRow>(`SELECT * FROM topic_watch_runs WHERE id=$1 AND topic_id=$2 AND version=$3
      AND lease_token=$4 AND lease_until>clock_timestamp() FOR UPDATE`, [work.runId, work.id, work.version, work.leaseToken])).rows[0] ?? null;
  }

  async recordTopicSource(work: TopicWork, result: TopicSourceResult): Promise<{ accepted: boolean; inserted: number }> {
    return topicTransaction(this.pool, async client => {
      const run = await this.lockWork(client, work);
      if (!run) return { accepted: false, inserted: 0 };
      const coverage = (await client.query<{ coverage: TopicSourceCheckpoint[] }>('SELECT coverage FROM topic_watch_attempts WHERE id=$1', [work.attemptId])).rows[0].coverage;
      const old = run.coverage.find(item => item.kind === result.kind && item.needsRetry);
      if (coverage.some(item => item.kind === result.kind)) return { accepted: true, inserted: 0 };
      if (!old) return { accepted: false, inserted: 0 };
      const timestamp = (await client.query<{ written_at: Date }>('SELECT clock_timestamp() AS written_at')).rows[0].written_at;
      const actualDay = publicationDate(timestamp);
      let inserted = 0, duplicates = 0;
      for (const evidence of result.evidence) {
        const added = await client.query(`INSERT INTO topic_watch_entries (id, topic_id, evidence_key, rule_key, evidence, first_added_at, first_added_day, is_backfill)
          VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8) ON CONFLICT(topic_id,evidence_key) DO NOTHING`, [
          randomUUID(), work.id, evidence.evidenceKey, work.ruleKey, JSON.stringify(evidence), timestamp, actualDay,
          work.trigger !== 'daily' && evidence.publishedDay < actualDay,
        ]);
        if (added.rowCount) inserted++; else duplicates++;
      }
      for (const candidate of result.candidates ?? []) {
        const url = publicCrawlCitationUrl(candidate.url)?.href;
        const quote = candidate.quote.trim(), speaker = candidate.speaker.trim();
        const domain = url ? candidateDomain(url) : '';
        if (!url || url.length > 2048 || quote.length < 10 || quote.length > 500 || speaker.length < 2 || speaker.length > 100 || !domain) continue;
        await client.query(`INSERT INTO topic_watch_candidates
          (id, topic_id, run_id, rule_key, trigger, source_kind, window_from, window_to, candidate_key, url, domain,
           quote, speaker, date_hint, state, created_at, updated_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'pending',$15,$15)
          ON CONFLICT(topic_id, candidate_key) DO UPDATE SET
            run_id=EXCLUDED.run_id, trigger=EXCLUDED.trigger, source_kind=EXCLUDED.source_kind, window_from=EXCLUDED.window_from,
            window_to=EXCLUDED.window_to, date_hint=EXCLUDED.date_hint, state='pending', attempts=0,
            next_attempt_at=NULL, last_reason=NULL, lease_token=NULL, lease_until=NULL,
            updated_at=EXCLUDED.updated_at, finished_at=NULL
          WHERE topic_watch_candidates.state IN ('rejected','restricted')
            AND topic_watch_candidates.finished_at IS NOT NULL
            AND topic_watch_candidates.updated_at < EXCLUDED.updated_at - interval '1 hour'`, [
          randomUUID(), work.id, work.runId, work.ruleKey, work.trigger, result.kind, old.from, old.to,
          candidateKey({ url, quote, speaker }), url, domain, quote, speaker, candidate.dateHint ?? null, timestamp,
        ]);
      }
      if (inserted) await client.query(`INSERT INTO topic_watch_analyses (topic_id, rule_key, day, state, attempts) VALUES ($1,$2,$3,'waiting',0)
        ON CONFLICT (topic_id,rule_key,day) DO UPDATE SET state='waiting', attempts=0`, [work.id, work.ruleKey, actualDay]);
      const { evidence: _evidence, candidates: _candidates, ...checkpoint } = result;
      const latest = { ...old, ...checkpoint, inserted, duplicates };
      const reasons = { ...old.reasons };
      for (const reason of Object.keys(result.reasons) as (keyof typeof reasons)[]) reasons[reason] = (reasons[reason] ?? 0) + (result.reasons[reason] ?? 0);
      const accumulated: TopicSourceCheckpoint = { ...latest, searched: old.searched || latest.searched,
        discovered: old.discovered + latest.discovered, blocked: old.blocked + latest.blocked,
        inserted: old.inserted + inserted, duplicates: old.duplicates + duplicates, reasons };
      await client.query('UPDATE topic_watch_attempts SET coverage=$2::jsonb WHERE id=$1', [work.attemptId, JSON.stringify([...coverage, latest])]);
      await client.query('UPDATE topic_watch_runs SET coverage=$2::jsonb WHERE id=$1', [run.id, JSON.stringify(run.coverage.map(item => item.kind === result.kind ? accumulated : item))]);
      return { accepted: true, inserted };
    });
  }

  async completeTopicCandidate(work: TopicCandidateWork, candidateId: string, completion: TopicCandidateCompletion): Promise<{ accepted: boolean; inserted: number }> {
    return topicTransaction(this.pool, async client => {
      const subscription = (await client.query<TopicRow>(`SELECT * FROM topic_subscriptions
        WHERE id=$1 AND owner_uid=$2 AND enabled AND version=$3 AND rule_key=$4 FOR UPDATE`,
      [work.id, work.ownerUid, work.version, work.ruleKey])).rows[0];
      if (!subscription) return { accepted: false, inserted: 0 };
      const candidate = (await client.query<CandidateRow>(`SELECT * FROM topic_watch_candidates
        WHERE id=$1 AND topic_id=$2 AND rule_key=$3 AND state='processing' AND lease_token=$4 AND lease_until>clock_timestamp() FOR UPDATE`,
      [candidateId, work.id, work.ruleKey, work.leaseToken])).rows[0];
      if (!candidate) return { accepted: false, inserted: 0 };
      const wall = (await client.query<{ wall: Date }>('SELECT clock_timestamp() AS wall')).rows[0].wall;
      let state: TopicCandidateState = completion.state;
      let attempts = candidate.attempts, nextAttemptAt: Date | null = null;
      if (completion.state === 'retrying') {
        attempts += 1;
        if (attempts >= TOPIC_CANDIDATE_ATTEMPTS) state = completion.domainOutcome === 'restricted' ? 'restricted' : 'rejected';
        else nextAttemptAt = new Date(wall.getTime() + TOPIC_CANDIDATE_RETRY_MS[attempts - 1]);
      } else if (completion.state === 'verified') {
        attempts += 1;
      } else {
        attempts += 1;
      }
      const finishedAt = state === 'retrying' ? null : wall;
      const evidence = state === 'verified' ? completion.evidence : undefined;
      if (state === 'verified' && !evidence) return { accepted: false, inserted: 0 };
      await client.query(`UPDATE topic_watch_candidates SET state=$2, attempts=$3, next_attempt_at=$4,
        last_reason=$5, lease_token=NULL, lease_until=NULL, updated_at=$6, finished_at=$7 WHERE id=$1`, [
        candidate.id, state, attempts, nextAttemptAt, completion.reason ?? null, wall, finishedAt,
      ]);
      await client.query(`INSERT INTO topic_watch_candidate_attempts
        (id, candidate_id, domain, source_kind, outcome, domain_outcome, reason, attempted_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [
        randomUUID(), candidate.id, candidate.domain, candidate.source_kind, state, completion.domainOutcome,
        completion.reason ?? null, wall,
      ]);
      await client.query(`INSERT INTO topic_watch_domain_health
        (domain, attempts, accessible, verified, restricted, transient, consecutive_restricted, last_reason, updated_at)
        VALUES ($1,0,0,0,0,0,0,NULL,$2) ON CONFLICT(domain) DO NOTHING`, [candidate.domain, wall]);
      const health = (await client.query<{
        attempts: number; accessible: number; verified: number; restricted: number; transient: number;
        consecutive_restricted: number; blocked_until: Date | null;
      }>('SELECT * FROM topic_watch_domain_health WHERE domain=$1 FOR UPDATE', [candidate.domain])).rows[0];
      const consecutive = completion.domainOutcome === 'accessible' ? 0
        : completion.domainOutcome === 'restricted' ? health.consecutive_restricted + 1 : health.consecutive_restricted;
      let blockedUntil = health.blocked_until;
      if (completion.domainOutcome === 'accessible') blockedUntil = null;
      else if (completion.domainOutcome === 'restricted') {
        if (consecutive >= 4) blockedUntil = new Date(wall.getTime() + 24 * 60 * 60_000);
        else if (consecutive === 3) blockedUntil = new Date(wall.getTime() + 6 * 60 * 60_000);
        else if (consecutive === 2) blockedUntil = new Date(wall.getTime() + 60 * 60_000);
      }
      await client.query(`UPDATE topic_watch_domain_health SET attempts=$2, accessible=$3, verified=$4,
        restricted=$5, transient=$6, consecutive_restricted=$7, blocked_until=$8, last_reason=$9, updated_at=$10
        WHERE domain=$1`, [
        candidate.domain, health.attempts + 1, health.accessible + (completion.domainOutcome === 'accessible' ? 1 : 0),
        health.verified + (state === 'verified' ? 1 : 0), health.restricted + (completion.domainOutcome === 'restricted' ? 1 : 0),
        health.transient + (completion.domainOutcome === 'transient' ? 1 : 0), consecutive, blockedUntil,
        completion.reason ?? null, wall,
      ]);
      let inserted = 0;
      if (evidence) {
        const actualDay = publicationDate(wall);
        const added = await client.query(`INSERT INTO topic_watch_entries
          (id, topic_id, evidence_key, rule_key, evidence, first_added_at, first_added_day, is_backfill)
          VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8) ON CONFLICT(topic_id,evidence_key) DO NOTHING`, [
          randomUUID(), work.id, evidence.evidenceKey, work.ruleKey, JSON.stringify(evidence),
          wall, actualDay, candidate.trigger !== 'daily' && evidence.publishedDay < actualDay,
        ]);
        inserted = added.rowCount ?? 0;
        if (inserted) await client.query(`INSERT INTO topic_watch_analyses (topic_id, rule_key, day, state, attempts)
          VALUES ($1,$2,$3,'waiting',0) ON CONFLICT (topic_id,rule_key,day) DO UPDATE SET state='waiting', attempts=0`,
        [work.id, work.ruleKey, actualDay]);
      }
      if (candidate.run_id && state !== 'retrying') {
        const run = (await client.query<{ coverage: TopicSourceCheckpoint[] }>(
          'SELECT coverage FROM topic_watch_runs WHERE id=$1 AND topic_id=$2 AND rule_key=$3 FOR UPDATE',
          [candidate.run_id, work.id, work.ruleKey],
        )).rows[0];
        if (run) {
          const coverage = applyTopicCandidateOutcome(run.coverage, candidate, state, inserted);
          if (coverage.some((source, index) => source !== run.coverage[index])) {
            await client.query('UPDATE topic_watch_runs SET coverage=$2::jsonb WHERE id=$1', [
              candidate.run_id, JSON.stringify(coverage),
            ]);
          }
        }
      }
      return { accepted: true, inserted };
    });
  }

  async releaseTopicCandidateWork(work: TopicCandidateWork): Promise<void> {
    await topicTransaction(this.pool, async client => {
      await client.query('DELETE FROM topic_watch_worker_slot WHERE lease_token=$1', [work.leaseToken]);
      await client.query(`UPDATE topic_watch_candidates SET state='retrying', next_attempt_at=clock_timestamp(),
        lease_token=NULL, lease_until=NULL, updated_at=clock_timestamp()
        WHERE topic_id=$1 AND lease_token=$2 AND state='processing'`, [work.id, work.leaseToken]);
    });
  }

  async readPendingTopicAnalysis(work: TopicWork): Promise<TopicAnalysisInput | null> {
    return topicTransaction(this.pool, async client => {
      if (!await this.lockWork(client, work)) return null;
      const today = publicationDate((await client.query<{ written_at: Date }>('SELECT clock_timestamp() AS written_at')).rows[0].written_at);
      const pending = (await client.query<{ day: string }>(`SELECT day FROM topic_watch_analyses WHERE topic_id=$1 AND rule_key=$2
        AND state IN ('waiting','failed') AND attempts < $5
        AND day BETWEEN $3 AND $4 ORDER BY day LIMIT 1`, [work.id, work.ruleKey, shiftTopicDay(today, -6), today, TOPIC_ANALYSIS_ATTEMPTS])).rows[0];
      if (!pending) return null;
      const { day } = pending;
      const sample = (from: string, to: string) => client.query<TopicAnalysisEvidence>(`SELECT id AS "entryId", evidence->>'speaker' AS speaker,
        evidence->>'quote' AS quote, evidence->>'publishedDay' AS "publishedDay", evidence->>'sourcePublishedAt' AS "sourcePublishedAt",
        evidence->>'kind' AS kind
        FROM topic_watch_entries WHERE topic_id=$1 AND rule_key=$2 AND first_added_day BETWEEN $3 AND $4
        ORDER BY first_added_at DESC, id DESC LIMIT 21`, [work.id, work.ruleKey, from, to]);
      const current = (await sample(day, day)).rows;
      const prior = (await sample(shiftTopicDay(day, -7), shiftTopicDay(day, -1))).rows;
      return current.length ? { query: work.query, day, current: current.slice(0, 20), prior: prior.slice(0, 20), truncated: current.length > 20 || prior.length > 20 } : null;
    });
  }

  async saveTopicAnalysis(work: TopicWork, analysis: TopicDailyAnalysis): Promise<boolean> {
    return topicTransaction(this.pool, async client => {
      if (!await this.lockWork(client, work)) return false;
      if (analysis.state === 'ready' && analysis.lastGood?.highlights.length) {
        const ids = [...new Set(analysis.lastGood.highlights.flatMap(item => item.evidenceIds))];
        const valid = await client.query(`SELECT id FROM topic_watch_entries WHERE topic_id=$1 AND rule_key=$2
          AND id=ANY($3::uuid[]) AND first_added_day BETWEEN $4 AND $5`, [work.id, work.ruleKey, ids, shiftTopicDay(analysis.day, -7), analysis.day]);
        if (!ids.length || valid.rowCount !== ids.length) return false;
      } else if (analysis.state !== 'failed' || analysis.lastGood) return false;
      const saved = await client.query(`UPDATE topic_watch_analyses SET state=$4, last_good=coalesce($5::jsonb,last_good), attempts=attempts+1
        WHERE topic_id=$1 AND rule_key=$2 AND day=$3 AND state IN ('waiting','failed') AND attempts < $6`, [work.id, work.ruleKey, analysis.day, analysis.state,
        analysis.lastGood ? JSON.stringify(analysis.lastGood) : null, TOPIC_ANALYSIS_ATTEMPTS]);
      return saved.rowCount === 1;
    });
  }

  async finishTopicWork(work: TopicWork, now: Date): Promise<boolean> {
    return topicTransaction(this.pool, async client => {
      const run = await this.lockWork(client, work);
      // Even revoked work may release its own anonymous slot once its I/O has finished.
      await client.query('DELETE FROM topic_watch_worker_slot WHERE lease_token=$1', [work.leaseToken]);
      if (!run) return false;
      const status = summarizeTopicCoverage(run.coverage);
      await client.query('UPDATE topic_watch_runs SET status=$2, finished_at=$3, lease_until=NULL, lease_token=NULL WHERE id=$1', [work.runId, status, now]);
      await client.query('UPDATE topic_watch_attempts SET status=$2, finished_at=$3 WHERE id=$1', [work.attemptId, status, now]);
      return true;
    });
  }
}

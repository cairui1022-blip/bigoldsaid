import { randomUUID } from 'node:crypto';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Pool, PoolClient } from 'pg';
import { CORE_MAX_ATTEMPTS, CORE_RUN_CANDIDATE_PREVIEW, CORE_RUN_PAGE_SIZE, type CandidateState, type CoreCandidatePage, type CoreConfigurationFailure, type CorePlatform, type CoreQueueStatus, type CoreRunLog, type CoreRunLogPage, type CoreSource, type CoreSourceChange, type CoreSourcePatch, type DiscoveredItem, type DiscoveryLease, type FailureCode, type VerificationLease, type VerificationResult } from '../types/coreSourceSync.ts';
import { writePublishedCrawlViewpoint } from '../lib/crawlPublication.ts';
import { nextTranscriptCheckAt, transcriptRecheckDeadline } from '../lib/coreSourceVerification.ts';
import { publicationDate } from '../lib/publicationWindow.ts';
import type { CrawlLogDayOverview } from '../lib/crawlLogDay.ts';
import { invalidatePublicReadCache } from '../lib/serverCache.ts';
import { ensureCoreSourceSyncSchema } from './coreSourceSyncMigrations.ts';
import { sourceIngestionLock } from './index.ts';
import * as schema from './schema.ts';
import { topicTransaction } from './topicWatchMigrations.ts';

const ALL_PLATFORMS: CorePlatform[] = ['x', 'youtube'];
const LEASE_MS = 5 * 60_000;
const INITIAL_MS = 72 * 60 * 60_000;
const SOURCE_COLUMNS = 's.id,s.platform,s.name,s.handle,s.platform_id AS "platformId",s.leader_id AS "leaderId",s.verified,s.state';
const CANDIDATE_COLUMNS = `c.id,c.title,c.source_url AS "sourceUrl",c.evidence_url AS "evidenceUrl",(c.uploaded_at AT TIME ZONE 'Asia/Shanghai')::date::text AS "uploadDay",
  c.source_day::text AS "sourceDay",c.ingested_day::text AS "ingestedDay",c.state,c.reason,c.next_at AS "nextAt",c.manual_day::text AS "manualDay",c.viewpoint_ids AS "viewpointIds"`;
type LockedRun = { source: CoreSource; attemptAt: Date };

export class CoreSourceSyncRepository {
  private ready?: Promise<void>;
  private readonly pool: Pool;
  private readonly clock: () => Date;
  constructor(pool: Pool, clock: () => Date = () => new Date()) { this.pool = pool; this.clock = clock; }

  ensureReady(): Promise<void> {
    return this.ready ??= ensureCoreSourceSyncSchema(this.pool).catch(err => { this.ready = undefined; throw err; });
  }

  async listSources(): Promise<CoreSource[]> {
    return (await this.pool.query<CoreSource>(`SELECT ${SOURCE_COLUMNS} FROM core_sync_sources s ORDER BY s.platform,s.name,s.id`)).rows;
  }

  async updateSource(id: string, patch: CoreSourcePatch): Promise<CoreSourceChange> {
    try {
      return await topicTransaction(this.pool, async client => {
        const { rows: [source] } = await client.query<CoreSource>(`SELECT ${SOURCE_COLUMNS} FROM core_sync_sources s WHERE s.id=$1 FOR UPDATE`, [id]);
        if (!source) return { status: 'not_found' };
        const binding = patch.binding;
        if (binding && (source.platform === 'x'
          ? !/^\d{1,20}$/.test(binding.platformId) || !/^@[A-Za-z0-9_]{1,15}$/.test(binding.handle ?? '') || !binding.leaderId
          : !/^UC[A-Za-z0-9_-]{22}$/.test(binding.platformId) || binding.handle !== null || binding.leaderId !== null)) return { status: 'invalid_binding' };
        const leader = binding ? binding.leaderId : source.leaderId;
        if ((binding || patch.state === 'enabled') && leader && !(await client.query('SELECT id FROM leaders WHERE id=$1 FOR KEY SHARE', [leader])).rowCount) {
          return { status: 'invalid_binding' };
        }
        const state = patch.state ?? source.state;
        const platformId = binding?.platformId ?? source.platformId;
        const handle = binding ? binding.handle : source.handle;
        const verified = binding?.confirmed ?? source.verified;
        if (state === 'enabled' && (!verified || !platformId || (source.platform === 'x' && (!leader || !handle)))) return { status: 'unverified' };
        const changed = platformId !== source.platformId || leader !== source.leaderId || handle?.toLowerCase() !== source.handle?.toLowerCase();
        if (changed && (await client.query('SELECT 1 FROM core_sync_runs WHERE source_id=$1 AND attempt>0 LIMIT 1', [id])).rowCount) {
          return { status: 'binding_locked' };
        }
        const { rows: [updated] } = await client.query<CoreSource>(`UPDATE core_sync_sources AS s SET platform_id=$2,handle=$3,leader_id=$4,verified=$5,state=$6
          WHERE s.id=$1 RETURNING ${SOURCE_COLUMNS}`, [id, platformId, handle, leader, verified, state]);
        if (state === 'paused' && source.state !== 'paused') {
          await client.query(`UPDATE core_sync_attempts a SET ended_at=now(),status='failed',failure='paused'
            FROM core_sync_runs r WHERE r.source_id=$1 AND r.id=a.run_id AND r.attempt=a.number AND r.status='running'`, [id]);
          await client.query(`UPDATE core_sync_runs SET lease_token=NULL,lease_until=NULL,next_at=CASE WHEN attempt < $2 THEN now() ELSE NULL END,ended_at=now(),
            status=CASE WHEN discovered>0 THEN 'partial' ELSE 'failed' END,failure='paused' WHERE source_id=$1 AND status='running'`, [id, CORE_MAX_ATTEMPTS]);
          await client.query('UPDATE core_sync_candidates SET lease_token=NULL,lease_until=NULL WHERE source_id=$1 AND lease_token IS NOT NULL', [id]);
        }
        return { status: 'updated', source: updated };
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505') return { status: 'binding_in_use' };
      throw error;
    }
  }

  async listRunLogs(day: string, page: number): Promise<CoreRunLogPage> {
    const { rows: [result] } = await this.pool.query<{ items: CoreRunLog[]; total: number; overview: CrawlLogDayOverview }>(`
      WITH daily AS (
        SELECT r.*, row_number() OVER (ORDER BY r.source_id) AS ordinal, r.status IN ('failed','partial') AS is_anomaly,
          COALESCE((SELECT sum(c.published_count) FROM core_sync_candidates c WHERE c.run_id=r.id),0)::int AS published
        FROM core_sync_runs r WHERE r.scheduled_day=$1::date
      ), selected AS (
        SELECT * FROM daily ORDER BY source_id LIMIT $2 OFFSET $3
      ), logs AS (
        SELECT r.id,r.source_id AS "sourceId",r.scheduled_day::text AS day,r.status,r.failure,r.started_at AS "startedAt",
          r.last_attempt_at AS "lastAttemptAt",r.ended_at AS "endedAt",r.next_at AS "nextAt",r.attempt,r.discovered,
          (r.duplicates + counts.duplicates)::int AS duplicates,r.published,counts.missing,r.manual_day::text AS "manualDay",
          r.checkpoint_recovered AS "checkpointRecovered",
          COALESCE((SELECT jsonb_agg(jsonb_build_object('number',a.number,'startedAt',a.started_at,'endedAt',a.ended_at,
            'status',a.status,'failure',a.failure) ORDER BY a.number DESC) FROM (SELECT * FROM core_sync_attempts a0
              WHERE a0.run_id=r.id ORDER BY a0.number DESC LIMIT 20) a),'[]'::jsonb) AS attempts,
          COALESCE((SELECT jsonb_agg(to_jsonb(entries) - 'sort_at' ORDER BY entries.sort_at DESC,entries.id)
            FROM (SELECT ${CANDIDATE_COLUMNS}, c.uploaded_at AS sort_at FROM core_sync_candidates c
              WHERE c.run_id=r.id ORDER BY c.uploaded_at DESC,c.id LIMIT $4) entries),'[]'::jsonb) AS candidates
        FROM selected r CROSS JOIN LATERAL (SELECT
          count(*) FILTER (WHERE state IN ('missing_evidence','retryable'))::int AS missing,
          count(*) FILTER (WHERE state='duplicate')::int AS duplicates FROM core_sync_candidates WHERE run_id=r.id) counts
      ) SELECT COALESCE((SELECT jsonb_agg(to_jsonb(logs) ORDER BY "sourceId") FROM logs),'[]'::jsonb) AS items,
        count(*)::int AS total,
        jsonb_build_object('count',count(*),'anomalies',count(*) FILTER (WHERE is_anomaly),
          'discovered',COALESCE(sum(discovered),0),'output',COALESCE(sum(published),0),
          'firstAnomalyPage',((min(ordinal) FILTER (WHERE is_anomaly) - 1) / $2::int + 1)::int) AS overview
      FROM daily`,
      [day, CORE_RUN_PAGE_SIZE, (page - 1) * CORE_RUN_PAGE_SIZE, CORE_RUN_CANDIDATE_PREVIEW]);
    return { ...result, page };
  }

  async listCandidates(runId: string, page: number): Promise<CoreCandidatePage | null> {
    const { rows: [result] } = await this.pool.query<{ items: CoreCandidatePage['items']; total: number }>(`
      SELECT COALESCE((SELECT jsonb_agg(to_jsonb(entries) - 'sort_at' ORDER BY entries.sort_at DESC,entries.id)
        FROM (SELECT ${CANDIDATE_COLUMNS}, c.uploaded_at AS sort_at FROM core_sync_candidates c WHERE c.run_id=r.id
          ORDER BY c.uploaded_at DESC,c.id LIMIT $2 OFFSET $3) entries),'[]'::jsonb) AS items,
        (SELECT count(*)::int FROM core_sync_candidates WHERE run_id=r.id) AS total FROM core_sync_runs r WHERE r.id=$1`,
      [runId, CORE_RUN_CANDIDATE_PREVIEW, (page - 1) * CORE_RUN_CANDIDATE_PREVIEW]);
    return result ? { ...result, page } : null;
  }

  scheduleRetry(id: string, platforms: CorePlatform[], now = new Date()) { return this.scheduleManual('run', id, platforms, now); }
  scheduleRecheck(id: string, platforms: CorePlatform[], now = new Date()) { return this.scheduleManual('candidate', id, platforms, now); }

  private async scheduleManual(kind: 'run' | 'candidate', id: string, platforms: CorePlatform[], now: Date): Promise<CoreQueueStatus> {
    const table = kind === 'run' ? 'core_sync_runs' : 'core_sync_candidates';
    const day = publicationDate(now);
    return topicTransaction(this.pool, async client => {
      const { rows: [source] } = await client.query<CoreSource>(`SELECT ${SOURCE_COLUMNS}
        FROM ${table} q JOIN core_sync_sources s ON s.id=q.source_id WHERE q.id=$1 FOR UPDATE OF s`, [id]);
      if (!source) return 'not_found';
      if (!platforms.includes(source.platform)) return 'platform_disabled';
      if (source.state !== 'enabled') return 'not_eligible';
      const { rows: [row] } = await client.query<{ status: string; lease: Date | null; nextAt: Date | null; manualDay: string | null }>(`
        SELECT ${kind === 'run' ? 'status' : 'state AS status'},lease_until AS lease,next_at AS "nextAt",manual_day::text AS "manualDay"
        FROM ${table} WHERE id=$1 FOR UPDATE`, [id]);
      if (row.manualDay === day) return 'already_queued';
      if (!['failed', 'partial', 'missing_evidence', 'retryable'].includes(row.status) || (row.lease && row.lease > now)) return 'not_eligible';
      await client.query(`UPDATE ${table} SET manual_day=$2::date,next_at=${kind === 'candidate' ? 'GREATEST(LEAST(next_at,$3),hold_until)' : 'LEAST(next_at,$3)'},lease_until=NULL,lease_token=NULL
        ${kind === 'candidate' ? ',verification_attempt=0,transcript_deadline=NULL' : ''} WHERE id=$1`, [id, day, now]);
      return 'queued';
    });
  }

  async enqueueDay(day: string, platforms: CorePlatform[]): Promise<number> {
    const { rowCount } = await this.pool.query(`
      INSERT INTO core_sync_runs(source_id,scheduled_day)
      SELECT id,$1::date FROM core_sync_sources WHERE state='enabled' AND platform=ANY($2::text[])
      ON CONFLICT(source_id,scheduled_day) DO UPDATE SET status='pending',failure=NULL,ended_at=NULL
        WHERE core_sync_runs.status='failed' AND core_sync_runs.attempt=0
          AND core_sync_runs.failure IN ('missing_credentials','budget_unconfigured')`, [day, platforms]);
    return rowCount ?? 0;
  }

  async recordBlockedDay(day: string, platform: CorePlatform, reason: CoreConfigurationFailure, now: Date): Promise<void> {
    await this.pool.query(`INSERT INTO core_sync_runs(source_id,scheduled_day,status,failure,ended_at)
      SELECT id,$1::date,'failed',$3,$4 FROM core_sync_sources WHERE state='enabled' AND platform=$2
      ON CONFLICT(source_id,scheduled_day) DO UPDATE SET status='failed',failure=EXCLUDED.failure,ended_at=EXCLUDED.ended_at
        WHERE core_sync_runs.attempt=0 AND (core_sync_runs.status='pending' OR
          (core_sync_runs.failure IN ('missing_credentials','budget_unconfigured') AND core_sync_runs.failure<>EXCLUDED.failure))`,
      [day, platform, reason, now]);
  }

  async reserveRequest(platform: CorePlatform, day: string, cost: number, limit: number): Promise<boolean> {
    if (!Number.isSafeInteger(cost) || !Number.isSafeInteger(limit) || cost <= 0 || limit < cost) return false;
    const { rowCount } = await this.pool.query(`INSERT INTO core_sync_request_budgets(platform,budget_day,used) VALUES($1,$2,$3)
      ON CONFLICT(platform,budget_day) DO UPDATE SET used=core_sync_request_budgets.used+EXCLUDED.used
      WHERE core_sync_request_budgets.used <= $4 - EXCLUDED.used`, [platform, day, cost, limit]);
    return rowCount === 1;
  }

  async claimDue(now: Date, platforms: CorePlatform[] = ALL_PLATFORMS): Promise<DiscoveryLease | null> {
    return topicTransaction(this.pool, async client => {
      type Due = CoreSource & { runId: string; day: string; cursor: string | null; attempt: number; initialSince: Date | null; runStatus: string };
      const { rows: [selected] } = await client.query<Due>(`
        SELECT ${SOURCE_COLUMNS}, s.cursor, s.initial_since AS "initialSince", r.id AS "runId", r.scheduled_day::text AS day, r.attempt, r.status AS "runStatus"
        FROM core_sync_sources s JOIN LATERAL (
          SELECT * FROM core_sync_runs r WHERE r.source_id=s.id
          AND r.scheduled_day <= ($1::timestamptz AT TIME ZONE 'Asia/Shanghai')::date
          AND (r.status='pending' OR (r.status='running' AND r.lease_until<=$1) OR r.next_at<=$1)
          ORDER BY r.scheduled_day, r.id LIMIT 1
        ) r ON true
        WHERE s.state='enabled' AND s.platform=ANY($2::text[]) AND (s.backoff_until IS NULL OR s.backoff_until<=$1) AND NOT EXISTS (
          SELECT 1 FROM core_sync_runs busy WHERE busy.source_id=s.id AND busy.status='running' AND busy.lease_until>$1
        )
        ORDER BY r.scheduled_day, s.id LIMIT 1 FOR UPDATE OF s SKIP LOCKED`, [now, platforms]);
      if (!selected) return null;
      const { runId, day, cursor, attempt, initialSince: frozen, runStatus, ...source } = selected;
      if (runStatus === 'running' && attempt >= CORE_MAX_ATTEMPTS) {
        const expired = await client.query(`UPDATE core_sync_runs SET status=CASE WHEN discovered>0 THEN 'partial' ELSE 'failed' END,
          failure='interrupted', lease_token=NULL,lease_until=NULL,next_at=NULL,ended_at=$2 WHERE id=$1 AND status='running' AND lease_until<=$2`, [runId, now]);
        if (expired.rowCount) await client.query(`UPDATE core_sync_attempts SET status='failed',failure='interrupted',ended_at=$2 WHERE run_id=$1 AND status='running'`, [runId, now]);
        return null;
      }
      // Recheck after taking the source lock: a concurrent transaction may have committed after the SELECT snapshot.
      const { rowCount } = await client.query(`UPDATE core_sync_runs AS r SET status='running',lease_token=$2,
        lease_until=$3,next_at=NULL,started_at=COALESCE(r.started_at,$4),last_attempt_at=$4,ended_at=NULL,attempt=r.attempt+1
        WHERE r.id=$1 AND (r.status='pending' OR (r.status='running' AND r.lease_until<=$4) OR r.next_at<=$4)
          AND NOT EXISTS (SELECT 1 FROM core_sync_runs busy WHERE busy.source_id=r.source_id AND busy.status='running' AND busy.lease_until>$4)`,
        [runId, randomUUID(), new Date(now.getTime() + LEASE_MS), now]);
      if (!rowCount) return null;
      const { rows: [live] } = await client.query<{ token: string; attempt: number }>('SELECT lease_token AS token,attempt FROM core_sync_runs WHERE id=$1', [runId]);
      await client.query(`UPDATE core_sync_attempts SET status='failed',failure='interrupted',ended_at=$2 WHERE run_id=$1 AND status='running'`, [runId, now]);
      await client.query('INSERT INTO core_sync_attempts(run_id,number,started_at) VALUES($1,$2,$3)', [runId, live.attempt, now]);
      const initialSince = frozen ?? new Date(now.getTime() - INITIAL_MS);
      if (!frozen) await client.query('UPDATE core_sync_sources SET initial_since=$2 WHERE id=$1', [source.id, initialSince]);
      return { source, cursor, initialSince, runId, day, leaseToken: live.token, attempt: Math.max(attempt + 1, live.attempt) };
    });
  }

  private async lockRun(client: PoolClient, lease: DiscoveryLease): Promise<LockedRun | null> {
    const { rows: [source] } = await client.query<CoreSource>(`SELECT ${SOURCE_COLUMNS} FROM core_sync_sources s WHERE s.id=$1 FOR UPDATE`, [lease.source.id]);
    if (!source || source.state !== 'enabled' || source.platformId !== lease.source.platformId || source.leaderId !== lease.source.leaderId) return null;
    const { rows: [run] } = await client.query<{ attemptAt: Date; expires: Date }>(`SELECT last_attempt_at AS "attemptAt", lease_until AS expires FROM core_sync_runs
      WHERE id=$1 AND source_id=$2 AND lease_token=$3 AND status='running' FOR UPDATE`, [lease.runId, source.id, lease.leaseToken]);
    return run?.expires && run.expires > this.clock() ? { source, attemptAt: run.attemptAt } : null;
  }

  async commitDiscovery(lease: DiscoveryLease, items: DiscoveredItem[], nextCursor: string | null, complete: boolean,
    failure: FailureCode = 'incomplete', nextAt: Date | null = null, holdUntil: Date | null = null, checkpointRecovered = false): Promise<boolean> {
    return topicTransaction(this.pool, async client => {
      const locked = await this.lockRun(client, lease);
      if (!locked) return false;
      if (holdUntil) await client.query('UPDATE core_sync_sources SET backoff_until=GREATEST(backoff_until,$2) WHERE id=$1', [locked.source.id, holdUntil]);
      let added = 0;
      let repeats = 0;
      for (const item of items) {
        if (item.platform !== locked.source.platform || item.authorPlatformId !== locked.source.platformId) throw new Error('source_mismatch');
        const result = await client.query(`INSERT INTO core_sync_candidates(source_id,run_id,platform,content_id,author_platform_id,source_url,uploaded_at,title,body,discovered_at,next_at)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10) ON CONFLICT(platform,content_id) DO NOTHING`,
          [locked.source.id, lease.runId, item.platform, item.contentId, item.authorPlatformId, item.sourceUrl, item.uploadedAt,
            item.title, item.text, locked.attemptAt]);
        if (result.rowCount) added++; else repeats++;
      }
      if (complete && nextCursor !== null) {
        await client.query('UPDATE core_sync_sources SET cursor=$2 WHERE id=$1', [locked.source.id, nextCursor]);
      }
      await client.query(`UPDATE core_sync_runs SET lease_token=NULL,lease_until=NULL,ended_at=GREATEST(now(),last_attempt_at),next_at=$2,
        failure=$3,discovered=discovered+$4,duplicates=duplicates+$5,checkpoint_recovered=checkpoint_recovered OR ($6 AND $7),
        status=CASE WHEN $6 THEN CASE WHEN discovered+$4>0 THEN 'new_items' ELSE 'no_updates' END
          WHEN discovered+$4>0 THEN 'partial' ELSE 'failed' END WHERE id=$1`,
        [lease.runId, complete ? null : nextAt, complete ? null : failure, added, repeats, complete, checkpointRecovered]);
      await client.query(`UPDATE core_sync_attempts a SET ended_at=r.ended_at,status=r.status,failure=r.failure
        FROM core_sync_runs r WHERE r.id=$1 AND a.run_id=r.id AND a.number=r.attempt`, [lease.runId]);
      return true;
    });
  }

  markDiscoveryFailure(lease: DiscoveryLease, code: FailureCode, nextAt: Date | null, holdUntil: Date | null = null) {
    return this.commitDiscovery(lease, [], null, false, code, nextAt, holdUntil);
  }

  async claimVerification(now: Date, platforms: CorePlatform[] = ALL_PLATFORMS): Promise<VerificationLease | null> {
    // Expire the schedule without holding candidate locks while acquiring a source lock below.
    if (platforms.includes('youtube')) await this.pool.query(`UPDATE core_sync_candidates SET next_at=NULL,lease_token=NULL,lease_until=NULL
      WHERE platform='youtube' AND next_at IS NOT NULL AND transcript_deadline<=$1 AND (lease_until IS NULL OR lease_until<=$1)`, [now]);
    return topicTransaction(this.pool, async client => {
      type Due = CoreSource & { candidateId: string; runId: string; contentId: string; authorPlatformId: string; sourceUrl: string;
        uploadedAt: Date; title: string; text: string; discoveredAt: Date; attempt: number; transcriptChecks: number; candidateState: CandidateState };
      const { rows: [row] } = await client.query<Due>(`SELECT ${SOURCE_COLUMNS}, c.id AS "candidateId", c.run_id AS "runId", c.content_id AS "contentId",
        c.author_platform_id AS "authorPlatformId", c.source_url AS "sourceUrl", c.uploaded_at AS "uploadedAt", c.title,c.body AS text,
        c.discovered_at AS "discoveredAt",c.verification_attempt AS attempt,c.transcript_checks AS "transcriptChecks",c.state AS "candidateState"
        FROM core_sync_sources s JOIN LATERAL (
          SELECT * FROM core_sync_candidates c0 WHERE c0.source_id=s.id AND c0.author_platform_id=s.platform_id
          AND c0.platform=ANY($2::text[]) AND c0.next_at<=$1 AND (c0.hold_until IS NULL OR c0.hold_until<=$1)
          AND (c0.transcript_deadline IS NULL OR c0.transcript_deadline>$1)
          AND (c0.lease_until IS NULL OR c0.lease_until<=$1) ORDER BY c0.next_at,c0.id LIMIT 1
        ) c ON true WHERE s.state='enabled'
        ORDER BY c.next_at,c.id LIMIT 1 FOR UPDATE OF s SKIP LOCKED`, [now, platforms]);
      if (!row) return null;
      const { candidateId, runId, contentId, authorPlatformId, sourceUrl, uploadedAt, title, text, discoveredAt, attempt, transcriptChecks, candidateState, ...source } = row;
      if (attempt >= CORE_MAX_ATTEMPTS) {
        await client.query(`UPDATE core_sync_candidates SET state='retryable',reason='interrupted',next_at=NULL,lease_token=NULL,lease_until=NULL
          WHERE id=$1 AND verification_attempt >= $3 AND next_at<=$2 AND (lease_until IS NULL OR lease_until<=$2)`, [candidateId, now, CORE_MAX_ATTEMPTS]);
        return null;
      }
      const token = randomUUID();
      const claimed = await client.query(`UPDATE core_sync_candidates SET lease_token=$2,lease_until=$3,verification_attempt=verification_attempt+1
        WHERE id=$1 AND next_at<=$4 AND (hold_until IS NULL OR hold_until<=$4) AND (lease_until IS NULL OR lease_until<=$4)
        AND (transcript_deadline IS NULL OR transcript_deadline>$4) AND state=$5 AND verification_attempt=$6`, [candidateId, token, new Date(now.getTime() + LEASE_MS), now, candidateState, attempt]);
      if (!claimed.rowCount) return null;
      return { id: candidateId, runId, token, source, item: { platform: source.platform, contentId, authorPlatformId, sourceUrl,
        uploadedAt: uploadedAt.toISOString(), title, text }, discoveredAt, attempt: attempt + 1,
        transcriptChecks: transcriptChecks + (candidateState === 'missing_evidence' ? 1 : 0) };
    });
  }

  async finishVerification(lease: VerificationLease, result: VerificationResult, now: Date): Promise<boolean> {
    let published = 0;
    const applied = await topicTransaction(this.pool, async client => {
      const { rows: [source] } = await client.query<CoreSource>(`SELECT ${SOURCE_COLUMNS} FROM core_sync_sources s WHERE s.id=$1 FOR UPDATE`, [lease.source.id]);
      if (!source || source.state !== 'enabled' || source.platformId !== lease.source.platformId || source.leaderId !== lease.source.leaderId) return false;
      const { rows: [active] } = await client.query<{ expires: Date }>(`SELECT lease_until AS expires FROM core_sync_candidates WHERE id=$1 AND source_id=$2 AND lease_token=$3 FOR UPDATE`, [lease.id, source.id, lease.token]);
      if (!active?.expires || active.expires <= this.clock() || active.expires <= now) return false;
      const ids: string[] = [];
      let state: CandidateState;
      let next: Date | null = null;
      let reason: string | null = null;
      let evidenceUrl: string | null = null;
      let sourceDay: string | null = null;
      if (result.kind === 'verified') {
        const transactionDb = drizzle(client, { schema });
        await transactionDb.execute(sourceIngestionLock);
        if (active.expires <= this.clock()) return false;
        evidenceUrl = result.evidenceUrl;
        for (const view of result.views) {
          const publication = await writePublishedCrawlViewpoint(transactionDb, view, view.embedding ?? null, { now, exactContent: true });
          ids.push(publication.viewpointId);
          if (publication.status === 'published') published++;
        }
        state = published ? 'published' : 'duplicate';
        sourceDay = result.views[0]?.publishedAt ?? null;
      } else {
        state = result.kind;
        if ('reason' in result) reason = result.reason;
        if (result.kind === 'retryable') next = result.nextAt ?? null;
        if (result.kind === 'missing_evidence' && result.reason === 'missing_transcript' && source.platform === 'youtube' && lease.transcriptChecks < 3) {
          next = nextTranscriptCheckAt(lease.discoveredAt, now);
        }
      }
      const deadline = result.kind === 'missing_evidence' && result.reason === 'missing_transcript' && next
        ? transcriptRecheckDeadline(lease.discoveredAt) : null;
      await client.query(`UPDATE core_sync_candidates SET state=$2, reason=$3, next_at=$4, lease_token=NULL,lease_until=NULL,
        viewpoint_ids=$5, published_count=$6, evidence_url=$7, source_day=$8, ingested_day=$9, transcript_checks=$10, hold_until=$11,
        transcript_deadline=CASE WHEN $2='retryable' THEN transcript_deadline ELSE $12 END,
        verification_attempt=CASE WHEN $2='retryable' THEN verification_attempt ELSE 0 END WHERE id=$1`,
        [lease.id, state, reason, next, [...new Set(ids)], published, evidenceUrl, sourceDay, published ? publicationDate(now) : null,
          lease.transcriptChecks, result.kind === 'retryable' ? result.notBefore ?? null : null, deadline]);
      return true;
    });
    if (applied && published) invalidatePublicReadCache();
    return applied;
  }
}

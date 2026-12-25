import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import type { CorePlatform, CoreSource, DiscoveredItem, DiscoveryLease, FailureCode } from '../types/coreSourceSync.ts';
import { ensureCoreSourceSyncSchema } from './coreSourceSyncMigrations.ts';
import { topicTransaction } from './topicWatchMigrations.ts';

const ALL_PLATFORMS: CorePlatform[] = ['x', 'youtube'];
const LEASE_MS = 5 * 60_000;
const INITIAL_MS = 72 * 60 * 60_000;
const SOURCE_COLUMNS = 's.id,s.platform,s.name,s.handle,s.platform_id AS "platformId",s.leader_id AS "leaderId",s.verified,s.state';
type LockedRun = { source: CoreSource; attemptAt: Date };

export class CoreSourceSyncRepository {
  private ready?: Promise<void>;
  private readonly pool: Pool;
  constructor(pool: Pool) { this.pool = pool; }

  ensureReady(): Promise<void> {
    return this.ready ??= ensureCoreSourceSyncSchema(this.pool).catch(err => { this.ready = undefined; throw err; });
  }

  async enqueueDay(day: string, platforms: CorePlatform[]): Promise<number> {
    const { rowCount } = await this.pool.query(`
      INSERT INTO core_sync_runs(source_id,scheduled_day)
      SELECT id,$1::date FROM core_sync_sources WHERE state='enabled' AND platform=ANY($2::text[])
      ON CONFLICT(source_id,scheduled_day) DO NOTHING`, [day, platforms]);
    return rowCount ?? 0;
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
      type Due = CoreSource & { runId: string; day: string; cursor: string | null; attempt: number; initialSince: Date | null };
      const { rows: [selected] } = await client.query<Due>(`
        SELECT ${SOURCE_COLUMNS}, s.cursor, s.initial_since AS "initialSince", r.id AS "runId", r.scheduled_day::text AS day, r.attempt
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
      const { runId, day, cursor, attempt, initialSince: frozen, ...source } = selected;
      // Recheck after taking the source lock: a concurrent transaction may have committed after the SELECT snapshot.
      const { rowCount } = await client.query(`UPDATE core_sync_runs AS r SET status='running',lease_token=$2,
        lease_until=$3,next_at=NULL,started_at=COALESCE(r.started_at,$4),last_attempt_at=$4,ended_at=NULL,attempt=r.attempt+1
        WHERE r.id=$1 AND (r.status='pending' OR (r.status='running' AND r.lease_until<=$4) OR r.next_at<=$4)
          AND NOT EXISTS (SELECT 1 FROM core_sync_runs busy WHERE busy.source_id=r.source_id AND busy.status='running' AND busy.lease_until>$4)`,
        [runId, randomUUID(), new Date(now.getTime() + LEASE_MS), now]);
      if (!rowCount) return null;
      const { rows: [live] } = await client.query<{ token: string; attempt: number }>('SELECT lease_token AS token,attempt FROM core_sync_runs WHERE id=$1', [runId]);
      const initialSince = frozen ?? new Date(now.getTime() - INITIAL_MS);
      if (!frozen) await client.query('UPDATE core_sync_sources SET initial_since=$2 WHERE id=$1', [source.id, initialSince]);
      return { source, cursor, initialSince, runId, day, leaseToken: live.token, attempt: Math.max(attempt + 1, live.attempt) };
    });
  }

  private async lockRun(client: PoolClient, lease: DiscoveryLease): Promise<LockedRun | null> {
    const { rows: [source] } = await client.query<CoreSource>(`SELECT ${SOURCE_COLUMNS} FROM core_sync_sources s WHERE s.id=$1 FOR UPDATE`, [lease.source.id]);
    if (!source || source.state !== 'enabled' || source.platformId !== lease.source.platformId || source.leaderId !== lease.source.leaderId) return null;
    const { rows: [run] } = await client.query<{ attemptAt: Date }>(`SELECT last_attempt_at AS "attemptAt" FROM core_sync_runs
      WHERE id=$1 AND source_id=$2 AND lease_token=$3 AND status='running' FOR UPDATE`, [lease.runId, source.id, lease.leaseToken]);
    return run ? { source, attemptAt: run.attemptAt } : null;
  }

  async commitDiscovery(lease: DiscoveryLease, items: DiscoveredItem[], nextCursor: string | null, complete: boolean,
    failure: FailureCode = 'incomplete', nextAt: Date | null = null, holdUntil: Date | null = null): Promise<boolean> {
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
        failure=$3,discovered=discovered+$4,duplicates=duplicates+$5,
        status=CASE WHEN $6 THEN CASE WHEN discovered+$4>0 THEN 'new_items' ELSE 'no_updates' END
          WHEN discovered+$4>0 THEN 'partial' ELSE 'failed' END WHERE id=$1`,
        [lease.runId, complete ? null : nextAt, complete ? null : failure, added, repeats, complete]);
      return true;
    });
  }

  markDiscoveryFailure(lease: DiscoveryLease, code: FailureCode, nextAt: Date | null) {
    return this.commitDiscovery(lease, [], null, false, code, nextAt);
  }
}

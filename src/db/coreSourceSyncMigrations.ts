import type { Pool } from 'pg';
import { CORE_SOURCE_CATALOG } from '../lib/coreSourceCatalog.ts';
import { topicTransaction } from './topicWatchMigrations.ts';

export async function ensureCoreSourceSyncSchema(pool: Pool) {
  await topicTransaction(pool, async client => {
    await client.query('SELECT pg_advisory_xact_lock(983416, 20)');
    await client.query(`
      CREATE TABLE IF NOT EXISTS core_sync_sources (
        id text PRIMARY KEY, platform text NOT NULL CHECK (platform IN ('x','youtube')),
        name text NOT NULL, handle text, platform_id text, leader_id uuid,
        verified boolean NOT NULL DEFAULT false,
        state text NOT NULL DEFAULT 'unconfigured' CHECK (state IN ('unconfigured','enabled','paused')),
        cursor text, initial_since timestamptz,
        UNIQUE(platform, platform_id),
        CHECK (state <> 'enabled' OR (verified AND platform_id IS NOT NULL AND (platform<>'x' OR leader_id IS NOT NULL)))
      );
      ALTER TABLE core_sync_sources ADD COLUMN IF NOT EXISTS backoff_until timestamptz;
      CREATE TABLE IF NOT EXISTS core_sync_request_budgets (
        platform text NOT NULL, budget_day date NOT NULL, used integer NOT NULL,
        PRIMARY KEY(platform,budget_day)
      );
      CREATE TABLE IF NOT EXISTS core_sync_runs (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source_id text NOT NULL REFERENCES core_sync_sources(id),
        scheduled_day date NOT NULL, status text NOT NULL DEFAULT 'pending',
        lease_token uuid, lease_until timestamptz, next_at timestamptz,
        started_at timestamptz, last_attempt_at timestamptz, ended_at timestamptz,
        attempt integer NOT NULL DEFAULT 0, failure text,
        discovered integer NOT NULL DEFAULT 0, duplicates integer NOT NULL DEFAULT 0,
        UNIQUE(source_id, scheduled_day)
      );
      ALTER TABLE core_sync_runs ADD COLUMN IF NOT EXISTS manual_day date;
      ALTER TABLE core_sync_runs ADD COLUMN IF NOT EXISTS checkpoint_recovered boolean NOT NULL DEFAULT false;
      CREATE TABLE IF NOT EXISTS core_sync_attempts (
        run_id uuid NOT NULL REFERENCES core_sync_runs(id), number integer NOT NULL,
        started_at timestamptz NOT NULL, ended_at timestamptz, status text NOT NULL DEFAULT 'running', failure text,
        PRIMARY KEY (run_id, number)
      );
      CREATE INDEX IF NOT EXISTS core_sync_run_day ON core_sync_runs (scheduled_day DESC, source_id);
      CREATE TABLE IF NOT EXISTS core_sync_candidates (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source_id text NOT NULL REFERENCES core_sync_sources(id),
        run_id uuid NOT NULL REFERENCES core_sync_runs(id),
        platform text NOT NULL, content_id text NOT NULL, author_platform_id text NOT NULL,
        source_url text NOT NULL, uploaded_at timestamptz NOT NULL, title text NOT NULL, body text NOT NULL,
        discovered_at timestamptz NOT NULL, state text NOT NULL DEFAULT 'pending', reason text,
        verification_attempt integer NOT NULL DEFAULT 0, transcript_checks integer NOT NULL DEFAULT 0,
        next_at timestamptz, lease_token uuid, lease_until timestamptz,
        source_day date, ingested_day date, viewpoint_ids uuid[] NOT NULL DEFAULT '{}',
        UNIQUE(platform, content_id)
      );
      ALTER TABLE core_sync_candidates ADD COLUMN IF NOT EXISTS evidence_url text;
      ALTER TABLE core_sync_candidates ADD COLUMN IF NOT EXISTS published_count integer NOT NULL DEFAULT 0;
      ALTER TABLE core_sync_candidates ADD COLUMN IF NOT EXISTS manual_day date;
      ALTER TABLE core_sync_candidates ADD COLUMN IF NOT EXISTS hold_until timestamptz;
      ALTER TABLE core_sync_candidates ADD COLUMN IF NOT EXISTS transcript_deadline timestamptz;
      CREATE INDEX IF NOT EXISTS core_sync_candidate_run ON core_sync_candidates(run_id);
      CREATE INDEX IF NOT EXISTS core_sync_candidate_due ON core_sync_candidates(next_at, discovered_at);
      CREATE INDEX IF NOT EXISTS core_sync_candidate_source_next ON core_sync_candidates(source_id, next_at) WHERE next_at IS NOT NULL;
    `);
    for (const row of CORE_SOURCE_CATALOG) {
      await client.query(`INSERT INTO core_sync_sources(id,platform,name,handle) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING`,
        [row.id, row.platform, row.name, row.handle]);
    }
  });
}

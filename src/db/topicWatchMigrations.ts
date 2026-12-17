import type { Pool, PoolClient } from 'pg';

export async function topicTransaction<T>(pool: Pool, run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let disconnected = false;
  try {
    await client.query('BEGIN');
    const result = await run(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { disconnected = true; }
    throw error;
  } finally {
    client.release(disconnected);
  }
}

export async function ensureTopicWatchSchema(pool: Pool): Promise<void> {
  await topicTransaction(pool, async client => {
    await client.query('SELECT pg_advisory_xact_lock(983416, 1)');
    await client.query(`
      CREATE TABLE IF NOT EXISTS topic_subscriptions (
        id uuid PRIMARY KEY, owner_uid text NOT NULL, query text NOT NULL,
        aliases text[] NOT NULL DEFAULT '{}', excludes text[] NOT NULL DEFAULT '{}',
        rule_key text NOT NULL, enabled boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1,
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), rules_changed_at timestamptz
      );
      CREATE INDEX IF NOT EXISTS topic_subscriptions_owner_created_idx ON topic_subscriptions (owner_uid, created_at);
      CREATE UNIQUE INDEX IF NOT EXISTS topic_subscriptions_owner_rule_uidx ON topic_subscriptions (owner_uid, rule_key);
      CREATE TABLE IF NOT EXISTS topic_watch_runs (
        id uuid PRIMARY KEY, topic_id uuid NOT NULL REFERENCES topic_subscriptions(id) ON DELETE CASCADE,
        version integer NOT NULL, rule_key text NOT NULL, day text NOT NULL, trigger text NOT NULL, status text NOT NULL,
        first_started_at timestamptz NOT NULL, finished_at timestamptz, lease_until timestamptz,
        lease_token uuid, attempts integer NOT NULL DEFAULT 0, coverage jsonb NOT NULL,
        UNIQUE(topic_id, version, day)
      );
      CREATE INDEX IF NOT EXISTS topic_watch_runs_topic_day_idx ON topic_watch_runs (topic_id, day DESC);
      CREATE TABLE IF NOT EXISTS topic_watch_attempts (
        id uuid PRIMARY KEY, run_id uuid NOT NULL REFERENCES topic_watch_runs(id) ON DELETE CASCADE,
        started_at timestamptz NOT NULL, finished_at timestamptz, status text NOT NULL, coverage jsonb NOT NULL DEFAULT '[]'
      );
      CREATE INDEX IF NOT EXISTS topic_watch_attempts_started_idx ON topic_watch_attempts (started_at DESC);
      CREATE TABLE IF NOT EXISTS topic_watch_entries (
        id uuid PRIMARY KEY, topic_id uuid NOT NULL REFERENCES topic_subscriptions(id) ON DELETE CASCADE,
        evidence_key text NOT NULL, rule_key text NOT NULL, evidence jsonb NOT NULL,
        first_added_at timestamptz NOT NULL, first_added_day text NOT NULL, is_backfill boolean NOT NULL,
        read_at timestamptz, UNIQUE(topic_id, evidence_key)
      );
      CREATE INDEX IF NOT EXISTS topic_watch_entries_day_idx ON topic_watch_entries (topic_id, first_added_day, first_added_at DESC);
      CREATE TABLE IF NOT EXISTS topic_watch_daily_usage (day text PRIMARY KEY, attempts integer NOT NULL);
      CREATE TABLE IF NOT EXISTS topic_watch_worker_slot (
        singleton boolean PRIMARY KEY CHECK (singleton), lease_token uuid NOT NULL, lease_until timestamptz NOT NULL
      );
      CREATE TABLE IF NOT EXISTS topic_watch_analyses (
        topic_id uuid NOT NULL REFERENCES topic_subscriptions(id) ON DELETE CASCADE,
        rule_key text NOT NULL, day text NOT NULL, state text NOT NULL,
        last_good jsonb, attempts integer NOT NULL DEFAULT 0, PRIMARY KEY(topic_id, rule_key, day)
      );
      ALTER TABLE topic_watch_analyses ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0;
      CREATE TABLE IF NOT EXISTS topic_watch_perspective_cache (
        topic_id uuid NOT NULL REFERENCES topic_subscriptions(id) ON DELETE CASCADE,
        range text NOT NULL, input_hash text NOT NULL, plan jsonb NOT NULL,
        generated_at timestamptz NOT NULL, PRIMARY KEY(topic_id, range)
      );
      CREATE TABLE IF NOT EXISTS topic_watch_candidates (
        id uuid PRIMARY KEY, topic_id uuid NOT NULL REFERENCES topic_subscriptions(id) ON DELETE CASCADE,
        run_id uuid REFERENCES topic_watch_runs(id) ON DELETE SET NULL,
        rule_key text NOT NULL, trigger text NOT NULL, source_kind text NOT NULL,
        window_from text NOT NULL, window_to text NOT NULL, candidate_key text NOT NULL,
        url text NOT NULL, domain text NOT NULL, quote text NOT NULL, speaker text NOT NULL, date_hint text,
        state text NOT NULL, attempts integer NOT NULL DEFAULT 0, next_attempt_at timestamptz,
        last_reason text, lease_token uuid, lease_until timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz,
        UNIQUE(topic_id, candidate_key)
      );
      CREATE INDEX IF NOT EXISTS topic_watch_candidates_due_idx
        ON topic_watch_candidates (state, next_attempt_at, created_at);
      ALTER TABLE topic_watch_candidates ADD COLUMN IF NOT EXISTS run_id uuid REFERENCES topic_watch_runs(id) ON DELETE SET NULL;
      UPDATE topic_watch_candidates c SET run_id = (
        SELECT r.id FROM topic_watch_runs r
        WHERE r.topic_id=c.topic_id AND r.rule_key=c.rule_key AND r.first_started_at<=c.created_at
        ORDER BY r.first_started_at DESC, r.id DESC LIMIT 1
      ) WHERE c.run_id IS NULL AND EXISTS (
        SELECT 1 FROM topic_watch_runs r
        WHERE r.topic_id=c.topic_id AND r.rule_key=c.rule_key AND r.first_started_at<=c.created_at
      );
      CREATE INDEX IF NOT EXISTS topic_watch_candidates_run_state_idx
        ON topic_watch_candidates (run_id, state);
      CREATE TABLE IF NOT EXISTS topic_watch_candidate_attempts (
        id uuid PRIMARY KEY, candidate_id uuid REFERENCES topic_watch_candidates(id) ON DELETE SET NULL,
        domain text NOT NULL, source_kind text NOT NULL, outcome text NOT NULL, domain_outcome text NOT NULL,
        reason text, attempted_at timestamptz NOT NULL
      );
      CREATE INDEX IF NOT EXISTS topic_watch_candidate_attempts_day_idx
        ON topic_watch_candidate_attempts (attempted_at, domain);
      CREATE TABLE IF NOT EXISTS topic_watch_domain_health (
        domain text PRIMARY KEY, attempts integer NOT NULL DEFAULT 0, accessible integer NOT NULL DEFAULT 0,
        verified integer NOT NULL DEFAULT 0, restricted integer NOT NULL DEFAULT 0, transient integer NOT NULL DEFAULT 0,
        consecutive_restricted integer NOT NULL DEFAULT 0, blocked_until timestamptz, last_reason text,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);
  });
}

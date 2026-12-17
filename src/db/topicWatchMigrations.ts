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
    `);
  });
}

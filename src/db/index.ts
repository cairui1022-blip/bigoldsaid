import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

const TRANSIENT_IDLE_DISCONNECT_CODES = new Set([
  'ECONNRESET',
  'EPIPE',
  'ETIMEDOUT',
  '57P01',
  '57P02',
  '57P03',
  '08003',
  '08006',
]);

function isTransientIdleDisconnect(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { code?: unknown; message?: unknown };
  if (typeof record.code === 'string' && TRANSIENT_IDLE_DISCONNECT_CODES.has(record.code)) {
    return true;
  }
  const message = typeof record.message === 'string' ? record.message : '';
  return /connection terminated unexpectedly|server closed the connection unexpectedly|terminating connection due to administrator command|socket hang up/i.test(
    message
  );
}

export const createPool = () => {
  if (!global._postgresPool) {
    const configuredPort = process.env.SQL_PORT?.trim() || process.env.PGPORT?.trim();
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      port: configuredPort ? Number(configuredPort) : 5432,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 15000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
      allowExitOnIdle: true,
    });

    global._postgresPool.on('error', (err) => {
      // Cloud SQL scale-to-zero or proxy idle recycling can close idle sockets;
      // pg.Pool automatically discards the broken client and opens a fresh one on next query.
      if (isTransientIdleDisconnect(err)) {
        console.info('[db] Recycled idle PostgreSQL client after transient disconnect.');
        return;
      }
      const rawCode = (err as Error & { code?: unknown }).code;
      const code = typeof rawCode === 'string' ? ` (${rawCode})` : '';
      console.error(`[db] PostgreSQL idle pool client error${code}: ${err.message}`);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });

export const sourceIngestionLock = sql`select pg_advisory_xact_lock(682147, 1)`;
export const autoCrawlConfigLock = sql`select pg_advisory_xact_lock(682147, 3)`;

// A scheduler briefly takes the worker lock even when it decides not to run.
// Yield only when that lock belongs to an actual running people crawl.
export async function isAutoCrawlWorkerActive(
  queryable: Pick<Pool, 'query'> = pool,
): Promise<boolean> {
  const result = await queryable.query<{ active: boolean }>(`
    SELECT EXISTS(
      SELECT 1 FROM auto_crawl_runs r
      WHERE r.status='running'
        AND EXISTS (
          SELECT 1 FROM pg_locks WHERE locktype='advisory' AND granted AND classid=682147 AND objid=2
            AND objsubid=2 AND database=(SELECT oid FROM pg_database WHERE datname=current_database())
        )
    ) AS active
  `);
  return result.rows[0].active;
}

// Keep the worker lock and all crawl writes on the same PostgreSQL session. A process exit
// releases ownership; a disconnected worker cannot continue writing via a different client.
export async function tryAcquireAutoCrawlWorker() {
  const client = await pool.connect();
  let broken = false;
  const onError = () => { broken = true; };
  client.on('error', onError);
  const release = (discard: boolean) => {
    client.removeListener('error', onError);
    client.release(discard);
  };
  try {
    const result = await client.query<{ acquired: boolean }>('select pg_try_advisory_lock(682147, 2) as acquired');
    if (!result.rows[0]?.acquired) {
      release(broken);
      return null;
    }
    return {
      database: drizzle(client, { schema }),
      release: async () => {
        if (!broken) {
          try {
            const result = await client.query<{ unlocked: boolean }>('select pg_advisory_unlock(682147, 2) as unlocked');
            if (!result.rows[0]?.unlocked) broken = true;
          } catch {
            broken = true;
          }
        }
        release(broken);
      },
    };
  } catch (error) {
    release(true);
    throw error;
  }
}

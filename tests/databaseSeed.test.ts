import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pool } from 'pg';
import { ensureDatabaseSeeded } from '../src/db/seed.ts';

// A database already seeded by GitHub main predates the local crawl-log columns.
test('an up-to-date seed still commits the crawl-log migration without replaying the datasets', async (t) => {
  const statements: string[] = [];
  t.mock.method(Pool.prototype, 'connect', async () => ({
    async query(query: string | { text: string }) {
      const text = typeof query === 'string' ? query : query.text;
      statements.push(text);
      return { rows: [] };
    },
    release() {},
  }));
  t.mock.method(Pool.prototype, 'query', async (query: { text: string }, params?: unknown[]) => {
    if (/from "system_settings"/i.test(query.text) && params?.[0] === 'seed_schema_fingerprint') {
      return { rows: [['2026-12-08-recent-quarter-wave-1']] };
    }
    if (/select "id" from "leaders"/i.test(query.text)) {
      return { rows: [['00000000-0000-4000-8000-000000000001']] };
    }
    assert.fail(`Unexpected dataset query on the seed fast path: ${query.text}`);
  });

  await ensureDatabaseSeeded();

  const migration = statements.find(text => /alter table auto_crawl_runs/i.test(text));
  assert.ok(migration, 'an existing content fingerprint cannot skip the crawl-log migration');
  assert.match(migration, /add column (?:if not exists )?targets jsonb/i);
  assert.match(migration, /add column (?:if not exists )?retry_of_run_id uuid/i);
  assert.match(migration, /add column (?:if not exists )?rotation_next_offset integer/i);
  assert.match(migration, /create index (?:if not exists )?auto_crawl_runs_started_at_idx/i);
  assert.equal(statements.at(-1), 'commit');
});

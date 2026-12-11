import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { Pool } from 'pg';
import { VERIFIED_VIEWPOINTS_DEC_2026, syncVerifiedViewpointsDec2026 } from '../src/db/seedVerifiedViewpointsDec2026.ts';
import { seedQuoteKey } from '../src/lib/viewpointSeedIdentity.ts';
import { sourceKey } from '../src/lib/sourceEvidence.ts';
import { validPublicationDay } from '../src/lib/publicationWindow.ts';

function fixture(t: TestContext, existing: unknown[][] = []) {
  const items = VERIFIED_VIEWPOINTS_DEC_2026;
  const writes: { table: string; values: Record<string, unknown> }[] = [];
  let applied = false;
  let locked = false;
  const read = async (query: string | { text: string }, params: unknown[] = []) => {
    const text = typeof query === 'string' ? query : query.text;
    if (/^(begin|commit)$/i.test(text)) return { rows: [] };
    if (/pg_advisory_xact_lock/.test(text)) { locked = true; return { rows: [] }; }
    assert.ok(locked, 'read and write the content wave under the same ingestion lock');
    if (/from "system_settings"/.test(text)) return { rows: applied ? [['verified_viewpoints_2026_12_v1']] : [] };
    if (/from "leaders"/.test(text)) return { rows: items.map((item, n) => [`leader-${n}`, item.leaderName]) };
    if (/from "atomic_viewpoints"/.test(text)) return { rows: existing };
    const insert = /^insert into "([a-z_]+)" \((.+?)\) values \((.+?)\)/.exec(text);
    assert.ok(insert, `expected an insert only, not: ${text}`);
    const [, table, columns, placeholders] = insert;
    const values = Object.fromEntries(columns.split(', ').map((column, i) => {
      const placeholder = placeholders.split(', ')[i];
      return [column.replaceAll('"', ''), placeholder.startsWith('$') ? params[Number(placeholder.slice(1)) - 1] : null];
    }));
    writes.push({ table, values });
    if (table === 'system_settings') applied = true;
    return { rows: table === 'raw_contents' ? [[`raw-${writes.length}`]] : [] };
  };
  t.mock.method(Pool.prototype, 'connect', async () => ({ query: read, release() {} }));
  return writes;
}

const items = VERIFIED_VIEWPOINTS_DEC_2026;

test('verified wave inserts short attributed excerpts using the original dates and is a no-op on restart', async t => {
  assert.ok(items.length >= 5);
  assert.equal(new Set(items.map(item => sourceKey(item.sourceUrl))).size, items.length);
  const writes = fixture(t);
  assert.equal(await syncVerifiedViewpointsDec2026(), items.length);
  assert.equal(await syncVerifiedViewpointsDec2026(), 0);
  const raw = writes.filter(write => write.table === 'raw_contents');
  const publicViewpoints = writes.filter(write => write.table === 'atomic_viewpoints');
  assert.equal(raw.length, items.length);
  assert.equal(publicViewpoints.length, items.length);
  for (const [i, item] of items.entries()) {
    assert.equal(validPublicationDay(item.publishedAt), item.publishedAt);
    assert.ok(item.publishedAt <= '2026-12-11');
    assert.ok(item.evidenceQuote.split(/\s+/).length <= 25);
    assert.equal(raw[i].values.source_url, item.sourceUrl);
    assert.ok(String(raw[i].values.raw_text).includes(item.evidenceQuote));
    assert.equal(publicViewpoints[i].values.published_at, `${item.publishedAt}T00:00:00.000Z`);
    assert.equal(publicViewpoints[i].values.source_date_verified, true);
    assert.equal(publicViewpoints[i].values.time_horizon, 'none');
    assert.equal(publicViewpoints[i].values.target_year, null);
  }
  assert.equal(writes.filter(write => write.table === 'system_settings').length, 1);
});

test('existing source edits and the original quote identity from a correction both prevent replay', async t => {
  const writes = fixture(t, [
    ['leader-0', 'A manually shortened or withdrawn quote', null, `${items[0].sourceUrl}?utm_source=old`],
    ['leader-1', 'Edited by an administrator', seedQuoteKey('leader-1', items[1].evidenceQuote), 'https://example.com/transcript'],
  ]);
  assert.equal(await syncVerifiedViewpointsDec2026(), items.length - 2);
  assert.ok(!writes.some(write => write.values.leader_id === 'leader-0' || write.values.leader_id === 'leader-1'));
});

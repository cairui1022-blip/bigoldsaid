import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pool } from 'pg';
import { getPeopleCoverage } from '../src/db/repository.ts';

const people = [
  ['new', 'New Speaker', null, '研究'],
  ['old', 'Old Speaker', null, '研究'],
  ['archive', 'Charlie Munger', '查理·芒格', '投资'],
];
const viewpoints = [
  ['new', '2026-02-27T16:00:00.000Z', true, 'x', 'https://publisher.org/quote'], // Feb 28 in Beijing
  ['new', '2026-02-27T15:59:59.999Z', true, 'x', 'https://x.com/sample/status/1893144426282004601'],
  ['new', '2026-04-05T08:00:00.000Z', false, 'news', 'https://publisher.org/unverified'],
  ['new', '2026-04-05T08:00:00.000Z', true, 'news', 'manual:material'],
  ['new', '2026-05-31T16:00:00.000Z', true, 'news', 'https://publisher.org/future'], // June 1 in Beijing
  ['old', '2025-11-01T08:00:00.000Z', true, 'x', 'https://x.com/sample'],
  ['archive', '2023-09-01T08:00:00.000Z', true, 'interview', 'https://publisher.org/archive'],
];

test('coverage keeps the two-year view and measures Beijing 3-month gaps without counting historical figures', async (t) => {
  const select = async (query: { text: string }, params?: unknown[]) => {
    if (/from "system_settings"/i.test(query.text)) {
      return { rows: [[params?.[0] === 'seed_schema_fingerprint'
        ? '2026-12-08-recent-quarter-wave-1' : 'done']] };
    }
    if (/select "id" from "leaders"/i.test(query.text)) return { rows: [['new']] };
    if (/from "leaders"/i.test(query.text)) return { rows: people };
    if (/from "atomic_viewpoints"/i.test(query.text)) return { rows: viewpoints };
    assert.fail(`Unexpected query: ${query.text}`);
  };
  t.mock.method(Pool.prototype, 'query', select);
  t.mock.method(Pool.prototype, 'connect', async () => ({
    async query(query: { text: string }, params?: unknown[]) {
      return /select.*from "system_settings"/i.test(query.text) ? select(query, params) : { rows: [] };
    },
    release() {},
  }));

  const data = await getPeopleCoverage(new Date('2026-05-30T16:00:00Z'));
  assert.equal(data.through, '2026-05-31');
  assert.equal(data.from, '2024-05-31');
  assert.equal(data.quarterFrom, '2026-02-28');
  const [current, old, archived] = data.people;
  assert.equal(current.verifiedLastQuarter, 1);
  assert.equal(current.recentVerified, 2);
  assert.deepEqual(current.platforms.sort(), ['news', 'x']);
  assert.equal(current.latestPublishedDate, '2026-02-28');
  assert.equal(old.verifiedLastQuarter, 0);
  assert.equal(old.includeInRecentCoverage, true);
  assert.deepEqual(old.platforms, ['social'], 'an account homepage is not a post or a media article');
  assert.equal(archived.includeInRecentCoverage, false);
  assert.equal(archived.latestPublishedDate, '2023-09-01');
});

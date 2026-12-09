import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pool } from 'pg';
import { ensureDatabaseSeeded } from '../src/db/seed.ts';

type Row = Record<string, unknown>;
type Statement = { text: string; params: unknown[] };

function projectedRows(projection: string, table: string, records: Record<string, Row | undefined>[]) {
  const columns = projection.split(', ').map(field => {
    const match = field.match(/^(?:"([a-z_]+)"\.)?"([a-z_]+)"$/);
    assert.ok(match, `Unexpected fixture SELECT field: ${field}`);
    return [match[1] ?? table, match[2]];
  });
  return { rows: records.map(record => columns.map(([name, column]) => record[name]?.[column] ?? null)) };
}

test('replaying an old seed fingerprint preserves edited, confirmed and withdrawn reviews on protected sources', async t => {
  const ilya = { id: 'ilya', name: 'Ilya Sutskever' };
  const jensen = { id: 'jensen', name: 'Jensen Huang' };
  const material = (id: string, url: string, leader: { id: string }) => ({
    id, leader_id: leader.id, source_url: url, title: `${id} title`, raw_text: '历史存档',
    platform: 'youtube', status: 'processed', created_by_uid: null,
    published_at: '2026-11-25T18:00:00Z', created_at: '2026-12-08T08:00:00Z',
  });
  const protectedRaws = [
    material('ilya-old', 'https://www.youtube.com/watch?v=13CZPWmke6A', ilya),
    material('ilya-current', 'https://www.youtube.com/watch?v=1yvBqasHLZs', ilya),
    material('jensen-old', 'https://www.youtube.com/watch?v=jensen-rubin-cadence-2026', jensen),
    material('jensen-current', 'https://www.youtube.com/watch?v=_waPvOwL9Z8', jensen),
  ];
  const otherRaw = material('unrelated-old', 'https://x.com/karpathy/status/1899110045122', { id: 'andrej' });
  const otherTarget = material('unrelated-current', 'https://www.youtube.com/watch?v=LCEmiRjPEtQ', { id: 'andrej' });
  const raws = [...protectedRaws, otherRaw, otherTarget];
  const viewpoints = protectedRaws.map((raw, i) => ({
    id: `viewpoint-${raw.id}`, raw_content_id: raw.id, leader_id: raw.leader_id,
    summary: i === 0 ? '管理员修改了这条观点' : '旧观点',
    evidence_quote: `Quote for ${raw.id}`, evidence_translation: null,
    original_quote_fingerprint: i === 0 ? 'editor-fingerprint' : null,
    viewpoint_type: 'prediction', domain_tag: '软件', time_horizon: '1y', target_year: 2027,
    reasoning_premise: null, video_timestamp_sec: null, screenshot_url: null,
    source_citation: i === 0 ? '管理员核对的出处' : null,
    verification_status: i === 2 ? 'fulfilled' : 'pending',
    verification_note: i === 2 ? '管理员确认的结论' : null,
    verification_evidence_url: i === 2 ? 'https://publisher.org/result' : null,
    reviewed_by_uid: i === 2 ? 'admin' : null, verified_at: i === 2 ? '2026-12-08T10:00:00Z' : null,
    archived_review_suppressed: i === 2 || i === 3, source_date_verified: i === 2 || i === 3,
    date_details: null, embedding: null, published_at: raw.published_at, created_at: raw.created_at,
  }));
  const people = [ilya, jensen].map(person => ({ ...person, name_cn: null, title: 'Founder', company: 'Company',
    category: '研究', avatar_initials: 'S', avatar_tone: 'slate', avatar_url: null, x_handle: null,
    youtube_keywords: [], core_values: [], skill_config: {}, created_at: '2026-01-01T00:00:00Z',
  }));

  const statements: Statement[] = [];
  const query = async (statement: string | { text: string }, params: unknown[] = []) => {
    const text = typeof statement === 'string' ? statement : statement.text;
    statements.push({ text, params });
    if (/^select .* from "system_settings"/i.test(text)) {
      return { rows: params[0] === 'seed_schema_fingerprint' ? [['old-fingerprint']] : [] };
    }
    if (/ for update\b/i.test(text)) return { rows: [] }; // None of the recent-quarter legacy items are in this fixture.
    const select = text.match(/^select (.+?) from "([a-z_]+)"/i);
    if (select) {
      const [, projection, table] = select;
      if (table === 'leaders') return projectedRows(projection, table, people.map(row => ({ leaders: row })));
      if (table === 'raw_contents') return projectedRows(projection, table, raws.map(row => ({ raw_contents: row })));
      if (table === 'atomic_viewpoints') return projectedRows(projection, table, viewpoints.map(row => ({
        atomic_viewpoints: row, raw_contents: raws.find(raw => raw.id === row.raw_content_id),
      })));
      if (['horizon_syntheses', 'paper_product_bridges'].includes(table)) return { rows: [] };
      assert.fail(`Unexpected query: ${text}`);
    }
    return { rows: [] };
  };
  t.mock.method(Pool.prototype, 'query', query);
  t.mock.method(Pool.prototype, 'connect', async () => ({ query, release() {} }));

  await ensureDatabaseSeeded();

  // The SQL writes are the observable boundary. None may rewrite/delete either
  // raw row, re-point its views, or run old metadata backfills on edited rows.
  const protectedIds = new Set([...protectedRaws.map(raw => raw.id), ...viewpoints.map(vp => vp.id)]);
  const directChanges = statements.filter(({ text, params }) =>
    /^(update "(?:raw_contents|atomic_viewpoints)"|delete from "raw_contents")/i.test(text)
    && params.some(value => typeof value === 'string' && protectedIds.has(value)));
  assert.deepEqual(directChanges.map(({ text }) => text), []);
  assert.ok(statements.some(({ text, params }) => /^delete from "raw_contents"/i.test(text) && params.includes(otherRaw.id)),
    'unrelated legacy mappings still replay');
  const leads = statements.filter(({ params }) => params.includes('https://aws.amazon.com/ec2/instance-types/p6/'));
  assert.equal(leads.length, 1, 'the scoped migration runs once, not again during fingerprint replay');
});

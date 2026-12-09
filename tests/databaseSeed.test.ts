import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pool } from 'pg';
import { ensureDatabaseSeeded } from '../src/db/seed.ts';
import { RECENT_QUARTER_2026_ITEMS } from '../src/db/seedRecentQuarter2026.ts';
import { seedQuoteKey } from '../src/lib/viewpointSeedIdentity.ts';

test('seed fast path migrates crawl logs and corrects unchanged legacy content in place', async (t) => {
  const statements: { text: string; params: unknown[] }[] = [];
  const buffett = RECENT_QUARTER_2026_ITEMS.find(item => item.leaderName === 'Warren Buffett')!;
  const facebook = RECENT_QUARTER_2026_ITEMS.find(item => item.leaderName === 'Mark Zuckerberg')!;
  const stored = (item: typeof buffett, id: string, changes: { summary?: string; withdrawn?: boolean; reviewed?: string } = {}) => [
    id, item.leaderName, item.leaderName, item.sourceUrl, changes.summary ?? item.summary,
    item.evidenceQuote, null, item.evidenceTranslation, item.sourceCitation, item.viewpointType, item.domainTag,
    item.timeHorizon, item.targetYear, item.reasoningPremise, `${item.publishedAt}T08:00:00Z`, true,
    { kind: item.dateKind }, changes.reviewed ?? null, changes.withdrawn ?? false,
  ];
  t.mock.method(Pool.prototype, 'connect', async () => ({
    async query(query: string | { text: string }, params: unknown[] = []) {
      const text = typeof query === 'string' ? query : query.text;
      statements.push({ text, params });
      if (/from "atomic_viewpoints".*for update/is.test(text)) {
        return { rows: [stored(buffett, 'buffett'), stored(facebook, 'meta'),
          stored(facebook, 'edited', { summary: '管理员修正' }),
          stored(facebook, 'withdrawn', { withdrawn: true }),
          stored(facebook, 'confirmed', { reviewed: 'reviewer' })] };
      }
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
  await ensureDatabaseSeeded();

  const migration = statements.find(({ text }) => /alter table auto_crawl_runs/i.test(text))?.text;
  assert.ok(migration, 'an existing content fingerprint cannot skip the crawl-log migration');
  assert.match(migration, /add column (?:if not exists )?targets jsonb/i);
  assert.match(migration, /add column (?:if not exists )?retry_of_run_id uuid/i);
  assert.match(migration, /add column (?:if not exists )?rotation_next_offset integer/i);
  assert.match(migration, /create index (?:if not exists )?auto_crawl_runs_started_at_idx/i);
  const writes = statements.filter(({ text }) => /^update "atomic_viewpoints" set/i.test(text));
  const buffettWrite = writes.find(({ params }) => params.includes('buffett'));
  const metaWrite = writes.find(({ params }) => params.includes('meta'));
  assert.ok(buffettWrite?.params.includes(seedQuoteKey('Warren Buffett', buffett.evidenceQuote)));
  assert.ok(metaWrite?.params.includes(false), 'incorrect speaker attribution loses its verified flag');
  assert.ok(!(metaWrite?.params.some(value => typeof value === 'string' && value.includes('1000 万'))));
  assert.ok(!statements.some(({ params }) => params.some(value => ['edited', 'withdrawn', 'confirmed'].includes(String(value)))));
  assert.ok(!statements.some(({ text }) => /^update "raw_contents"|^insert into "atomic_viewpoints"/i.test(text)));
  const reviewLead = writes.find(({ params }) => params.includes('https://aws.amazon.com/ec2/instance-types/p6/'));
  assert.ok(reviewLead, 'Blackwell Ultra has a specific public lead, not a newsroom homepage');
  assert.ok(reviewLead.params.includes('Over the next one to three months, Blackwell Ultra rack deliveries will accelerate across hyperscalers as liquid-cooling supply chains clear bottlenecks.'));
  assert.ok(reviewLead.params.includes('https://www.youtube.com/watch?v=_waPvOwL9Z8'));
  assert.equal(reviewLead.params[0], 'pending', 'AWS availability is a lead, not a settled outcome');
  assert.ok(reviewLead.params.includes('https://nvidianews.nvidia.com/'), 'only the exact old draft may be replaced');
  const reviewWhere = reviewLead.text.slice(reviewLead.text.indexOf(' where '));
  for (const column of ['evidence_quote', 'leader_id', 'raw_content_id', 'summary', 'evidence_translation',
    'reasoning_premise', 'time_horizon', 'target_year', 'video_timestamp_sec', 'published_at', 'source_date_verified']) {
    assert.match(reviewWhere, new RegExp(`"${column}"`), `preserve manual changes to ${column}`);
  }
  assert.match(reviewLead.text, /"reviewed_by_uid" is null/);
  assert.match(reviewLead.text, /"archived_review_suppressed" =/);
  const ilyaWrite = writes.find(({ params }) => params.some(p => typeof p === 'string' && p.startsWith('Over the next 5 years, the winning labs')));
  assert.ok(ilyaWrite, 'the unchanged legacy row is corrected in place');
  assert.ok(ilyaWrite.params.includes(false), 'do not verify the old five-year quote by correcting its conference date');
  assert.ok(ilyaWrite.params.includes('https://www.youtube.com/watch?v=1yvBqasHLZs'));
  assert.ok(ilyaWrite.params.some(p => typeof p === 'string' && p.startsWith('2024-12-13T')), 'move only the incorrect legacy date back to the year of the talk');
  assert.match(ilyaWrite.text, /"reviewed_by_uid" is null/);
  const ilyaGuard = ilyaWrite.text.slice(ilyaWrite.text.indexOf(' where '));
  const verifiedGuard = ilyaGuard.match(/"source_date_verified" = \$(\d+)/i);
  assert.ok(verifiedGuard, 'do not replace dates on a record already checked by an editor');
  assert.equal(ilyaWrite.params[Number(verifiedGuard[1]) - 1], false);
  assert.equal(statements.filter(({ text }) => /^insert into "system_settings"/i.test(text)).length, 1);
  assert.equal(statements.at(-1)?.text, 'commit');
});

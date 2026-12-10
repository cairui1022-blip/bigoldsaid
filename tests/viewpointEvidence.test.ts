import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { Pool } from 'pg';
import { getViewpoint, listViewpointPage } from '../src/db/repository.ts';
import { invalidatePublicReadCache } from '../src/lib/serverCache.ts';
import { RECENT_QUARTER_2026_ITEMS } from '../src/db/seedRecentQuarter2026.ts';
import { formatMarkdownCitation } from '../src/lib/format.ts';
import { forecastTarget } from '../src/lib/forecastTimeline.ts';

const checkedSiemensQuote = 'Given our ambition to outperform our core markets, we are providing an ambitious outlook for fiscal 2027 and are raising our Group-level mid-term targets';
const siemens = RECENT_QUARTER_2026_ITEMS.find(item => item.leaderName === 'Roland Busch')!;
const legacySiemensContext = `${siemens.sourceTitle}\n\n${siemens.evidenceQuote}\n\n${siemens.evidenceTranslation}`;

type EvidenceFixture = {
  id: string;
  name: string;
  sourceUrl: string;
  title: string;
  rawText: string;
  quote: string;
  date: string;
  verified: boolean;
  citation?: string;
  createdAt?: string;
};

function useViewpointFixtures(t: TestContext, fixtures: EvidenceFixture[]) {
  t.after(invalidatePublicReadCache);
  const read = async (query: string | { text: string }, params: unknown[] = []) => {
    const text = typeof query === 'string' ? query : query.text;
    if (/^(begin|commit)$|^select pg_advisory_xact_lock|^\s*do \$\$/i.test(text)) return { rows: [] };
    if (/from "system_settings"/i.test(text)) {
      return { rows: [[params[0] === 'seed_schema_fingerprint' ? '2026-12-08-recent-quarter-wave-1' : 'applied']] };
    }
    if (/^select "id" from "leaders"/i.test(text)) return { rows: [['leader']] };
    const createdAt = (f: EvidenceFixture) => f.createdAt ?? '2026-12-08T08:00:00Z';
    let matched = fixtures;
    const recorded = text.match(/"atomic_viewpoints"\."created_at" >= \$(\d+).*"atomic_viewpoints"\."created_at" < \$(\d+)/);
    if (recorded) {
      const start = Date.parse(String(params[Number(recorded[1]) - 1]));
      const end = Date.parse(String(params[Number(recorded[2]) - 1]));
      matched = matched.filter(f => Date.parse(createdAt(f)) >= start && Date.parse(createdAt(f)) < end);
    }
    const keyword = text.match(/strpos\(lower\(coalesce\("raw_contents"\."title", ''\)\), \$(\d+)\)/);
    if (keyword) {
      matched = matched.filter(f => f.title.toLowerCase().includes(String(params[Number(keyword[1]) - 1])));
    }
    if (/^select "atomic_viewpoints"\."id", "atomic_viewpoints"\."leader_id", "atomic_viewpoints"\."viewpoint_type"/i.test(text)) {
      return { rows: matched.filter(f => f.verified).map(f => [
        f.id, 'leader', 'prediction', f.date, true, null, '摘要', f.quote, f.sourceUrl, f.title,
      ]) };
    }
    if (/"atomic_viewpoints"\."id" not in/i.test(text)) matched = matched.filter(f => !params.includes(f.id));
    if (/^select count\(\*\)/i.test(text)) return { rows: [[matched.length]] };
    if (/from "atomic_viewpoints" inner join "leaders"/i.test(text)) {
      if (/"raw_contents"\."raw_text"/.test(text)) matched = matched.filter(f => f.id === params[0]);
      const limit = text.match(/ limit \$(\d+)/i);
      if (limit) matched = matched.slice(0, Number(params[Number(limit[1]) - 1]));
      return { rows: matched.map(fixture => [
        // Viewpoint, leader and source projections (pg driver array mode).
        fixture.id, 'leader', 'source', '摘要', fixture.quote, null, null, null, fixture.citation ?? null,
        'prediction', '工业制造与物流', 'none', null, null, 'pending', null, null, null, null, false,
        fixture.verified, fixture.verified ? { kind: 'first_published' } : null, fixture.date, createdAt(fixture),
        'leader', fixture.name, null, 'CEO', 'Company', 'CS', 'slate', null, null,
        'source', 'news', fixture.sourceUrl, fixture.title, fixture.rawText,
      ]) };
    }
    assert.fail(`Unexpected statement: ${text}`);
  };
  t.mock.method(Pool.prototype, 'query', read);
  t.mock.method(Pool.prototype, 'connect', async () => ({ query: read, release() {} }));
}

test('checked excerpts do not expose the unverified part of an exact old shared archive as context', async t => {
  const checked = {
    id: 'siemens-checked', name: 'Roland Busch', sourceUrl: siemens.sourceUrl, title: siemens.sourceTitle,
    rawText: legacySiemensContext, quote: checkedSiemensQuote, date: '2026-11-12T08:00:00Z', verified: true,
  };
  const edited = { ...checked, id: 'siemens-edited', rawText: '编辑员核对后保存的完整上下文。' };
  const sibling = { ...checked, id: 'siemens-sibling', quote: 'Separately reviewed excerpt.' };
  const appended = { ...checked, id: 'siemens-appended', rawText: `${legacySiemensContext}\n\n后续归档的独立段落。` };
  useViewpointFixtures(t, [checked, edited, sibling, appended]);

  const detail = await getViewpoint(checked.id);
  assert.equal(detail?.sourceDateVerified, true);
  const context = detail?.source?.rawText ?? '';
  assert.ok(context.includes(checkedSiemensQuote));
  assert.doesNotMatch(context, /After an outstanding fourth quarter|第四季度之后/);
  assert.equal((await getViewpoint(edited.id))?.source?.rawText, edited.rawText, 'do not replace edited context');
  assert.equal((await getViewpoint(sibling.id))?.source?.rawText, legacySiemensContext, 'do not change another viewpoint sharing the source');
  const appendedContext = (await getViewpoint(appended.id))?.source?.rawText ?? '';
  assert.doesNotMatch(appendedContext, /After an outstanding fourth quarter/);
  assert.match(appendedContext, /后续归档的独立段落。$/);
});

test('the NeurIPS agenda is shown in local time without verifying the old five-year quote', async t => {
  const legacy = {
    id: 'ilya-legacy', name: 'Ilya Sutskever', sourceUrl: 'https://www.youtube.com/watch?v=1yvBqasHLZs',
    title: 'NeurIPS 2024 Test of Time', rawText: '旧存档。',
    quote: 'Over the next 5 years, the winning labs will be those that unlock genuine generalization and self-directed reasoning with dramatically higher sample efficiency rather than merely scaling static datasets.',
    date: '2024-12-13T21:45:00Z', verified: false, citation: 'NeurIPS 2024 Test of Time',
  };
  const other = { ...legacy, id: 'ilya-other', quote: 'An unrelated sentence.' };
  useViewpointFixtures(t, [legacy, other]);

  const detail = await getViewpoint(legacy.id);
  assert.ok(detail);
  assert.equal(detail.sourceDateVerified, false);
  assert.equal(detail.sourcePublishedDate, null, 'an agenda date is not a publication date');
  assert.deepEqual(detail.conferenceAgenda, {
    date: '2024-12-13', city: '温哥华', sourceUrl: 'https://neurips.cc/virtual/2024/daily-schedule/?date=2024-12-13',
  });
  assert.equal(forecastTarget(detail), null);
  const markdown = formatMarkdownCitation(detail);
  assert.match(markdown, /会议议程日期（温哥华）.*2024-12-13/);
  assert.match(markdown, /neurips\.cc\/virtual\/2024\/daily-schedule\/\?date=2024-12-13/);
  assert.match(markdown, /来源日期待核.*引文待核/);
  assert.doesNotMatch(markdown, /2024-12-14|发言日 2024-12-13/);
  assert.equal((await getViewpoint(other.id))?.conferenceAgenda, undefined);
});

test('duplicate cards count once before paging, but the alternate title and recorded day still match', async t => {
  const first = {
    id: 'first-copy', name: 'Fixture', sourceUrl: 'https://x.com/fixture/status/2234567890', title: 'Direct post',
    rawText: 'Before and after the verified statement.', quote: 'We plan to exceed a million manufactured units in the next fiscal year.',
    date: '2026-12-07T06:00:00Z', verified: true, createdAt: '2026-12-08T08:00:00Z',
  };
  const alternate = {
    ...first, id: 'later-copy', sourceUrl: 'https://example.com/news', title: 'Industry journal', createdAt: '2026-12-09T08:00:00Z',
  };
  useViewpointFixtures(t, [first, alternate]);

  const all = await listViewpointPage({}, 1, 0);
  assert.equal(all.total, 1);
  assert.deepEqual(all.viewpoints.map(v => v.id), [first.id]);
  assert.equal(all.viewpoints[0].relatedSources?.[0]?.url, alternate.sourceUrl);

  for (const filters of [{ search: 'industry journal' }, { dateBasis: 'recorded' as const, day: '2026-12-09' }]) {
    const match = await listViewpointPage(filters, 1, 0);
    assert.equal(match.total, 1);
    assert.deepEqual(match.viewpoints.map(v => v.id), [alternate.id]);
  }
  const oldLink = await getViewpoint(alternate.id);
  assert.equal(oldLink?.id, alternate.id);
  assert.equal(oldLink?.relatedSources?.[0]?.url, first.sourceUrl);
});

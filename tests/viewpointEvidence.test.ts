import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { Pool } from 'pg';
import { buildDailyBriefing, getLeaderProfile, getViewpoint, listLeaders, listViewpointPage } from '../src/db/repository.ts';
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
  archivedReviewSuppressed?: boolean;
};

type CrawlFixture = {
  trigger: string; startedAt: string; status: string; itemsPublished: number; leadersFailed: number;
  finishedAt: string | null; errorMessage: string | null; retryOfRunId: string | null;
};

function useViewpointFixtures(t: TestContext, fixtures: EvidenceFixture[], runs: CrawlFixture[] = []) {
  t.after(invalidatePublicReadCache);
  const read = async (query: string | { text: string }, params: unknown[] = []) => {
    const text = typeof query === 'string' ? query : query.text;
    if (/^(begin|commit)$|^select pg_advisory_xact_lock|^\s*do \$\$/i.test(text)) return { rows: [] };
    if (/from "system_settings"/i.test(text)) {
      if (params[0] === 'seed_schema_fingerprint') return { rows: [['2026-12-08-recent-quarter-wave-1']] };
      if (params[0] === 'auto_crawl_config') return { rows: [[JSON.stringify({ enabled: true, scheduleHourUtc8: 8 })]] };
      return { rows: params[0] === 'content_review_2026_12_v1' || params[0] === 'verified_viewpoints_2026_12_v1' ? [['applied']] : [] };
    }
    if (/from "(?:paper_product_bridges|auto_crawl_candidates)"/i.test(text)) return { rows: [] };
    if (/from "auto_crawl_runs"/i.test(text)) {
      assert.match(text, /"trigger" = \$1.*"started_at" >= \$2.*"started_at" < \$3/);
      assert.equal(params[0], 'scheduled');
      const order = runs.filter(row => row.trigger === params[0] && row.startedAt >= String(params[1]) && row.startedAt < String(params[2]))
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      const keys = [...text.slice(0, text.indexOf(' from ')).matchAll(/"([a-z_]+)"/g)]
        .map(([, key]) => key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()) as keyof CrawlFixture);
      const selected = / limit \$\d+/.test(text) ? order.slice(0, Number(params.at(-1))) : order;
      return { rows: selected.map(row => keys.map(key => row[key])) };
    }
    if (/^select "id" from "leaders"/i.test(text)) return { rows: [['leader']] };
    if (/^select "id", "name".* from "leaders"/i.test(text)) {
      return { rows: [['leader', fixtures[0].name, null, 'CEO', 'Company', '科技', 'CS', 'slate', null, null, [], [], null, fixtures[0].date]] };
    }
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
        f.name, f.archivedReviewSuppressed ?? false,
      ]) };
    }
    if (/"atomic_viewpoints"\."id" not in|"id" not in/i.test(text)) matched = matched.filter(f => !params.includes(f.id));
    if (/^select "leader_id", count\(\*\)/i.test(text)) {
      return { rows: [['leader', matched.length, matched.find(f => f.verified)?.date ?? null]] };
    }
    if (/^select count\(\*\)/i.test(text)) return { rows: [[matched.length]] };
    if (/from "atomic_viewpoints" inner join "leaders"/i.test(text)) {
      if (/"raw_contents"\."raw_text"/.test(text)) matched = matched.filter(f => f.id === params[0]);
      const limit = text.match(/ limit \$(\d+)/i);
      if (limit) matched = matched.slice(0, Number(params[Number(limit[1]) - 1]));
      return { rows: matched.map(fixture => [
        // Viewpoint, leader and source projections (pg driver array mode).
        fixture.id, 'leader', 'source', '摘要', fixture.quote, null, null, null, fixture.citation ?? null,
        'prediction', '工业制造与物流', 'none', null, null, 'pending', null, null, null, null, fixture.archivedReviewSuppressed ?? false,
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

test('profiles and directory count the same duplicate statement once without hiding the historical archive', async t => {
  const first = {
    id: 'first-copy', name: 'Fixture', sourceUrl: 'https://x.com/fixture/status/2234567890', title: 'Direct post',
    rawText: 'Verified statement.', quote: 'We plan to exceed a million manufactured units in the next fiscal year.',
    date: '2026-12-07T06:00:00Z', verified: true,
  };
  const alternate = { ...first, id: 'later-copy', sourceUrl: 'https://example.com/news', title: 'Industry journal' };
  const archive = { ...alternate, id: 'archive', verified: false, sourceUrl: 'https://example.com/archive' };
  useViewpointFixtures(t, [first, alternate, archive]);

  const profile = await getLeaderProfile('leader');
  assert.deepEqual(profile?.allViewpoints.map(v => v.id), ['first-copy', 'archive']);
  assert.equal(profile.allViewpoints[0].relatedSources?.[0]?.url, alternate.sourceUrl);
  assert.equal(profile.leader.viewpointCount, 2);
  assert.deepEqual(profile.forecastTimeline.undated.map(entry => entry.viewpoint.id), ['first-copy']);
  assert.equal((await getViewpoint(alternate.id))?.id, alternate.id, 'old links remain readable');
  assert.equal((await listLeaders())[0].viewpointCount, 2);
});

test('briefing totals all same-day scheduled attempts, independent of the original publication date', async t => {
  const older = {
    id: 'later-added', name: 'Fixture', sourceUrl: 'https://example.com/first', title: 'Direct quote',
    rawText: 'A statement filed two days after publication.', quote: 'A statement filed two days after publication.',
    date: '2026-12-03T08:00:00.000Z', createdAt: '2026-12-05T08:00:00.000Z', verified: true,
  };
  const first = {
    trigger: 'scheduled', startedAt: '2026-12-03T00:00:00.000Z', status: 'failed', itemsPublished: 4,
    leadersFailed: 3, finishedAt: '2026-12-03T00:15:00.000Z', errorMessage: 'failed', retryOfRunId: null,
  };
  useViewpointFixtures(t, [older], [
    first,
    { ...first, trigger: 'manual', startedAt: '2026-12-03T00:10:00.000Z', itemsPublished: 50 },
    { ...first, startedAt: '2026-12-03T00:30:00.000Z', itemsPublished: 1, retryOfRunId: 'first' },
    { ...first, startedAt: '2026-12-03T16:00:00.000Z', itemsPublished: 30 },
  ]);

  const replay = await buildDailyBriefing({ date: '2026-12-03' });
  assert.equal(replay.crawlSummary?.scheduledRun?.itemsPublished, 1, 'preserve the latest run response');
  assert.equal(replay.crawlSummary?.scheduledPublishedTotal, 5, 'keep publications from a failed original run; exclude manual and next-day runs');
  assert.equal(replay.crawlSummary?.retryState, 'exhausted');
  assert.equal(replay.recordedCount, 0);
  assert.deepEqual(replay.recentHighlights.map(item => item.id), [older.id], 'replay includes later additions by original date');
});

const reviewedForecastFixture = {
  id: 'reviewed-original', name: 'Sam Altman', sourceUrl: 'https://blog.samaltman.com/reflections', title: 'Reflections',
  rawText: '', quote: 'we may see the first AI agents “join the workforce” and materially change the output of companies',
  date: '2025-01-05T08:00:00Z', verified: true,
};
const xDuplicateFixture = { ...reviewedForecastFixture, id: 'direct-repost', sourceUrl: 'https://x.com/fixture/status/2234567890' };

test('a direct repost does not hide a historical forecast review attached to the original record', async t => {
  useViewpointFixtures(t, [xDuplicateFixture, reviewedForecastFixture]);
  const profile = await getLeaderProfile('leader');
  assert.deepEqual(profile?.allViewpoints.map(v => v.id), ['reviewed-original']);
  assert.equal(profile.trackRecord.fulfilled, 1);
  assert.deepEqual(profile.trackRecord.calibratedViewpoints.map(v => v.id), ['reviewed-original']);
  assert.equal(profile.allViewpoints[0].relatedSources?.[0]?.url, xDuplicateFixture.sourceUrl);
  assert.equal((await listViewpointPage({ verification: 'reviewed' }, 10, 0)).total, 1);
});

test('an older same-source copy does not bring back a withdrawn archived review after deduplication', async t => {
  const withdrawn = { ...reviewedForecastFixture, id: 'withdrawn-original', archivedReviewSuppressed: true };
  useViewpointFixtures(t, [reviewedForecastFixture, withdrawn]);
  const profile = await getLeaderProfile('leader');
  assert.deepEqual(profile?.allViewpoints.map(v => v.id), ['withdrawn-original']);
  assert.equal(profile.trackRecord.totalCalibrated, 0);
  assert.equal(profile.trackRecord.pending, 1);
  assert.equal((await listViewpointPage({ verification: 'reviewed' }, 10, 0)).total, 0);
});

test('Markdown distinguishes a reporter’s indirect speech from a source excerpt with unknown attribution', async t => {
  const report = {
    id: 'media-report', name: 'Fixture', sourceUrl: 'https://example.com/report', title: 'Industry journal',
    rawText: 'He said companies should submit safety evaluations before release.',
    quote: 'He said companies should submit safety evaluations before release.',
    date: '2026-12-07T06:00:00Z', verified: true,
  };
  const mixed = { ...report, id: 'media-with-quote', quote: 'He said, “I support public reporting.”' };
  const chinese = { ...report, id: 'media-zh', quote: '他表示，企业应该先提交安全评估。' };
  useViewpointFixtures(t, [report, mixed, chinese]);

  for (const fixture of [report, chinese]) {
    const viewpoint = await getViewpoint(fixture.id);
    assert.ok(viewpoint?.sourceDateVerified);
    const markdown = formatMarkdownCitation(viewpoint);
    assert.match(markdown, /\*\*媒体转述\*\*/);
    assert.doesNotMatch(markdown, /\*\*原文节选\*\*/);
    assert.ok(markdown.includes(fixture.quote));
  }
  const unknown = await getViewpoint(mixed.id);
  assert.ok(unknown);
  assert.match(formatMarkdownCitation(unknown), /\*\*报道摘录（未核实为本人原话）\*\*/);
});

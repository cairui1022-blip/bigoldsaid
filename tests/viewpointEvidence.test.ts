import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { Pool } from 'pg';
import { getViewpoint } from '../src/db/repository.ts';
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
};

function useViewpointFixtures(t: TestContext, fixtures: EvidenceFixture[]) {
  const read = async (query: string | { text: string }, params: unknown[] = []) => {
    const text = typeof query === 'string' ? query : query.text;
    if (/^(begin|commit)$|^select pg_advisory_xact_lock|^\s*do \$\$/i.test(text)) return { rows: [] };
    if (/from "system_settings"/i.test(text)) {
      return { rows: [[params[0] === 'seed_schema_fingerprint' ? '2026-12-08-recent-quarter-wave-1' : 'applied']] };
    }
    if (/^select "id" from "leaders"/i.test(text)) return { rows: [['leader']] };
    if (/from "atomic_viewpoints" inner join "leaders"/i.test(text)) {
      const fixture = fixtures.find(f => f.id === params[0]);
      if (!fixture) return { rows: [] };
      return { rows: [[
        // Viewpoint, leader and detailed source projections (pg driver array mode).
        fixture.id, 'leader', 'source', '摘要', fixture.quote, null, null, null, fixture.citation ?? null,
        'prediction', '工业制造与物流', 'none', null, null, 'pending', null, null, null, null, false,
        fixture.verified, fixture.verified ? { kind: 'first_published' } : null, fixture.date, '2026-12-08T08:00:00Z',
        'leader', fixture.name, null, 'CEO', 'Company', 'CS', 'slate', null, null,
        'source', 'news', fixture.sourceUrl, fixture.title, fixture.rawText,
      ]] };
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

import assert from 'node:assert/strict';
import test from 'node:test';
import { forecastResearchNotice } from './format.ts';

test('a candidate outcome shows the AI-only status and a usable evidence link', () => {
  const notice = forecastResearchNotice({
    status: 'fulfilled', note: '已找到产品发布公告。', evidenceUrl: 'https://example.com/news',
  });
  assert.equal(notice.tone, 'info');
  assert.match(notice.message, /已兑现.*未经人工确认.*已找到产品发布公告/);
  assert.equal(notice.sourceUrl, 'https://example.com/news');
});

test('an unresolved candidate can show a link without claiming a confirmed outcome', () => {
  const notice = forecastResearchNotice({
    status: 'pending', note: '公告只有阶段进展。', evidenceUrl: 'https://example.com/progress',
  });
  assert.match(notice.message, /暂无足够可核对的证据.*公告只有阶段进展/);
  assert.equal(notice.sourceUrl, 'https://example.com/progress');
});

test('a non-public candidate link is not shown or used to suggest an outcome', () => {
  const notice = forecastResearchNotice({
    status: 'fulfilled', note: '无法打开的来源。', evidenceUrl: 'http://localhost/report',
  });
  assert.match(notice.message, /暂无足够可核对的证据/);
  assert.equal(notice.sourceUrl, undefined);
});

test('the English notice also separates an AI suggestion from a published outcome', () => {
  const notice = forecastResearchNotice({
    status: 'partially_met', note: 'The pilot is live.', evidenceUrl: 'https://example.com/pilot',
  }, 'en');
  assert.match(notice.message, /Suggested outcome: Partially met.*Not human-reviewed.*The pilot is live/);
});

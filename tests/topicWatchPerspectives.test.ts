import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepareTopicPerspectives, renderTopicPerspectives, resolveTopicPerspectives } from '../src/lib/topicWatchPerspectives.ts';
import type { TopicEntryCard } from '../src/types/topicWatch.ts';

const evidence = (id: string, speaker: string, quote: string, options: {
  url?: string; publishedDay?: string; firstAddedDay?: string; kind?: TopicEntryCard['kind'];
} = {}): TopicEntryCard => ({
  evidenceKey: `evidence-${id}`, canonicalUrl: options.url ?? `https://example.com/${id}`,
  sourceTitle: `来源 ${id}`, speaker, quote, summary: quote, publishedDay: options.publishedDay ?? '2026-12-16',
  verifiedAt: '2026-12-17T01:00:00.000Z', kind: options.kind ?? 'media',
  firstAddedAt: `${options.firstAddedDay ?? '2026-12-17'}T01:00:00.000Z`, firstAddedDay: options.firstAddedDay ?? '2026-12-17',
  isBackfill: false, isRead: false,
  topics: [{ topicId: 'topic-1', query: '测试话题', entryId: `00000000-0000-4000-8000-${id.padStart(12, '0').slice(-12)}`, usesCurrentRule: true }],
});

test('相似观点按真实发言人和去重表述计数，并把完整原话保留给页面核验', async () => {
  const prepared = prepareTopicPerspectives({
    topicId: 'topic-1', query: '比特币价格预测', totalEntries: 3,
    entries: [
      evidence('a', 'Alice', 'Bitcoin price target is 100,000 USD by December.'),
      evidence('b', 'Bob', 'Bitcoin price target is 102,000 USD by December.'),
      evidence('a-copy', 'Alice', 'Bitcoin price target is 100,000 USD by December.', { url: 'https://news.example/alice' }),
    ],
  }, '7d', '2026-12-17');
  let sentIds = false;
  const resolution = await resolveTopicPerspectives(prepared, async request => {
    sentIds = JSON.stringify(request).includes('evidence-') || JSON.stringify(request).includes('https://');
    assert.equal(request.evidence.length, 2);
    return { groups: [{ label: '目标价接近，预计年底前上涨', indexes: [0, 1] }] };
  });
  const page = renderTopicPerspectives(prepared, resolution);
  assert.equal(sentIds, false);
  assert.equal(page.counts.speakers, 2);
  assert.equal(page.counts.statements, 2);
  assert.equal(page.groups[0].speakerCount, 2);
  assert.equal(page.groups[0].statementCount, 2);
  assert.equal(page.groups[0].sourceCount, 2);
  assert.equal(page.groups[0].sourceReferenceCount, 3);
  assert.equal(page.speakers.find(item => item.speaker === 'Alice')?.statementIds.length, 1);
  assert.ok(page.statements.every(item => item.entryId && item.quote && item.publishedDay && item.firstAddedDay));
});

test('不同目标、期限、币种或前提的价格预测不会被模型误归为一组', async () => {
  const predictions = [
    'Bitcoin price target is 100,000 USD by December, assuming inflows continue.',
    'Bitcoin price target is 120,000 USD by December, assuming inflows continue.',
    'Bitcoin price target is 100,000 USD by 2027, assuming inflows continue.',
    'Bitcoin price target is 100,000 EUR by December, assuming inflows continue.',
    'Bitcoin price target is 100,000 USD by December, assuming outflows continue.',
  ];
  const prepared = prepareTopicPerspectives({
    topicId: 'topic-1', query: '比特币价格预测', totalEntries: predictions.length,
    entries: predictions.map((quote, index) => evidence(`${index}`, `Speaker ${index}`, quote)),
  }, '7d', '2026-12-17');
  const labels = new Map(prepared.modelEvidence.map(item => [item.speaker, item.index]));
  const indexes = prepared.modelEvidence.map(item => item.index);
  const resolution = await resolveTopicPerspectives(prepared, async () => ({
    groups: indexes.slice(1).map(index => ({ label: '相同价格目标', indexes: [labels.get('Speaker 0')!, index] })),
  }));
  const page = renderTopicPerspectives(prepared, resolution);
  assert.equal(page.groups.length, 0);
  assert.equal(page.statements.length, 5);
});

test('同一发言人的多条不同观点全部保留，重复转载不冒充新的支持者', async () => {
  const prepared = prepareTopicPerspectives({
    topicId: 'topic-1', query: '比特币发展', totalEntries: 4,
    entries: [
      evidence('a1', 'Alice', 'Institutional custody will drive adoption.', { publishedDay: '2026-12-15' }),
      evidence('a2', 'Alice', 'Regulatory clarity will drive adoption.', { publishedDay: '2026-12-16' }),
      evidence('a3', 'Alice', 'Institutional custody will drive adoption.', { url: 'https://copy.example/alice' }),
      evidence('repost', 'Alice Research', 'Institutional custody will drive adoption.', { url: 'https://example.com/a1' }),
    ],
  }, '7d', '2026-12-17');
  const bySpeaker = new Map(prepared.modelEvidence.map(item => [item.speaker, item.index]));
  const resolution = await resolveTopicPerspectives(prepared, async () => ({
    groups: [{ label: '机构托管推动采用', indexes: [bySpeaker.get('Alice')!, bySpeaker.get('Alice Research')!] }],
  }));
  const page = renderTopicPerspectives(prepared, resolution);
  const alice = page.speakers.find(item => item.speaker === 'Alice');
  assert.equal(alice?.statementIds.length, 2);
  assert.equal(page.counts.speakers, 2);
  assert.equal(page.counts.statements, 3);
  assert.equal(page.groups[0].speakerCount, 2);
  assert.equal(page.groups[0].sourceCount, 1);
  assert.equal(page.groups[0].independentSourceWarning, true);
  assert.equal(page.statements.find(item => item.speaker === 'Alice' && item.quote.startsWith('Institutional'))?.duplicateCount, 2);
});

test('明显相反的非价格判断不会因主题相同被归为相近观点', async () => {
  const prepared = prepareTopicPerspectives({
    topicId: 'topic-1', query: '比特币采用', totalEntries: 2,
    entries: [
      evidence('yes', 'Optimist', 'Regulatory clarity will accelerate Bitcoin adoption.'),
      evidence('no', 'Skeptic', 'Regulatory clarity will not accelerate Bitcoin adoption.'),
    ],
  }, '7d', '2026-12-17');
  const indexes = new Map(prepared.modelEvidence.map(item => [item.speaker, item.index]));
  const page = renderTopicPerspectives(prepared, await resolveTopicPerspectives(prepared, async () => ({
    groups: [{ label: '监管与采用有关', indexes: [indexes.get('Optimist')!, indexes.get('Skeptic')!] }],
  })));
  assert.equal(page.groups.length, 0);
  assert.equal(page.counts.ungroupedStatements, 2);
});

test('模型失败或只给同一发言人分组时仍返回完整逐人观点且不编造相似数量', async () => {
  const prepared = prepareTopicPerspectives({
    topicId: 'topic-1', query: '比特币发展', totalEntries: 2,
    entries: [
      evidence('a', 'Alice', 'Institutional custody will drive adoption.'),
      evidence('a2', 'Alice', 'Institutional custody will drive adoption.'),
    ],
  }, '7d', '2026-12-17');
  const invalid = await resolveTopicPerspectives(prepared, async () => ({
    groups: [{ label: '只有一个人', indexes: [0, 1] }],
  }));
  assert.equal(renderTopicPerspectives(prepared, invalid).groups.length, 0);
  const failed = await resolveTopicPerspectives(prepared, async () => { throw new Error('provider unavailable'); });
  const page = renderTopicPerspectives(prepared, failed);
  assert.equal(page.semanticState, 'unavailable');
  assert.equal(page.counts.speakers, 1);
  assert.equal(page.counts.statements, 1);
  assert.equal(page.groups.length, 0);
});

test('AI 不可用时仍可用明确且同口径的接近目标价作为保守统计，说明中不带模型编造内容', async () => {
  const quotes = [
    'Bitcoin price target is 100,000 USD by December.',
    'Bitcoin price target is 105,000 USD by December.',
    'Bitcoin price target is 150,000 USD by December.',
  ];
  const prepared = prepareTopicPerspectives({
    topicId: 'topic-1', query: '比特币价格预测', totalEntries: quotes.length,
    entries: quotes.map((quote, index) => evidence(`${index}`, `Speaker ${index}`, quote)),
  }, '7d', '2026-12-17');
  const page = renderTopicPerspectives(prepared, await resolveTopicPerspectives(prepared, async () => {
    throw new Error('provider unavailable');
  }));
  assert.equal(page.semanticState, 'unavailable');
  assert.equal(page.groups.length, 1);
  assert.equal(page.groups[0].speakerCount, 2);
  assert.equal(page.groups[0].label, '价格目标接近');
  assert.equal(page.groups[0].statements.length, 2);
});

test('资料超过分析窗口时明确标出截断，筛选范围按首次入池日计算', () => {
  const entries = Array.from({ length: 81 }, (_, index) => evidence(`${index}`, `Speaker ${index}`,
    `Distinct verified statement ${index}. There is enough text to verify this opinion.`,
    { firstAddedDay: index < 10 ? '2026-12-17' : '2026-11-01' }));
  const recent = prepareTopicPerspectives({ topicId: 'topic-1', query: '比特币发展', entries, totalEntries: entries.length }, '7d', '2026-12-17');
  assert.equal(recent.range, '7d');
  assert.equal(recent.fromDay, '2026-12-11');
  assert.equal(recent.statements.length, 10);
  assert.equal(recent.truncated, false);
  const all = prepareTopicPerspectives({ topicId: 'topic-1', query: '比特币发展', entries, totalEntries: 200 }, 'all', '2026-12-17');
  assert.equal(all.statements.length, 80);
  assert.equal(all.truncated, true);
  assert.equal(all.totalStatements, 81);
});

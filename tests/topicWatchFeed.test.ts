import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTopicDailyAnalysis } from '../src/lib/topicWatchAnalysis.ts';
import type { TopicAnalysisInput } from '../src/types/topicWatch.ts';

const quote = 'My target is 100,000 USD by December, assuming inflows continue.';
const input: TopicAnalysisInput = {
  query: '比特币价格和发展', day: '2026-12-17', truncated: false,
  current: [{ entryId: 'private-current', speaker: 'First Researcher', quote, publishedDay: '2026-12-17', kind: 'official' }],
  prior: [{ entryId: 'private-prior', speaker: 'Second Researcher', quote: 'The expected ceiling is 80,000 USD.', publishedDay: '2026-12-16', kind: 'media' }],
};

test('analysis cites exact extracts, maps current and earlier evidence, and externalizes no IDs', async () => {
  const summary = await buildTopicDailyAnalysis(input, async request => {
    assert.deepEqual(Object.keys(request).sort(), ['evidence', 'query']);
    assert.equal(JSON.stringify(request).includes('private-'), false);
    return { highlights: [{ aspect: '价格预期', kind: 'disagreement', text: quote, indexes: [0, 1] }] };
  });
  assert.equal(summary.state, 'ready');
  assert.deepEqual(summary.lastGood?.highlights[0].evidenceIds, ['private-current', 'private-prior']);
});

test('an unsupported target, a fabricated citation, and a failed provider cannot produce a good snapshot', async () => {
  for (const [text, indexes] of [[quote.replace('100,000', '150,000'), [0]], [quote, [42]]] as const) {
    const analysis = await buildTopicDailyAnalysis(input, async () => ({ highlights: [{ aspect: '价格预期', kind: 'judgment', text, indexes: [...indexes] }] }));
    assert.equal(analysis.state, 'failed');
    assert.equal(analysis.lastGood, null);
  }
  const failure = await buildTopicDailyAnalysis(input, async () => { throw new Error('provider unavailable'); });
  assert.equal(failure.state, 'failed');
});

test('一致的原话不算分歧，生成的节选不能删掉报价前提', async () => {
  const repeated = { ...input, prior: [{ ...input.prior[0], quote: quote.slice(0, -1) }] };
  const analysis = await buildTopicDailyAnalysis(repeated, async () => ({ highlights: [{
    aspect: '价格预期', kind: 'disagreement', text: 'My target is 100,000 USD by December', indexes: [0, 1],
  }] }));
  assert.equal(analysis.state, 'ready');
  assert.equal(analysis.lastGood?.highlights[0].kind, 'judgment');
  assert.equal(analysis.lastGood?.highlights[0].text, quote);
});

test('同口径的不同报价并列展示双方完整原话并保留各自证据', async () => {
  const earlier = quote.replace('100,000', '80,000');
  const comparable = { ...input, prior: [{ ...input.prior[0], quote: earlier }] };
  const result = await buildTopicDailyAnalysis(comparable, async () => ({ highlights: [{
    aspect: '价格预期', kind: 'disagreement', text: quote, indexes: [0, 1],
  }] }));
  const highlight = result.lastGood?.highlights[0];
  assert.equal(highlight?.kind, 'disagreement');
  assert.ok(highlight?.text.includes(quote) && highlight.text.includes(earlier));
  assert.deepEqual(highlight?.evidenceIds, ['private-current', 'private-prior']);
});

test('迟入池的旧原话与先后不明的同日原话只并列，不标新变化', async () => {
  const earlierPrice = quote.replace('100,000', '80,000');
  for (const [currentDay, priorDay] of [['2026-12-14', '2026-12-16'], ['2026-12-16', '2026-12-16']]) {
    const sample = { ...input,
      current: [{ ...input.current[0], publishedDay: currentDay, quote: earlierPrice }],
      prior: [{ ...input.prior[0], publishedDay: priorDay, speaker: input.current[0].speaker, quote }],
    };
    const result = await buildTopicDailyAnalysis(sample, async () => ({ highlights: [{
      aspect: '价格预期', kind: 'change', text: earlierPrice, indexes: [0, 1],
    }] }));
    const highlight = result.lastGood?.highlights[0];
    assert.equal(highlight?.kind, 'judgment');
    assert.ok(highlight?.text.includes(earlierPrice) && highlight.text.includes(quote));
    assert.deepEqual(highlight?.evidenceIds, ['private-current', 'private-prior']);
  }
});

test('明确较晚的原文才可标新变化，包括同日有可比时刻的两条原文', async () => {
  const older = quote.replace('100,000', '80,000');
  const sample = { ...input,
    current: [{ ...input.current[0], sourcePublishedAt: '2026-12-17T18:30:00+08:00' }],
    prior: [{ ...input.prior[0], quote: older, speaker: input.current[0].speaker, publishedDay: input.current[0].publishedDay,
      sourcePublishedAt: '2026-12-17T09:00:00+08:00' }],
  };
  const generate = async () => ({ highlights: [{ aspect: '价格预期', kind: 'change' as const, text: quote, indexes: [0, 1] }] });
  assert.equal((await buildTopicDailyAnalysis(sample, generate)).lastGood?.highlights[0].kind, 'change');
  const reversed = { ...sample, current: [{ ...sample.current[0], sourcePublishedAt: '2026-12-17T18:30:00+14:00' }] };
  const earlierInUtc = { ...reversed, prior: [{ ...sample.prior[0], sourcePublishedAt: '2026-12-17T09:00:00-05:00' }] };
  assert.equal((await buildTopicDailyAnalysis(earlierInUtc, generate)).lastGood?.highlights[0].kind, 'judgment');
});

test('来源时区不全且相邻日期的实际时段重叠时，只并列显示原话', async () => {
  const older = quote.replace('100,000', '80,000');
  const generate = async () => ({ highlights: [{ aspect: '价格预期', kind: 'change' as const, text: quote, indexes: [0, 1] }] });
  for (const [a, b] of [
    ['2026-12-17T00:08:00+14:00', undefined],
    [undefined, '2026-12-16T23:55:00-10:00'],
    [undefined, undefined],
  ]) {
    const sample = { ...input, current: [{ ...input.current[0], sourcePublishedAt: a }],
      prior: [{ ...input.prior[0], quote: older, speaker: input.current[0].speaker, sourcePublishedAt: b }] };
    const highlight = (await buildTopicDailyAnalysis(sample, generate)).lastGood?.highlights[0];
    assert.equal(highlight?.kind, 'judgment');
    assert.deepEqual(highlight?.evidenceIds, ['private-current', 'private-prior']);
  }
  const clear = { ...input, current: [{ ...input.current[0], sourcePublishedAt: '2026-12-17T23:59:00-10:00' }],
    prior: [{ ...input.prior[0], quote: older, speaker: input.current[0].speaker }] };
  assert.equal((await buildTopicDailyAnalysis(clear, generate)).lastGood?.highlights[0].kind, 'change');
});

test('报价不变而年份或前提数值变化时，不标价格分歧', async () => {
  const current = 'My Bitcoin price target is 100,000 USD by 2027, only if inflows reach 10 billion USD.';
  for (const prior of [current.replace('2027', '2028'), current.replace('10 billion', '20 billion')]) {
    const sample = { ...input, current: [{ ...input.current[0], quote: current }], prior: [{ ...input.prior[0], quote: prior }] };
    const result = await buildTopicDailyAnalysis(sample, async () => ({ highlights: [{
      aspect: '价格预期', kind: 'disagreement', text: current, indexes: [0, 1],
    }] }));
    const highlight = result.lastGood?.highlights[0];
    assert.equal(highlight?.kind, 'judgment');
    assert.ok(highlight?.text.includes(current) && highlight.text.includes(prior));
  }
});

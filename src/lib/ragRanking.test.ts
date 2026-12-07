import assert from 'node:assert/strict';
import test from 'node:test';
import * as retrieval from './ragRanking.ts';

function row(id: string, summary: string, name = 'Jensen Huang', embedding: number[] | null = null) {
  return {
    id, summary, leaderId: name, leader: { name, nameCn: null, company: '' },
    domainTag: 'AI', sourceDateVerified: true, targetYear: null, evidenceQuote: summary,
    evidenceTranslation: null, reasoningPremise: null, publishedAt: '2025-01-01', embedding,
  };
}

test('a named person does not turn off-topic quotes into relevant evidence', () => {
  assert.deepEqual(retrieval.rankRagViewpoints('老黄怎么看液冷散热？', [row('irrelevant', '我喜欢皮衣')], null), []);
});

test('aliases help rank a topical match, but never at the cost of verified provenance', () => {
  const entries = [row('other', '液冷散热', 'Lisa Su'), row('match', '液冷散热'), { ...row('unverified', '老黄液冷散热'), sourceDateVerified: false }];
  assert.deepEqual(retrieval.rankRagViewpoints('老黄怎么看液冷散热？', entries, null).map((entry) => entry.vp.id), ['match', 'other']);
});

test('an exact embedding rescues a vocabulary mismatch', () => {
  assert.equal(retrieval.rankRagViewpoints('散热', [row('semantic', '热管理', 'Lisa Su', [1, 0])], [1, 0])[0]?.vp.id, 'semantic');
});

test('a nickname mentioned in a source cannot satisfy a topic query by itself', () => {
  const pool = [row('jacket', '老黄分享了他的皮衣收藏'), row('cooling', '液冷散热需要新的基础设施')];
  assert.deepEqual(retrieval.rankRagViewpoints('老黄怎么看液冷散热？', pool, null).map(({ vp }) => vp.id), ['cooling']);
});

test('an English full name or Chinese display name alone cannot be the lexical match', () => {
  const offTopic = { ...row('jacket', 'Jensen Huang 黄仁勋分享了他的皮衣收藏'), leader: { name: 'Jensen Huang', nameCn: '黄仁勋' } };
  assert.deepEqual(retrieval.rankRagViewpoints('What does Jensen Huang think about liquid cooling?', [offTopic], null), []);
  assert.deepEqual(retrieval.rankRagViewpoints('黄仁勋怎么看液冷散热？', [offTopic], null), []);
});

test('topic and company keywords used for person discovery remain available for topical search', () => {
  assert.equal(retrieval.rankRagViewpoints('怎么看世界模型？', [row('world-model', '世界模型的研发路线', 'Lisa Su')], null)[0]?.vp.id, 'world-model');
  assert.equal(retrieval.rankRagViewpoints('英伟达有哪些公开发言？', [row('nvidia', '英伟达发布新架构', 'Lisa Su')], null)[0]?.vp.id, 'nvidia');
});

test('display names use exact word boundaries, and locally added Chinese names are recognized', () => {
  const target = { ...row('target', '陈晓谈了资本支出', 'Xiao Chen'), leader: { name: 'Xiao Chen', nameCn: '陈晓' } };
  assert.deepEqual(retrieval.rankRagViewpoints('陈晓怎么看液冷散热？', [target], null), []);
  const topical = row('topic', 'superconducting magnets', 'Su');
  assert.equal(retrieval.rankRagViewpoints('superconducting', [topical], null)[0]?.vp.id, 'topic');
});

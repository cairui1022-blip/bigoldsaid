import assert from 'node:assert/strict';
import test from 'node:test';
import * as identity from './autoCrawlVerify.ts';

const first = {
  id: 'english', leaderId: 'one', publishedAt: new Date('2026-12-09T00:00:00Z'),
  viewpointType: 'judgment', sourceUrl: 'https://aidaily.fyi/en/a/2027-vision-for-ai-and-robotics-261209',
  evidenceQuote: 'Hitting peak performance at Figure and Hark, great to walk through the 2027 vision 2027 is the year of AI and robotics',
  summary: 'Adcock在Figure与Hark董事会后明确将2027年定调为“AI与机器人技术之年”，暗示其核心产品与模型将在该年度进入关键兑现阶段。',
  sourceDateVerified: true, title: 'Brett Adcock 2027 vision',
};
const localized = {
  ...first, id: 'chinese', sourceUrl: 'https://aidaily.fyi/zh/a/2027-vision-for-ai-and-robotics-261209',
  summary: 'Adcock在Figure与Hark第四季度董事会后明确将2027年定调为“AI与机器人技术之年”，暗示两家公司已达巅峰表现并即将进入规模化兑现阶段。',
  evidenceQuote: 'At peak performance at Figure and Hark, nice to map out the 2027 vision. 2027 is the year of AI and robotics.',
};

test('published localized copies show once, while the second source stays available', () => {
  const groups = identity.groupPublicStatements([first, localized]);
  assert.deepEqual([...groups.hiddenIds], ['chinese']);
  assert.deepEqual(groups.relatedSources.get('english'), [{ url: localized.sourceUrl, title: localized.title }]);
  assert.deepEqual(groups.relatedSources.get('chinese'), [{ url: first.sourceUrl, title: first.title }], 'links to either archived ID still show the other source');
});

test('an exact short quote is a duplicate within one source, but not across sources', () => {
  const short = { ...first, evidenceQuote: 'Start shipping now.' };
  assert.equal(identity.sameStatementEvidence(short, short), true);
  assert.equal(identity.sameStatementEvidence(short, { ...short, sourceUrl: localized.sourceUrl }), false);
});

test('different quotes in the same article, speakers or dates remain independent', () => {
  const groups = identity.groupPublicStatements([
    first,
    { ...first, id: 'other-quote', evidenceQuote: 'The first shipments are already underway in California and will expand only after validation.' },
    { ...localized, id: 'other-speaker', leaderId: 'two' },
    { ...localized, id: 'other-day', publishedAt: new Date('2026-12-10T00:00:00Z') },
  ]);
  assert.deepEqual([...groups.hiddenIds], []);
});

test('an exact quote keeps the direct post instead of a syndication when both are verified', () => {
  const direct = { ...first, id: 'x', sourceUrl: 'https://x.com/adcock_brett/status/2234567890', title: null };
  const groups = identity.groupPublicStatements([first, direct]);
  assert.deepEqual([...groups.hiddenIds], ['english']);
  assert.deepEqual(groups.relatedSources.get('x'), [{ url: first.sourceUrl, title: first.title }]);
});

test('the collection does not replace a human-reviewed viewpoint with a newer copy', () => {
  const reviewed = { ...first, id: 'reviewed', humanReviewed: true };
  const groups = identity.groupPublicStatements([localized, reviewed]);
  assert.deepEqual([...groups.hiddenIds], ['chinese']);
});

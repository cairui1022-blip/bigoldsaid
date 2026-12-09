import assert from 'node:assert/strict';
import test from 'node:test';
import type { ViewpointRecord } from '../types/research.ts';
import * as forecast from './forecastTimeline.ts';
import { addCalendarMonths, buildForecastTimeline, currentForecastAsOf, forecastTarget, forecastWindowKey } from './forecastTimeline.ts';
import { isReviewDue, predictionReviewStatus } from './format.ts';
import { reviewedForecasts } from './reviewedForecasts.ts';

function prediction(quote: string, date: string, overrides: Partial<ViewpointRecord> = {}): ViewpointRecord {
  return {
    id: quote, leaderId: 'person', rawContentId: 'source', summary: quote, evidenceQuote: quote,
    evidenceTranslation: null, videoTimestampSec: null, screenshotUrl: null, sourceCitation: null,
    viewpointType: 'prediction', domainTag: 'AI与世界模型', timeHorizon: '3y', targetYear: 2029,
    reasoningPremise: null, verificationStatus: 'pending', verificationNote: null, verificationEvidenceUrl: null,
    verifiedAt: null, createdAt: date, publishedAt: date, sourceDateVerified: true,
    sourcePublishedDate: date, dateDetails: { kind: 'spoken' },
    leader: { id: 'person', name: 'Person', nameCn: null, title: '', company: '', avatarInitials: '', avatarTone: '', avatarUrl: null, xHandle: null },
    source: { id: 'source', platform: 'interview', sourceUrl: 'https://example.com/original', title: null, rawText: quote },
    ...overrides,
  };
}

test('timeline keyword matching covers original quotes, company names and leader aliases', () => {
  const musk = prediction('Beta launch announced', '2026-11-01', {
    summary: '轨道电力规划',
    leader: { ...prediction('', '2026-11-01').leader, name: 'Elon Musk', company: 'SpaceX' },
  });
  assert.equal(forecast.matchesForecastQuery(musk, '  BETA  '), true);
  assert.equal(forecast.matchesForecastQuery(musk, '电力'), true);
  assert.equal(forecast.matchesForecastQuery(musk, 'SpaceX'), true);
  assert.equal(forecast.matchesForecastQuery(musk, '老马'), true);
  assert.equal(forecast.matchesForecastQuery(musk, ''), true);
  assert.equal(forecast.matchesForecastQuery(musk, '光子芯片'), false);
});

test('synthesis uses only current server-window entries that also match the visible filter', () => {
  const entry = (id: string, summary: string) => ({ viewpoint: prediction(summary, '2026-11-01', { id }) });
  const rows = [entry('shown', '电力容量'), entry('new', '电力供给'), entry('unrelated', '订阅收入')];
  assert.deepEqual(
    forecast.forecastSynthesisEntries(rows, '电力', ['shown', 'unrelated', 'deleted', 'shown']).map(row => row.viewpoint.id),
    ['shown'],
  );
  assert.deepEqual(forecast.forecastSynthesisEntries(rows, '电力', []), []);
  assert.deepEqual(forecast.forecastSynthesisEntries(rows, '不存在的关键词'), []);
});

test('calendar month offsets preserve the day where possible and clamp at month end', () => {
  assert.equal(addCalendarMonths('2026-11-29', 3), '2027-02-28');
  assert.equal(addCalendarMonths('2024-01-31', 1), '2024-02-29');
  assert.equal(addCalendarMonths('2024-02-29', 12), '2025-02-28');
  assert.equal(addCalendarMonths('2026-11-29', -120), '2016-11-29');
});

test('relative deadlines use the spoken date and preserve explicit ranges', () => {
  const relative = prediction('We expect a launch in 3 to 6 months.', '2026-10-31', {
    dateDetails: { kind: 'spoken', republishedOn: '2026-11-02' },
  });
  assert.equal(forecastTarget(relative)?.label, '2027-01-31 至 2027-04-30');
  assert.equal(forecastTarget({ ...relative, dateDetails: { kind: 'republished' } }), null);
  assert.equal(forecastTarget(prediction('未来1个月至3个月会出现拐点', '2026-11-29'))?.label, '2026-12-29 至 2027-02-28');
  assert.equal(forecastTarget(prediction('未来3个月到1年会出现拐点', '2026-11-29')), null);
  assert.equal(forecastTarget(prediction('The change is coming eventually.', '2026-10-31')), null);
});

test('windows partition upcoming target dates and preserve recurring calendar labels', () => {
  const snapshot = '2026-11-29';
  const rows = [
    prediction('Launch in 2026-11-29.', '2026-10-20'),
    prediction('Launch in 2026-12-29.', '2026-10-20'),
    prediction('Launch in 2026-12-30.', '2026-10-20'),
    prediction('We expect a result in 2026.', '2025-07-23'),
    prediction('Launch in 2027-11-29.', '2026-10-20'),
    prediction('Launch in 2027-11-30.', '2026-10-20'),
    prediction('Launch in 2025-06.', '2025-01-29'),
    prediction('Launch in 2042.', '2026-10-20'),
    prediction('Launch in 2027-02-30.', '2026-10-20'),
    prediction('Launch in 2027.', '2016-11-28'),
    prediction('Another launch in 2027.', '2016-11-29'),
    prediction('Launch sometime.', '2026-11-30'),
    prediction('Launch by 2027.', '2026-10-20', { sourceDateVerified: false }),
  ];
  const timeline = buildForecastTimeline(rows, snapshot);
  assert.equal(timeline.reviewedViewpoints, 10);
  assert.deepEqual(timeline.windows.map(window => window.entries.length), [2, 2, 0, 0, 1, 2, 0, 0]);
  assert.equal(timeline.windows[1].entries[1].target?.label, '2026 年');
  assert.equal(timeline.expired.length, 1);
  assert.equal(timeline.beyond.length, 1);
  assert.equal(timeline.undated.length, 1);
  assert.equal(timeline.unverified.length, 1);
  assert.equal(forecastWindowKey('1y'), forecastWindowKey('12m'));
});

test('results require a public source and must be known by the snapshot date', () => {
  const snapshot = '2026-11-29';
  const row = prediction('Launch in 2026-11-29.', '2026-10-20', {
    verificationStatus: 'fulfilled', verificationNote: 'Released.',
    verificationEvidenceUrl: 'https://example.com/launch',
    verifiedAt: '2026-11-29T16:00:00Z', humanReviewed: true,
  });
  assert.equal(buildForecastTimeline([row], snapshot).windows[0].entries[0].progress, undefined);
  row.verifiedAt = '2026-11-29T15:59:00Z';
  assert.equal(buildForecastTimeline([row], snapshot).windows[0].entries[0].progress?.label, '已兑现');
  row.verificationEvidenceUrl = 'http://localhost/launch';
  assert.equal(buildForecastTimeline([row], snapshot).windows[0].entries[0].progress, undefined);
});

test('live verification recorded today is immediately visible in default timeline', () => {
  const today = currentForecastAsOf();
  const row = prediction(`Launch in ${addCalendarMonths(today, -1)}.`, addCalendarMonths(today, -2), {
    verificationStatus: 'fulfilled',
    verificationNote: 'Confirmed launched.',
    verificationEvidenceUrl: 'https://example.com/confirmed',
    verifiedAt: new Date().toISOString(), humanReviewed: true,
  });
  const timeline = buildForecastTimeline([row]);
  assert.equal(timeline.asOf, today);
  assert.equal(timeline.expired.length, 1);
  assert.equal(timeline.expired[0].progress?.label, '已兑现');
});

test('legacy unconfirmed results do not settle an expired prediction', () => {
  const row = prediction('Launch in 2025-06.', '2025-01-29', {
    verificationStatus: 'fulfilled', verificationNote: 'Unconfirmed legacy result',
    verificationEvidenceUrl: 'https://example.com/launch', verifiedAt: '2025-07-23T01:00:00Z',
  });
  const overdue = buildForecastTimeline([row], '2026-11-29').expired[0];
  assert.equal(overdue.progress, undefined);
  assert.equal(isReviewDue(row, new Date('2026-11-29T01:00:00Z')), true);
  const publicRecord = forecast.publicForecastReview(row, '2026-11-29');
  assert.equal(publicRecord.verificationStatus, 'pending');
  assert.equal(publicRecord.verificationNote, null);
  assert.equal(publicRecord.verificationEvidenceUrl, null);
  assert.equal(publicRecord.verifiedAt, null);
  assert.equal(row.verificationNote, 'Unconfirmed legacy result');
  const confirmed = { ...row, humanReviewed: true };
  assert.equal(forecast.publicForecastReview(confirmed, '2026-11-29').verificationStatus, 'fulfilled');
});

test('a confirmed result with an unverified original source is not settled', () => {
  const row = prediction('Launch in 2025-06.', '2025-01-29', {
    verificationStatus: 'fulfilled', verificationNote: 'Manually confirmed',
    verificationEvidenceUrl: 'https://example.com/launch', verifiedAt: '2025-07-23T01:00:00Z',
    humanReviewed: true, sourceDateVerified: false,
  });
  assert.equal(forecast.verifiedForecastProgress(row, '2026-11-29'), undefined);
});

test('an interim milestone stays in the due queue rather than becoming a final result', () => {
  const row = prediction('Global electricity demand from data centres is set to more than double over the next five years', '2025-04-10', {
    leader: { ...prediction('', '2025-04-10').leader, name: 'Fatih Birol' },
    source: {
      ...prediction('', '2025-04-10').source!,
      sourceUrl: 'https://www.iea.org/news/ai-is-set-to-drive-surging-electricity-demand-from-data-centres-while-offering-the-potential-to-transform-how-the-energy-sector-works',
    },
  });
  assert.equal(forecast.forecastProgress(row, '2031-01-15')?.label, '已有基线数据，2030 年结果待核');
  assert.equal(isReviewDue(row, new Date('2031-01-15T01:00:00Z')), true);
});

test('online research previews require an anchored forecast whose target period has begun', () => {
  const asOf = '2026-11-29';
  const past = prediction('Launch in 2025-06.', '2025-01-29');
  const future = prediction('Launch in 2027.', '2025-01-29');
  assert.equal(forecast.forecastResearchInput(past, asOf)?.targetLabel, '2025-06');
  assert.equal(forecast.forecastResearchInput(future, asOf), null);
  assert.equal(forecast.forecastResearchInput({ ...past, sourceDateVerified: false }, asOf), null);
  assert.equal(forecast.forecastResearchInput({ ...past, viewpointType: 'judgment' }, asOf), null);
});

test('explicitly withdrawing an archived outcome keeps the deadline but removes the result from public scoring', () => {
  const asOf = '2026-12-04';
  const sourceUrl = 'https://x.com/elonmusk/status/1832550322293837833';
  const archived = reviewedForecasts[sourceUrl];
  assert.ok(!Array.isArray(archived));
  const row = prediction(archived.quote, '2024-09-07', {
    leader: { ...prediction('', '2024-09-07').leader, name: 'Elon Musk' },
    source: { ...prediction('', '2024-09-07').source!, sourceUrl },
  });
  assert.equal(forecast.forecastProgress(row, asOf)?.label, '已延期');
  assert.equal(forecast.matchesForecastReviewFilter(row, 'reviewed', asOf), true);
  assert.equal(forecast.matchesForecastReviewFilter(row, 'pending', asOf), false);
  const write = forecast.forecastReviewWrite({ requestedStatus: 'pending', invalidated: false });
  assert.deepEqual(write, { reviewedByUid: null, verifiedAt: null, archivedReviewSuppressed: true });
  const withdrawn = forecast.publicForecastReview({ ...row, archivedReviewSuppressed: write.archivedReviewSuppressed, verifiedAt: null }, asOf);
  const entry = buildForecastTimeline([withdrawn], asOf).expired[0];
  assert.equal(entry.target?.endsOn, '2026-09-07');
  assert.equal(entry.progress, undefined);
  assert.equal(forecast.matchesForecastReviewFilter(withdrawn, 'reviewed', asOf), false);
  assert.equal(forecast.matchesForecastReviewFilter(withdrawn, 'pending', asOf), true);
  assert.equal(isReviewDue(withdrawn, new Date('2026-12-04T04:00:00Z')), true);
});

test('a reviewed outcome can be confirmed again and does not fall back if later invalidated', () => {
  const asOf = '2026-12-04';
  const sourceUrl = 'https://x.com/elonmusk/status/1832550322293837833';
  const archived = reviewedForecasts[sourceUrl];
  assert.ok(!Array.isArray(archived));
  const now = new Date('2026-11-26T04:00:00Z');
  const prior = prediction(archived.quote, '2024-09-07', {
    leader: { ...prediction('', '2024-09-07').leader, name: 'Elon Musk' },
    source: { ...prediction('', '2024-09-07').source!, sourceUrl },
  });
  assert.deepEqual(forecast.forecastReviewWrite({ invalidated: false }), {});
  const invalidated = forecast.forecastReviewWrite({ invalidated: true });
  const edited = { ...prior, reasoningPremise: 'Updated assumptions.', archivedReviewSuppressed: invalidated.archivedReviewSuppressed };
  assert.equal(forecast.forecastProgress(edited, asOf), undefined);

  const write = forecast.forecastReviewWrite({ reviewerUid: 'editor', invalidated: false }, now);
  const confirmed = forecast.publicForecastReview({
    ...edited, archivedReviewSuppressed: write.archivedReviewSuppressed,
    verificationStatus: 'falsified', verificationNote: 'Reviewed against newer evidence.',
    verificationEvidenceUrl: 'https://example.com/review', humanReviewed: Boolean(write.reviewedByUid),
    verifiedAt: write.verifiedAt?.toISOString() ?? null,
  }, asOf);
  assert.equal(forecast.forecastProgress(confirmed, asOf)?.label, '已证伪');
  assert.equal(forecast.forecastProgress({ ...confirmed, humanReviewed: false }, asOf), undefined);
});

test('confirmed outcomes on undated forecasts stay visible with their public evidence', () => {
  const row = prediction('Launch sometime.', '2025-01-29', {
    verificationStatus: 'fulfilled', verificationNote: 'Confirmed launch.',
    verificationEvidenceUrl: 'https://example.com/launch', verifiedAt: '2025-07-23T01:00:00Z', humanReviewed: true,
  });
  const asOf = '2026-12-04';
  const entry = buildForecastTimeline([row], asOf).undated[0];
  assert.equal(entry.target, null);
  assert.equal(entry.progress?.label, '已兑现');
  assert.equal(entry.progress?.url, 'https://example.com/launch');
  assert.equal(predictionReviewStatus(row, new Date('2026-12-04T04:00:00Z'))?.label, '已兑现');
  assert.equal(isReviewDue(row, new Date('2026-12-04T04:00:00Z')), false);
  assert.equal(forecast.forecastResearchInput(row, asOf), null);
  assert.equal(buildForecastTimeline([{ ...row, humanReviewed: false }], asOf).undated[0].progress, undefined);
});

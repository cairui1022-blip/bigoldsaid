import { and, eq, inArray, isNull, or } from 'drizzle-orm';
import type { db } from './index.ts';
import { atomicViewpoints as viewpoints, leaders, rawContents } from './schema.ts';
import type { ConferenceAgenda } from '../lib/viewpointDates.ts';

type ContentWriter = Pick<typeof db, 'select' | 'update'>;

const ILYA_CONFERENCE_URLS = [
  'https://www.youtube.com/watch?v=1yvBqasHLZs',
  'https://www.youtube.com/watch?v=13CZPWmke6A',
];
const ILYA_LEGACY_QUOTE = 'Over the next 5 years, the winning labs will be those that unlock genuine generalization and self-directed reasoning with dramatically higher sample efficiency rather than merely scaling static datasets.';
const BLACKWELL_KEYNOTE_URLS = [
  'https://www.youtube.com/watch?v=_waPvOwL9Z8',
  'https://www.youtube.com/watch?v=jensen-rubin-cadence-2026',
];
const protectedSourceUrls = new Set([...ILYA_CONFERENCE_URLS, ...BLACKWELL_KEYNOTE_URLS]);

export function isContentReviewProtectedSource(sourceUrl: string) {
  return protectedSourceUrls.has(sourceUrl);
}

const ILYA_CONFERENCE_AGENDA: ConferenceAgenda = {
  date: '2024-12-13', // Vancouver calendar date, not the Beijing day of the event.
  city: '温哥华',
  sourceUrl: 'https://neurips.cc/virtual/2024/daily-schedule/?date=2024-12-13',
};

export function legacyConferenceAgenda(leaderName: string, sourceUrl: string, evidenceQuote: string): ConferenceAgenda | undefined {
  if (leaderName === 'Ilya Sutskever' && ILYA_CONFERENCE_URLS.includes(sourceUrl) && evidenceQuote === ILYA_LEGACY_QUOTE) {
    return ILYA_CONFERENCE_AGENDA;
  }
}

function untouchedPrediction(db: ContentWriter, leaderName: string, urls: string[], quote: string) {
  return and(
    inArray(viewpoints.leaderId, db.select({ id: leaders.id }).from(leaders).where(eq(leaders.name, leaderName))),
    inArray(viewpoints.rawContentId, db.select({ id: rawContents.id }).from(rawContents).where(inArray(rawContents.sourceUrl, urls))),
    eq(viewpoints.viewpointType, 'prediction'),
    eq(viewpoints.evidenceQuote, quote),
    isNull(viewpoints.originalQuoteFingerprint),
    isNull(viewpoints.reviewedByUid),
    eq(viewpoints.archivedReviewSuppressed, false),
  );
}

function noReviewDraft() {
  return and(eq(viewpoints.verificationStatus, 'pending'), isNull(viewpoints.verificationNote),
    isNull(viewpoints.verificationEvidenceUrl), isNull(viewpoints.verifiedAt));
}

export async function syncBlackwellUltraReviewLead(db: ContentWriter) {
  // AWS is a concrete availability lead, not proof of the original wording or delivery pace across providers.
  await db.update(viewpoints).set({
    verificationStatus: 'pending',
    verificationNote: 'AWS EC2 P6 产品页列出了搭载 Blackwell Ultra 的实例。它只说明 AWS 提供了相应产品，不能核实旧引文、1–3 个月交付期限或多家云厂商的机柜交付增速。',
    verificationEvidenceUrl: 'https://aws.amazon.com/ec2/instance-types/p6/',
    verifiedAt: null,
  }).where(and(
    untouchedPrediction(db, 'Jensen Huang', BLACKWELL_KEYNOTE_URLS,
      'Over the next one to three months, Blackwell Ultra rack deliveries will accelerate across hyperscalers as liquid-cooling supply chains clear bottlenecks.'),
    eq(viewpoints.summary, '未来 1-3 个月，随着液冷供应链瓶颈打通，Blackwell Ultra 整机柜交付将全面提速。'),
    eq(viewpoints.evidenceTranslation, '未来一到三个月内，随着液冷供应链瓶颈解除，Blackwell Ultra 机柜在超大规模云厂商中的交付将全面加速。'),
    eq(viewpoints.reasoningPremise, '高密度液冷机柜良率爬坡完成，北美与主权云客户积压订单进入集中兑现期。'),
    eq(viewpoints.domainTag, 'AI与世界模型'),
    eq(viewpoints.timeHorizon, '1m'),
    eq(viewpoints.targetYear, 2026),
    eq(viewpoints.videoTimestampSec, 320),
    eq(viewpoints.publishedAt, new Date('2026-11-25T18:00:00Z')),
    eq(viewpoints.sourceDateVerified, false),
    isNull(viewpoints.dateDetails),
    or(isNull(viewpoints.sourceCitation), eq(viewpoints.sourceCitation, 'NVIDIA GTC 2025 Keynote · Jensen Huang'),
      eq(viewpoints.sourceCitation, 'NVIDIA GTC 2025 Keynote · Jensen Huang on Blackwell Ultra, Vera Rubin & Physical AI')),
    or(noReviewDraft(), and(
      eq(viewpoints.verificationStatus, 'fulfilled'),
      eq(viewpoints.verificationEvidenceUrl, 'https://nvidianews.nvidia.com/'),
      eq(viewpoints.verificationNote, '2026 Q4 供应链核验：液冷机柜良率与产能爬坡在 Q4 明显提速，头部云厂商 Blackwell Ultra 机架交付已进入规模放量期。'),
      eq(viewpoints.verifiedAt, new Date('2026-11-25T00:00:00Z')),
    )),
  ));
}

export async function reconcileIlyaConferenceRecord(db: ContentWriter) {
  // Agenda slot, not a verified time of the alleged quote.
  const title = 'NeurIPS 2024 Test of Time Award Talk · Ilya Sutskever: Sequence to Sequence & Post-Pretraining';
  await db.update(viewpoints).set({
    summary: '这条旧记录关联 NeurIPS 2024 会议，但没有核实所称的“五年”预测，不据此计算预测期限。',
    sourceCitation: 'NeurIPS 2024 Test of Time · 旧引文待核',
    publishedAt: new Date(`${ILYA_CONFERENCE_AGENDA.date}T13:45:00-08:00`),
    sourceDateVerified: false,
    dateDetails: null,
    timeHorizon: 'none',
    targetYear: null,
    videoTimestampSec: null,
    evidenceTranslation: null,
    reasoningPremise: null,
    embedding: null,
  }).where(and(
    untouchedPrediction(db, 'Ilya Sutskever', ILYA_CONFERENCE_URLS, ILYA_LEGACY_QUOTE),
    noReviewDraft(),
    eq(viewpoints.sourceDateVerified, false),
    isNull(viewpoints.dateDetails),
    or(isNull(viewpoints.sourceCitation), eq(viewpoints.sourceCitation, title),
      eq(viewpoints.sourceCitation, 'NeurIPS 2024 Test of Time Talk · Ilya Sutskever')),
    eq(viewpoints.summary, '未来五年胜出的实验室将是突破高样本效率与自主泛化推理的团队，而非单纯堆砌静态数据。'),
    eq(viewpoints.evidenceTranslation, '未来五年胜出的实验室将是那些以极高样本效率解锁真正泛化与自主推理能力的团队，而非仅仅堆砌静态数据集。'),
    eq(viewpoints.reasoningPremise, '人类公开互联网文本总量仅有一份，预训练数据红利递减倒逼核心算法范式革新。'),
    eq(viewpoints.publishedAt, new Date('2026-11-03T20:00:00Z')),
    eq(viewpoints.videoTimestampSec, 1020),
    eq(viewpoints.timeHorizon, '5y'),
    eq(viewpoints.targetYear, 2031),
  ));
}

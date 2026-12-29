import type { ViewpointRecord } from '../types/research.ts';
import { manualPublicSourceUrl } from './sourceEvidence.ts';
import { publicationDate } from './publicationWindow.ts';
import { forecastProgress, forecastTarget, settledForecastOutcome } from './forecastTimeline.ts';
import {
  formatDateShort,
  VERIFICATION_TEXT_COLORS,
  viewpointExcerptLabel,
} from './formatLite.ts';

export * from './formatLite.ts';

export function predictionReviewStatus(v: ViewpointRecord, today = new Date()) {
  if (v.viewpointType !== 'prediction') return null;
  const asOf = publicationDate(today);
  const waitingTone = 'text-amber-800 dark:text-amber-300';
  if (!v.sourceDateVerified || !manualPublicSourceUrl(v.source?.sourceUrl)) {
    return { label: '原话或发言日待核', tone: waitingTone, due: false };
  }
  const target = forecastTarget(v);
  const review = forecastProgress(v, asOf);
  if (!target && !review) return { label: '期限未明确', tone: VERIFICATION_TEXT_COLORS.pending, due: false };
  const settled = settledForecastOutcome(review?.label);
  const due = Boolean(target && target.endsOn < asOf && !settled);
  if (review) {
    return {
      label: settled ? review.label : `${due ? '已到期 · ' : ''}已有进展，结果待核`,
      tone: settled ? VERIFICATION_TEXT_COLORS[settled] : waitingTone,
      due,
    };
  }
  return due
    ? { label: '已到期 · 结果待核', tone: waitingTone, due: true }
    : { label: '结果待核', tone: VERIFICATION_TEXT_COLORS.pending, due: false };
}

export function isReviewDue(v: ViewpointRecord, today = new Date()) {
  return predictionReviewStatus(v, today)?.due ?? false;
}

export function formatPkMarkdown(params: {
  domainLabel: string;
  leaderAName: string;
  leaderBName: string;
  viewpointsA: ViewpointRecord[];
  viewpointsB: ViewpointRecord[];
}): string {
  const renderList = (vps: ViewpointRecord[]) =>
    vps.length === 0
      ? '- 暂无该赛道入库观点'
      : vps
          .map(
            (v) => {
              const target = forecastTarget(v);
              return `- **${target ? `[${target.label}] ` : ''}${v.summary}**\n  - 推演前提：${v.reasoningPremise ?? '无'}\n  - ${viewpointExcerptLabel(v)}：${v.evidenceQuote}（${v.sourceDateVerified ? formatDateShort(v.publishedAt) : '刊期与引文待核'}）`;
            },
          )
          .join('\n');

  return [
    `# 双人观点 PK：${params.leaderAName} vs. ${params.leaderBName}`,
    `赛道维度：${params.domainLabel}`,
    '',
    `## ${params.leaderAName}`,
    renderList(params.viewpointsA),
    '',
    `## ${params.leaderBName}`,
    renderList(params.viewpointsB),
  ].join('\n');
}

import type { TopicCandidateState, TopicRunResult, TopicSourceCheckpoint, TopicSourceKind, TopicSourceResult, TopicSyncSummary, TopicTrigger } from '../types/topicWatch.ts';
import { beijingDayBounds, publicationDate } from './publicationWindow.ts';

export const TOPIC_DAILY_BUDGET = 10;
export const TOPIC_ANALYSIS_ATTEMPTS = 2;
export const TOPIC_CANDIDATE_ATTEMPTS = 4;
export const TOPIC_CANDIDATE_RETRY_MS = [10 * 60_000, 60 * 60_000, 6 * 60 * 60_000] as const;
export const TOPIC_LEASE_MS = 300_000;
export const TOPIC_RETRY_MS = 300_000;
export const TOPIC_SOURCE_KINDS = ['official', 'media', 'transcript', 'x', 'social'] as const;
export const REQUIRED_TOPIC_KINDS = ['official', 'media'] as const;
export const TOPIC_OPS_PAGE_SIZE = 25;

export function shiftTopicDay(day: string, offset: number): string {
  const utc = new Date(`${day}T00:00:00Z`);
  utc.setUTCDate(utc.getUTCDate() + offset);
  return utc.toISOString().slice(0, 10);
}

export function scheduledTopicDayReady(now: Date): boolean {
  return now.getTime() - beijingDayBounds(publicationDate(now)).start.getTime() >= 9 * 3_600_000;
}

export function planTopicWindow(trigger: TopicTrigger, now: Date, nextUncoveredDay: string | null) {
  const to = publicationDate(now);
  const normal = shiftTopicDay(to, -2);
  const earliest = shiftTopicDay(to, -6);
  const requested = trigger === 'first' || !nextUncoveredDay ? earliest
    : nextUncoveredDay && nextUncoveredDay < normal ? nextUncoveredDay : normal;
  return { from: requested < earliest ? earliest : requested, to,
    gap: requested < earliest ? { from: requested, to: shiftTopicDay(earliest, -1) } : null };
}

export function summarizeTopicCoverage(rows: Pick<TopicSourceResult, 'kind' | 'searched' | 'needsRetry' | 'status'>[]): TopicRunResult {
  const searchable = rows.filter(row => row.status !== 'unavailable');
  if (REQUIRED_TOPIC_KINDS.every(kind => searchable.some(row => row.kind === kind && row.searched)) &&
      searchable.every(row => row.searched && !row.needsRetry)) return 'completed';
  return searchable.some(row => row.searched) ? 'partial' : 'failed';
}

export function applyTopicCandidateOutcome(
  coverage: readonly TopicSourceCheckpoint[],
  candidate: { source_kind: TopicSourceKind; window_from: string; window_to: string },
  state: TopicCandidateState,
  inserted: number,
): TopicSourceCheckpoint[] {
  if (state !== 'verified' && state !== 'rejected' && state !== 'restricted') return [...coverage];
  return coverage.map(source => {
    if (source.kind !== candidate.source_kind || source.from !== candidate.window_from || source.to !== candidate.window_to) return source;
    if (state === 'verified') {
      return inserted > 0 ? { ...source, inserted: source.inserted + 1 } : { ...source, duplicates: source.duplicates + 1 };
    }
    return { ...source, blocked: source.blocked + 1 };
  });
}

export function topicSyncProgressState(state: TopicSyncSummary['state'], pendingCandidates: number): TopicSyncSummary['state'] {
  return state === 'completed' && pendingCandidates > 0 ? 'verifying' : state;
}

export function optionalTopicKinds(value: string | undefined): TopicSourceKind[] {
  const chosen = new Set(value?.split(',').map(item => item.trim()));
  return TOPIC_SOURCE_KINDS.filter(kind => kind !== 'official' && kind !== 'media' && chosen.has(kind));
}

export function activateUnavailableTopicSources(
  rows: readonly TopicSourceCheckpoint[],
  enabled: readonly TopicSourceKind[],
): TopicSourceCheckpoint[] {
  const active = new Set(enabled);
  return rows.map(row => row.status === 'unavailable' && active.has(row.kind)
    ? { ...row, status: 'pending' as const, searched: false, needsRetry: true, discovered: 0, blocked: 0, reasons: {} }
    : row);
}

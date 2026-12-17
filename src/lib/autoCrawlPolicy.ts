import { beijingDayBounds, publicationDate } from './publicationWindow.ts';

export const AUTO_CRAWL_DEFAULTS_VERSION = 2;
export const MAX_LOOKBACK_DAYS = 30;
export const MAX_BATCH_SIZE = 20;
export const SCHEDULE_RETRY_COOLDOWN_MS = 5 * 60_000;
// A scheduled pass can legitimately run for a long time: every leader needs a live search plus
// source reads. Only a run older than this is treated as abandoned by a previous process.
export const STALE_RUN_CUTOFF_MS = 90 * 60_000;

const hourFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai',
  hour: '2-digit',
  hourCycle: 'h23',
});

export function beijingHour(now: Date): number {
  return Number(hourFormatter.format(now)) % 24;
}

export interface RotationCoverage {
  batchSize: number;
  lookbackDays: number;
  cycleDays: number;
}

export function planRotationCoverage(input: {
  scopeCount: number;
  configuredBatch: number;
  configuredLookback: number;
}): RotationCoverage {
  const configuredBatch = Math.min(MAX_BATCH_SIZE, Math.max(1, Math.round(input.configuredBatch) || 1));
  const configuredLookback = Math.min(MAX_LOOKBACK_DAYS, Math.max(1, Math.round(input.configuredLookback) || 1));
  const scopeCount = Math.max(0, Math.floor(input.scopeCount));
  if (scopeCount === 0) {
    return { batchSize: configuredBatch, lookbackDays: configuredLookback, cycleDays: 0 };
  }

  // Everybody must be visited again before their statements fall out of the lookback window.
  // Keep one spare day so a statement published after the previous visit is still covered.
  const minBatchForWindow = Math.ceil(scopeCount / (MAX_LOOKBACK_DAYS - 1));
  const batchSize = Math.min(scopeCount, Math.max(configuredBatch, minBatchForWindow));
  const cycleDays = Math.ceil(scopeCount / batchSize);
  const lookbackDays = Math.min(MAX_LOOKBACK_DAYS, Math.max(configuredLookback, cycleDays + 1));
  return { batchSize, lookbackDays, cycleDays };
}

export type ScheduleDecision =
  | { action: 'start' }
  | { action: 'skip'; reason: 'disabled' | 'no_api_key' | 'running' | 'already_ran' | 'before_hour' | 'cooldown' };

export function decideScheduledRun(input: {
  enabled: boolean;
  hasApiKey: boolean;
  activeRunId: string | null;
  scheduleHourUtc8: number;
  lastScheduledDate: string | null;
  now: Date;
  lastAttemptAt: number | null;
  retryCooldownMs?: number;
}): ScheduleDecision {
  if (!input.enabled) return { action: 'skip', reason: 'disabled' };
  if (!input.hasApiKey) return { action: 'skip', reason: 'no_api_key' };
  if (input.activeRunId) return { action: 'skip', reason: 'running' };
  const today = publicationDate(input.now);
  if (input.lastScheduledDate === today) return { action: 'skip', reason: 'already_ran' };
  if (beijingHour(input.now) < input.scheduleHourUtc8) return { action: 'skip', reason: 'before_hour' };
  const cooldown = input.retryCooldownMs ?? SCHEDULE_RETRY_COOLDOWN_MS;
  if (input.lastAttemptAt !== null && input.now.getTime() - input.lastAttemptAt < cooldown) {
    return { action: 'skip', reason: 'cooldown' };
  }
  return { action: 'start' };
}

export function summarizeRunOutcome(input: {
  targeted: number;
  scanned: number;
  failed: number;
  saved?: number;
}): { status: 'completed' | 'failed'; errorMessage: string | null } {
  if (input.targeted <= 0) {
    return { status: 'failed', errorMessage: '本轮没有可采集的人物，请检查人物库或指定的采集范围。' };
  }
  if (input.scanned <= 0) {
    const saved = input.saved ? `；已保存 ${input.saved} 条已发布或待核验结果` : '';
    return {
      status: 'failed',
      errorMessage: `本轮 ${input.targeted} 位人物均未完成采集${saved}，请查看人物明细。`,
    };
  }
  if (input.failed > 0) {
    return {
      status: 'completed',
      errorMessage: `${input.failed}/${input.targeted} 位人物采集未完成，本轮结果不完整，请查看人物明细。`,
    };
  }
  return { status: 'completed', errorMessage: null };
}

export function resolveStoredPublishMode(parsed: {
  publishMode?: unknown;
  defaultsVersion?: unknown;
}): 'auto_publish' | 'review_queue' {
  // Settings written before the default change carried no version: they get the new default once.
  // An explicit choice saved afterwards is stamped with the version and always respected.
  if (parsed.defaultsVersion !== AUTO_CRAWL_DEFAULTS_VERSION) return 'auto_publish';
  return parsed.publishMode === 'review_queue' ? 'review_queue' : 'auto_publish';
}

type ScheduledOutcome = {
  startedAt: Date;
  finishedAt: Date | null;
  status: string;
  leadersFailed: number;
  errorMessage: string | null;
  retryOfRunId: string | null;
};

export function completedScheduleDate(run: ScheduledOutcome | null): string | null {
  return run?.status === 'completed' && !run.leadersFailed && !run.errorMessage && run.finishedAt
    ? publicationDate(run.startedAt) : null;
}

export function retryExhausted(run: ScheduledOutcome | null): boolean {
  return !!run?.retryOfRunId && !!run.finishedAt && !completedScheduleDate(run);
}

export function scheduledRetryState(run: ScheduledOutcome | null): 'in_progress' | 'exhausted' | 'eligible' | null {
  if (!run) return null;
  if (run.status === 'running') return run.retryOfRunId ? 'in_progress' : null;
  if (retryExhausted(run)) return 'exhausted';
  if (run.finishedAt && !completedScheduleDate(run)) return 'eligible';
  return null;
}

export interface ScheduleToday {
  date: string;
  dueAt: string;
  alertAt: string;
  status: 'disabled' | 'not_due' | 'waiting' | 'overdue' | 'running' | 'completed' | 'completed_zero' | 'partial' | 'failed';
  blocker: 'search_unavailable' | 'another_run' | null;
  firstStartedAt: string | null;
  startedLate: boolean;
  runId: string | null;
  latestRunItemsPublished: number | null;
  retry: ReturnType<typeof scheduledRetryState>;
}

export function describeScheduleToday(input: {
  now: Date;
  enabled: boolean;
  scheduleHourUtc8: number;
  hasApiKey: boolean;
  anotherRunActive: boolean;
  latestScheduled: (ScheduledOutcome & { id: string; itemsPublished: number }) | null;
  firstStartedAt: Date | null;
}): ScheduleToday {
  const date = publicationDate(input.now);
  const { start } = beijingDayBounds(date);
  const dueAt = new Date(start.getTime() + input.scheduleHourUtc8 * 3_600_000);
  const alertAt = new Date(dueAt.getTime() + 15 * 60_000);
  const run = input.latestScheduled;
  const todayRun = run && publicationDate(run.startedAt) === date ? run : null;
  const firstStartedAt = todayRun ? input.firstStartedAt ?? todayRun.startedAt : null;
  const blocker = !todayRun && input.enabled && input.now >= dueAt
    ? !input.hasApiKey ? 'search_unavailable' : input.anotherRunActive ? 'another_run' : null
    : null;
  let status: ScheduleToday['status'];
  if (!input.enabled) status = 'disabled';
  else if (!todayRun) status = input.now < dueAt ? 'not_due' : input.now < alertAt ? 'waiting' : 'overdue';
  else if (todayRun.status === 'running') status = 'running';
  else if (completedScheduleDate(todayRun)) status = todayRun.itemsPublished > 0 ? 'completed' : 'completed_zero';
  else status = todayRun.status === 'completed' ? 'partial' : 'failed';

  return {
    date, status, blocker, dueAt: dueAt.toISOString(), alertAt: alertAt.toISOString(),
    firstStartedAt: firstStartedAt?.toISOString() ?? null,
    startedLate: !!firstStartedAt && firstStartedAt >= alertAt,
    runId: todayRun?.id ?? null,
    latestRunItemsPublished: todayRun?.itemsPublished ?? null,
    retry: scheduledRetryState(todayRun),
  };
}

export function staleRunCutoff(now: Date): Date {
  return new Date(now.getTime() - STALE_RUN_CUTOFF_MS);
}

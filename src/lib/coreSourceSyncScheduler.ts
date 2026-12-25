import type { CoreSourceSyncRepository } from '../db/coreSourceSyncRepository.ts';
import type { CorePlatform, DiscoveryLease, FailureCode } from '../types/coreSourceSync.ts';
import type { DiscoveryResult } from './coreSourceConnectors.ts';
import { beijingDayBounds, publicationDate } from './publicationWindow.ts';

const RETRY_MINUTES = [15, 60, 180];
const MINUTE_MS = 60_000;
const SCHEDULE_MS = (8 * 60 + 15) * MINUTE_MS;
const BATCH_SIZE = 6;

export function nextCoreRetryAt(now: Date, attempt: number, failure: FailureCode, providerWaitMs = 0): Date | null {
  if (failure === 'missing_credentials' || failure === 'budget_unconfigured' || failure === 'unauthorized') return null;
  const minutes = RETRY_MINUTES[attempt - 1];
  if (minutes === undefined) return null;
  return new Date(now.getTime() + Math.max(minutes * MINUTE_MS, providerWaitMs));
}

export interface CoreSourceTickDeps {
  repo: Pick<CoreSourceSyncRepository, 'enqueueDay' | 'claimDue' | 'commitDiscovery' | 'markDiscoveryFailure'>;
  enabled: CorePlatform[];
  discover(lease: DiscoveryLease, now: Date): Promise<DiscoveryResult>;
  clock?: () => Date;
  prepare?: () => Promise<void>;
  recordBlocked?: (day: string, now: Date) => Promise<void>;
  afterDiscovery?: (now: Date) => Promise<void>;
  onError?: () => void;
}

export async function runCoreSourceTick(now: Date, deps: CoreSourceTickDeps): Promise<void> {
  if (!deps.enabled.length && !deps.recordBlocked) return;
  await deps.prepare?.();
  const day = publicationDate(now);
  if (now.getTime() - beijingDayBounds(day).start.getTime() >= SCHEDULE_MS) {
    await deps.recordBlocked?.(day, now);
    if (deps.enabled.length) await deps.repo.enqueueDay(day, deps.enabled);
  }
  if (!deps.enabled.length) return;
  for (let count = 0; count < BATCH_SIZE; count++) {
    const started = deps.clock?.() ?? now;
    const lease = await deps.repo.claimDue(started, deps.enabled);
    if (!lease) break;
    let result: DiscoveryResult;
    try {
      result = await deps.discover(lease, started);
    } catch {
      result = { items: [], nextCursor: null, complete: false, failure: { code: 'upstream' } };
    }
    const finished = deps.clock?.() ?? now;
    const code = result.failure?.code ?? 'incomplete';
    const providerWait = result.failure?.retryAfterMs ?? 0;
    const hold = !result.complete && providerWait > 0 ? new Date(finished.getTime() + providerWait) : null;
    try {
      await deps.repo.commitDiscovery(lease, result.items, result.nextCursor, result.complete, code,
        result.complete ? null : nextCoreRetryAt(finished, lease.attempt, code, providerWait), hold, result.checkpointRecovered);
    } catch {
      await deps.repo.markDiscoveryFailure(lease, 'write_failed', nextCoreRetryAt(finished, lease.attempt, 'write_failed', providerWait), hold)
        .catch(() => deps.onError?.());
    }
  }
  await deps.afterDiscovery?.(deps.clock?.() ?? now);
}

export function createCoreSourceScheduler(deps: CoreSourceTickDeps) {
  let interval: ReturnType<typeof setInterval> | undefined;
  let busy = false;
  const wake = () => {
    if (!interval || busy) return;
    busy = true;
    void runCoreSourceTick(deps.clock?.() ?? new Date(), deps).catch(() => deps.onError?.()).finally(() => { busy = false; });
  };
  return {
    start() {
      if (interval || (!deps.enabled.length && !deps.recordBlocked)) return;
      interval = setInterval(wake, 20_000);
      interval.unref();
      wake();
    },
    wake,
    stop() { clearInterval(interval); interval = undefined; },
  };
}

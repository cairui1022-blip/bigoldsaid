/**
 * Lightweight in-memory server-side read cache with Stale-While-Revalidate (SWR)
 * and in-flight request coalescing.
 * Used exclusively for public, non-user-specific research queries (leaders, viewpoints,
 * horizon matrix, credibility leaderboard, paper-product bridges, briefings, digests).
 * Any write mutation immediately increments the epoch and clears cached entries so
 * edits from Admin or Auto-Crawl appear right away.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  staleUntil: number;
}

// Invalidation is process-local. Keep the full fresh + stale window within the previous
// one-minute bound so a publication made by another instance does not stay hidden for longer.
const DEFAULT_TTL_MS = 45_000;
const DEFAULT_STALE_WINDOW_MS = 15_000;
const MAX_CACHE_ENTRIES = 300;

const store = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
let cacheEpoch = 0;

function evictOverflow() {
  if (store.size <= MAX_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.staleUntil <= now) {
      store.delete(key);
    }
  }
  while (store.size > MAX_CACHE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

function runLoader<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs: number,
  staleWindowMs: number
): Promise<T> {
  const existing = inflight.get(key);
  if (existing) {
    return existing as Promise<T>;
  }

  const startEpoch = cacheEpoch;
  const promise = loader()
    .then((result) => {
      // Only cache if no invalidation occurred while the query was in flight
      if (cacheEpoch === startEpoch) {
        const doneAt = Date.now();
        store.set(key, {
          value: result,
          expiresAt: doneAt + ttlMs,
          staleUntil: doneAt + ttlMs + staleWindowMs,
        });
        evictOverflow();
      }
      return result;
    })
    .finally(() => {
      if (inflight.get(key) === promise) {
        inflight.delete(key);
      }
    });

  inflight.set(key, promise);
  return promise;
}

export async function cachedPublicRead<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL_MS,
  staleWindowMs: number = DEFAULT_STALE_WINDOW_MS
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit) {
    if (hit.expiresAt > now) {
      return hit.value as T;
    }
    if (hit.staleUntil > now) {
      // Serve immediately and refresh once in background without blocking the request
      void runLoader(key, loader, ttlMs, staleWindowMs).catch(() => {});
      return hit.value as T;
    }
  }

  return runLoader(key, loader, ttlMs, staleWindowMs);
}

export function invalidatePublicReadCache(): void {
  cacheEpoch += 1;
  store.clear();
  inflight.clear();
}

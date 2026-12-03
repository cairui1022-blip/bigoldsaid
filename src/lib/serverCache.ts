/**
 * Lightweight in-memory server-side read cache with in-flight request coalescing.
 * Used exclusively for public, non-user-specific research queries (leaders, viewpoints,
 * horizon matrix, paper-product bridges, weekly digest).
 * Any write mutation immediately increments the epoch and clears cached entries so
 * edits from Admin or Auto-Crawl appear right away.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 250;

const store = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
let cacheEpoch = 0;

function evictOverflow() {
  if (store.size <= MAX_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(key);
    }
  }
  while (store.size > MAX_CACHE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

export async function cachedPublicRead<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL_MS
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }

  const pending = inflight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const startEpoch = cacheEpoch;
  const promise = loader()
    .then((result) => {
      // Only cache if no invalidation occurred while the query was in flight
      if (cacheEpoch === startEpoch) {
        store.set(key, {
          value: result,
          expiresAt: Date.now() + ttlMs,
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

export function invalidatePublicReadCache(): void {
  cacheEpoch += 1;
  store.clear();
  inflight.clear();
}

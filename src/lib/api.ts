import {
  getAdminBearerToken,
  getFirebaseIdToken,
  getFirebaseUid,
  getUserBearerToken,
} from './authTokenStore.ts';

interface CachedGetEntry {
  data: unknown;
  cachedAt: number;
  expiresAt: number;
}

const DEFAULT_GET_TTL_MS = 60_000;
const MAX_CLIENT_CACHE_ENTRIES = 160;
const getCache = new Map<string, CachedGetEntry>();
const inflightGets = new Map<string, Promise<unknown>>();

function getAuthCacheScope(): string {
  const onAdminRoute =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  const adminToken = getAdminBearerToken();
  if (onAdminRoute && adminToken) {
    return `admin:${adminToken.slice(-12)}`;
  }
  const userToken = getUserBearerToken();
  if (userToken) {
    return `user:${userToken.slice(-12)}`;
  }
  const fbUid = getFirebaseUid();
  if (fbUid) {
    return `fb:${fbUid}`;
  }
  if (adminToken) {
    return `admin:${adminToken.slice(-12)}`;
  }
  return 'guest';
}

function makeCacheKey(url: string): string {
  return `${getAuthCacheScope()}::${url}`;
}

function trimClientCache(): void {
  if (getCache.size <= MAX_CLIENT_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [key, entry] of getCache.entries()) {
    if (entry.expiresAt <= now) {
      getCache.delete(key);
    }
  }
  while (getCache.size > MAX_CLIENT_CACHE_ENTRIES) {
    const oldestKey = getCache.keys().next().value;
    if (oldestKey === undefined) break;
    getCache.delete(oldestKey);
  }
}

export function getCachedApiGet<T>(url: string, maxAgeMs = DEFAULT_GET_TTL_MS): T | null {
  const key = makeCacheKey(url);
  const hit = getCache.get(key);
  if (!hit) return null;
  const now = Date.now();
  if (hit.expiresAt <= now || now - hit.cachedAt > maxAgeMs) {
    return null;
  }
  return hit.data as T;
}

export function invalidateApiCache(urlPrefix?: string): void {
  if (!urlPrefix) {
    getCache.clear();
    inflightGets.clear();
    return;
  }
  for (const key of Array.from(getCache.keys())) {
    const sep = key.indexOf('::');
    const url = sep >= 0 ? key.slice(sep + 2) : key;
    if (url.startsWith(urlPrefix)) {
      getCache.delete(key);
    }
  }
  for (const key of Array.from(inflightGets.keys())) {
    const sep = key.indexOf('::');
    const url = sep >= 0 ? key.slice(sep + 2) : key;
    if (url.startsWith(urlPrefix)) {
      inflightGets.delete(key);
    }
  }
}

async function resolveAuthToken(): Promise<string | null> {
  const onAdminRoute =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  const adminToken = getAdminBearerToken();
  if (onAdminRoute && adminToken) {
    return adminToken;
  }

  const userToken = getUserBearerToken();
  if (userToken) {
    return userToken;
  }

  const fbToken = await getFirebaseIdToken();
  if (fbToken) {
    return fbToken;
  }

  if (adminToken) {
    return adminToken;
  }

  return null;
}

async function buildHeaders(includeJson = true): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = await resolveAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export interface ApiGetOptions {
  fresh?: boolean;
  ttlMs?: number;
  noStore?: boolean;
  signal?: AbortSignal;
}

export async function apiGet<T>(url: string, options?: ApiGetOptions): Promise<T> {
  const fetchData = async () => {
    const headers = await buildHeaders(false);
    const res = await fetch(url, { headers, signal: options?.signal, ...(options?.noStore ? { cache: 'no-store' } : {}) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
    return data as T;
  };
  if (options?.noStore || options?.signal) return fetchData();
  const ttlMs = options?.ttlMs ?? DEFAULT_GET_TTL_MS;
  const cacheKey = makeCacheKey(url);
  const now = Date.now();

  if (!options?.fresh) {
    const cached = getCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.data as T;
    }
    const pending = inflightGets.get(cacheKey);
    if (pending) {
      return pending as Promise<T>;
    }
  }

  const requestPromise = fetchData().then((data) => {
    // An invalidated or superseded request must not repopulate the cache.
    if (inflightGets.get(cacheKey) === requestPromise) {
      const doneAt = Date.now();
      getCache.set(cacheKey, {
        data,
        cachedAt: doneAt,
        expiresAt: doneAt + ttlMs,
      });
      trimClientCache();
    }
    return data;
  }).finally(() => {
    if (inflightGets.get(cacheKey) === requestPromise) {
      inflightGets.delete(cacheKey);
    }
  });

  inflightGets.set(cacheKey, requestPromise);
  return requestPromise;
}

function isReadOnlyPost(url: string): boolean {
  return (
    url.startsWith('/api/rag/') ||
    url.startsWith('/api/horizon-synthesis') ||
    /^\/api\/viewpoints\/[^/]+\/verify-outcome$/.test(url) ||
    url.startsWith('/api/clipper/source/analyze') ||
    url.startsWith('/api/clipper/source/preview') ||
    url.startsWith('/api/clipper/source/transcribe') ||
    url.startsWith('/api/clipper/candidates/preview')
  );
}

function invalidationPrefixesForMutation(url: string): string[] | null {
  if (url.startsWith('/api/watchlist')) return ['/api/watchlist', '/api/daily-briefing'];
  if (url.startsWith('/api/topics')) return ['/api/topics'];
  if (url.startsWith('/api/chat')) return ['/api/chat'];
  if (url.startsWith('/api/notebooks')) return ['/api/notebooks'];
  if (url.startsWith('/api/daily-briefing')) return ['/api/daily-briefing'];
  if (url.startsWith('/api/digest')) return ['/api/digest'];
  if (url.startsWith('/api/admin/core-source-sync')) return ['/api/admin/core-source-sync'];
  if (url.startsWith('/api/admin/topic-watch')) return ['/api/admin/topic-watch'];
  return null;
}

function invalidateForMutation(url: string): void {
  const prefixes = invalidationPrefixesForMutation(url);
  if (!prefixes) {
    invalidateApiCache();
    return;
  }
  for (const prefix of prefixes) {
    invalidateApiCache(prefix);
  }
}

export async function apiPost<T>(url: string, body: unknown, options?: { signal?: AbortSignal }): Promise<T> {
  const headers = await buildHeaders(true);
  const res = await fetch(url, {
    method: 'POST',
    headers,
    signal: options?.signal,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  if (!isReadOnlyPost(url)) {
    invalidateForMutation(url);
  }
  return data as T;
}

export async function apiPut<T>(url: string, body: unknown): Promise<T> {
  const headers = await buildHeaders(true);
  const res = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  invalidateForMutation(url);
  return data as T;
}

export async function apiPatch<T>(url: string, body: unknown, options?: { signal?: AbortSignal }): Promise<T> {
  const headers = await buildHeaders(true);
  const res = await fetch(url, {
    method: 'PATCH',
    headers,
    signal: options?.signal,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  invalidateForMutation(url);
  return data as T;
}

export async function apiDelete<T>(url: string, options?: { signal?: AbortSignal }): Promise<T> {
  const headers = await buildHeaders(false);
  const res = await fetch(url, {
    method: 'DELETE',
    headers,
    signal: options?.signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  invalidateForMutation(url);
  return data as T;
}

export async function apiPostFile<T>(url: string, file: File, mime: string): Promise<T> {
  const headers = await buildHeaders(false);
  const res = await fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': mime }, body: file });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `上传失败（${res.status}）`);
  if (!isReadOnlyPost(url)) {
    invalidateForMutation(url);
  }
  return data as T;
}

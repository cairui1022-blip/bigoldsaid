import type { CorePlatform, CoreSource, DiscoveredItem, FailureCode } from '../types/coreSourceSync.ts';

export interface DiscoveryWindow { cursor: string | null; now: Date; initialSince: Date; maxPages: number }
export interface DiscoveryResult {
  items: DiscoveredItem[];
  nextCursor: string | null;
  complete: boolean;
  failure?: { code: FailureCode; retryAfterMs?: number };
  checkpointRecovered?: boolean;
}
interface Options {
  credential?: string;
  fetchImpl?: typeof fetch;
  reserveRequest?: (cost: number) => Promise<boolean>;
}
type Failure = NonNullable<DiscoveryResult['failure']>;
const postId = /^[0-9]{1,20}$/;
const videoId = /^[A-Za-z0-9_-]{11}$/;
const channelId = /^UC[A-Za-z0-9_-]{22}$/;
const isoSeconds = (date: Date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z');
const absoluteTimestamp = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));

export class CoreProviderError extends Error {
  readonly detail: Failure;
  constructor(code: FailureCode, retryAfterMs?: number) {
    super(code); this.detail = { code, ...(retryAfterMs === undefined ? {} : { retryAfterMs }) };
  }
}
const DiscoveryError = CoreProviderError;

export function coreProviderRetryDelay(headers: Headers, now: Date): number | undefined {
  const value = headers.get('retry-after')?.trim();
  const reset = headers.get('x-rate-limit-reset')?.trim();
  const dates = [value ? /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now.getTime() : NaN,
    reset && /^\d+$/.test(reset) ? Number(reset) * 1000 - now.getTime() : NaN].filter(n => Number.isFinite(n) && n > 0);
  return dates.length ? Math.max(...dates) : undefined;
}

function transport(platform: CorePlatform, options: Options, now: Date) {
  return async function request<T>(path: string, params: Record<string, string>): Promise<T> {
    const credential = options.credential?.trim();
    if (!credential) throw new DiscoveryError('missing_credentials');
    if (options.reserveRequest && !await options.reserveRequest(1)) throw new DiscoveryError('rate_limited');
    const url = new URL(path, platform === 'x' ? 'https://api.x.com' : 'https://www.googleapis.com');
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const headers = new Headers();
    if (platform === 'x') headers.set('Authorization', `Bearer ${credential}`);
    else headers.set('X-Goog-Api-Key', credential);
    const signal = AbortSignal.timeout(12_000);
    try {
      const res = await (options.fetchImpl ?? fetch)(url, { headers, signal, redirect: 'error' });
      if (res.status === 429) throw new DiscoveryError('rate_limited', coreProviderRetryDelay(res.headers, now));
      if (res.status === 401) throw new DiscoveryError('unauthorized');
      if (res.status === 403) {
        let limited = false;
        if (platform === 'youtube') {
          const body = await res.json().catch(() => null) as { error?: { errors?: { reason?: string }[] } } | null;
          limited = !!body?.error?.errors?.some(e => /^(quotaExceeded|dailyLimitExceeded|rateLimitExceeded|userRateLimitExceeded)$/.test(e.reason ?? ''));
        }
        throw new DiscoveryError(limited ? 'rate_limited' : 'unauthorized', limited ? coreProviderRetryDelay(res.headers, now) : undefined);
      }
      if (!res.ok) throw new DiscoveryError('upstream', coreProviderRetryDelay(res.headers, now));
      return await res.json() as T;
    } catch (error) {
      if (error instanceof DiscoveryError) throw error;
      throw new DiscoveryError(signal.aborted ? 'timeout' : 'upstream');
    }
  };
}

type Request = ReturnType<typeof transport>;
type Post = { id: string; author_id: string; created_at: string; text: string; note_tweet?: { text?: string }; referenced_tweets?: { id: string; type: string }[] };
type TimelinePage = { data?: Post[]; meta?: { result_count?: number; next_token?: string }; errors?: unknown[] };

async function readX(request: Request, source: CoreSource, w: DiscoveryWindow, items: Map<string, DiscoveredItem>): Promise<string | null> {
  if (!source.platformId || !postId.test(source.platformId) || (w.cursor && !postId.test(w.cursor))) throw new DiscoveryError('incomplete');
  let token: string | undefined;
  let maxId = w.cursor;
  let count = 0;
  const tokens = new Set<string>();
  for (let page = 0; page < w.maxPages; page++) {
    const data: TimelinePage = await request<TimelinePage>(
      `/2/users/${source.platformId}/tweets`, {
        'tweet.fields': 'id,author_id,created_at,text,note_tweet,referenced_tweets', max_results: '100',
        ...(w.cursor ? { since_id: w.cursor } : { start_time: isoSeconds(w.initialSince) }),
        ...(token ? { pagination_token: token } : {}),
      });
    if (!data?.meta || data.errors?.length || typeof data.meta.result_count !== 'number' || data.meta.result_count !== (data.data?.length ?? 0)) throw new DiscoveryError('incomplete');
    for (const tweet of data.data ?? []) {
      count++;
      if (!tweet || !postId.test(tweet.id ?? '') || !absoluteTimestamp(tweet.created_at)) throw new DiscoveryError('incomplete');
      if (tweet.author_id !== source.platformId || (w.cursor && BigInt(tweet.id) <= BigInt(w.cursor))) continue;
      if (Date.parse(tweet.created_at) > w.now.getTime()) continue;
      if (!maxId || BigInt(tweet.id) > BigInt(maxId)) maxId = tweet.id;
      const text = tweet.note_tweet?.text ?? tweet.text;
      if (!text?.trim() || tweet.referenced_tweets?.some(ref => ref.type === 'retweeted') || (!w.cursor && Date.parse(tweet.created_at) < w.initialSince.getTime())) continue;
      items.set(tweet.id, { platform: 'x', contentId: tweet.id, authorPlatformId: source.platformId,
        sourceUrl: `https://x.com/i/status/${tweet.id}`, uploadedAt: tweet.created_at, title: `${source.name} · X`, text });
    }
    if (count >= 3200) throw new DiscoveryError('incomplete');
    token = data.meta.next_token;
    if (!token) return maxId;
    if (tokens.has(token)) break;
    tokens.add(token);
  }
  throw new DiscoveryError('incomplete');
}

type UploadPage = { items?: { contentDetails?: { videoId?: string } }[]; nextPageToken?: string };
type VideoPage = { items?: { id: string; snippet?: { channelId?: string; publishedAt?: string; title?: string; description?: string; liveBroadcastContent?: string }; status?: { privacyStatus?: string; uploadStatus?: string } }[] };

async function readYouTube(request: Request, source: CoreSource, w: DiscoveryWindow, items: Map<string, DiscoveredItem>): Promise<{ nextCursor: string | null; checkpointRecovered?: boolean }> {
  if (!source.platformId || !channelId.test(source.platformId) || (w.cursor && !videoId.test(w.cursor))) throw new DiscoveryError('incomplete');
  const channel = await request<{ items?: { id: string; contentDetails?: { relatedPlaylists?: { uploads?: string } } }[] }>('/youtube/v3/channels', {
    part: 'contentDetails', id: source.platformId,
  });
  const playlist = channel?.items?.find(row => row.id === source.platformId)?.contentDetails?.relatedPlaylists?.uploads;
  if (!playlist) throw new DiscoveryError('incomplete');
  const seen = new Set<string>();
  const tokens = new Set<string>();
  let token: string | undefined;
  let head = w.cursor;
  let encounteredAnchor = false;
  let olderPages = 0;
  for (let page = 0; page < w.maxPages; page++) {
    const uploads = await request<UploadPage>('/youtube/v3/playlistItems', {
      part: 'contentDetails', playlistId: playlist, maxResults: '50', ...(token ? { pageToken: token } : {}),
    });
    if (!Array.isArray(uploads?.items)) throw new DiscoveryError('incomplete');
    const ids = uploads.items.flatMap(row => {
      const id = row.contentDetails?.videoId;
      if (!id || !videoId.test(id) || seen.has(id)) return [];
      seen.add(id); return [id];
    });
    const idsBeforeAnchor = new Set(ids.slice(0, w.cursor && ids.includes(w.cursor) ? ids.indexOf(w.cursor) : ids.length));
    const beyondAnchor = encounteredAnchor;
    encounteredAnchor ||= !!w.cursor && ids.includes(w.cursor);
    let confirmedOld = 0;
    if (ids.length) {
      const response = await request<VideoPage>('/youtube/v3/videos', { part: 'snippet,status', id: ids.join(',') });
      if (!Array.isArray(response?.items)) throw new DiscoveryError('incomplete');
      const byId = new Map(response.items.map(row => [row.id, row]));
      for (const id of ids) {
        const row = byId.get(id);
        const sn = row?.snippet;
        if (row?.status?.privacyStatus !== 'public' || row.status.uploadStatus !== 'processed' || !sn || sn.channelId !== source.platformId || sn.liveBroadcastContent !== 'none') continue;
        if (!absoluteTimestamp(sn.publishedAt)) throw new DiscoveryError('incomplete');
        const published = Date.parse(sn.publishedAt);
        if (published < w.initialSince.getTime()) { confirmedOld++; continue; }
        if (published > w.now.getTime() || id === w.cursor) continue;
        if (!beyondAnchor && idsBeforeAnchor.has(id) && head === w.cursor) head = id;
        // Read one page past a stable anchor for reordered uploads; the DB discards duplicates.
        items.set(id, { platform: 'youtube', contentId: id, authorPlatformId: source.platformId,
          sourceUrl: `https://www.youtube.com/watch?v=${id}`, uploadedAt: sn.publishedAt, title: (sn.title ?? '').slice(0, 500), text: (sn.description ?? '').slice(0, 5000) });
      }
    }
    // Repeated IDs, previews, and private/missing results cannot establish the first-scan time boundary.
    if (!w.cursor) olderPages = confirmedOld > 0 && confirmedOld === uploads.items.length ? olderPages + 1 : 0;
    token = uploads.nextPageToken;
    if (!token) {
      if (w.cursor && !encounteredAnchor) {
        // Rebuild only when we walked the entire public upload list to a new head.
        if (head === w.cursor) throw new DiscoveryError('incomplete');
        return { nextCursor: head, checkpointRecovered: true };
      }
      return { nextCursor: head };
    }
    if ((w.cursor && beyondAnchor) || (!w.cursor && olderPages >= 2)) return { nextCursor: head };
    if (tokens.has(token)) break;
    tokens.add(token);
  }
  throw new DiscoveryError('incomplete');
}

export function createCoreSourceConnector(platform: CorePlatform, options: Options) {
  return {
    async readVideoDescription(source: CoreSource, id: string, now: Date): Promise<string | null> {
      if (platform !== 'youtube' || source.platform !== 'youtube' || !source.platformId || !channelId.test(source.platformId) || !videoId.test(id)) return null;
      const result = await transport(platform, options, now)<VideoPage>('/youtube/v3/videos', { part: 'snippet,status', id });
      if (!Array.isArray(result?.items)) throw new DiscoveryError('incomplete');
      const video = result.items.find(row => row.id === id);
      return video?.status?.privacyStatus === 'public' && video.status.uploadStatus === 'processed'
        && video.snippet?.channelId === source.platformId && video.snippet.liveBroadcastContent === 'none'
        ? (video.snippet.description ?? '').slice(0, 5000) : null;
    },
    async discover(source: CoreSource, w: DiscoveryWindow): Promise<DiscoveryResult> {
      const items = new Map<string, DiscoveredItem>();
      const request = transport(platform, options, w.now);
      try {
        const progress = platform === 'x' ? { nextCursor: await readX(request, source, w, items) } : await readYouTube(request, source, w, items);
        return { items: [...items.values()], ...progress, complete: true };
      } catch (error) {
        return { items: [...items.values()], nextCursor: null, complete: false,
          failure: error instanceof DiscoveryError ? error.detail : { code: 'incomplete' } };
      }
    },
  };
}

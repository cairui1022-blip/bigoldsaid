// Test-only harness: runs the real auto-crawl modules with a fake database, search provider and
// source reader. Nothing here talks to PostgreSQL, Gemini or the public internet.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';
import { AiServiceError } from '../src/lib/aiServiceError.ts';
import { PublicTextResponseError } from '../src/lib/readPublicSource.ts';
import { TIME_HORIZONS } from '../src/lib/constants.ts';
import { normalizeHorizonAndYear } from '../src/lib/prompts.ts';

export interface HarnessLeader {
  id: string;
  name: string;
  nameCn?: string | null;
  company?: string;
  title?: string;
  xHandle?: string | null;
}

export interface HarnessItem {
  platform: string;
  sourceTitle: string;
  sourceUrl: string | null;
  publishedAt: string;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation?: string | null;
  domainTag: string;
  viewpointType?: string;
  timeHorizon?: string;
  targetYear?: number | null;
  reasoningPremise?: string | null;
}

type HarnessSearchResult = {
  items: HarnessItem[];
  groundingSources: Array<{ title: string; uri: string }>;
};

export interface HarnessOptions {
  leaderCount?: number;
  leaders?: HarnessLeader[];
  config?: Record<string, unknown>;
  now?: string;
  hasApiKey?: boolean | (() => boolean | Promise<boolean>);
  failRunInsert?: boolean;
  failCandidateInsert?: boolean | string;
  failCandidateReview?: boolean | string;
  embed?: () => Promise<null>;
  existingRuns?: Array<Record<string, any>>;
  existingCandidates?: Array<Record<string, any>>;
  search?: (params: { leaderName: string; today: string; lookbackDays: number }) => HarnessSearchResult | Promise<HarnessSearchResult>;
  sources?: Record<string, { rawText: string; publishedAt?: string; sourceTitle?: string; author?: string }>;
  readSource?: (url: URL, options?: { topicWatch?: boolean }) => Promise<unknown>;
  readConnectedSource?: typeof import('../src/lib/topicWatchConnectors.ts').readConnectedTopicSource;
  leaderFeed?: (input: { leaderName: string; leaderNameCn?: string | null; from: string; to: string }) => Promise<{ searched: boolean; candidates: Array<{ url: string; speaker: string; quote: string; dateHint?: string }> }>;
  redirects?: Record<string, string>;
}

function table(name: string) {
  return new Proxy({ __table: name } as Record<string, unknown>, {
    get: (target, prop) => (prop === '__table' ? name : `${name}.${String(prop)}`),
  });
}

function loadSources(context: Record<string, unknown>, files: string[]) {
  for (const file of files) {
    const raw = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')
      .replace(/^import[\s\S]*?from\s+'[^']+';\s*$/gm, '')
      .replace(/^export\s+/gm, '');
    runInNewContext(stripTypeScriptTypes(raw), context, { filename: file });
  }
}

export function item(overrides: Partial<HarnessItem> = {}): HarnessItem {
  return {
    platform: 'news',
    sourceTitle: 'Interview with the researcher',
    sourceUrl: 'https://example.com/interview',
    publishedAt: '2026-12-07',
    summary: 'A summary of the published statement.',
    evidenceQuote: 'We expect capacity to double before the end of next year.',
    evidenceTranslation: null,
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: 'Public interview',
    ...overrides,
  };
}

export function createHarness(options: HarnessOptions = {}) {
  const leaderCount = options.leaderCount ?? 1;
  const leaders: HarnessLeader[] =
    options.leaders ??
    Array.from({ length: leaderCount }, (_, index) => ({
      id: `leader-${index + 1}`,
      name: `Leader ${index + 1}`,
      nameCn: null,
      company: 'Fixture Lab',
      title: 'Researcher',
      xHandle: null,
      createdAt: new Date(index),
    }));

  const state = {
    runs: (options.existingRuns ?? []).map(row => ({ details: [], finishedAt: null, ...row })) as Array<Record<string, any>>,
    candidates: (options.existingCandidates ?? []).map(row => ({ ...row })),
    viewpoints: [] as Array<Record<string, any>>,
    raws: [] as Array<Record<string, any>>,
    settings: new Map<string, string>(),
    updates: [] as Array<{ table: string; patch: Record<string, any>; cond: any }>,
    searchCalls: [] as Array<{ leaderName: string; today: string; lookbackDays: number }>,
    readCalls: [] as string[],
    errors: [] as unknown[][],
    logs: [] as unknown[][],
  };
  if (options.config) {
    state.settings.set('auto_crawl_config', JSON.stringify(options.config));
  }

  let now = options.now ?? '2026-12-07T00:05:00Z';
  let failRunInsert = options.failRunInsert ?? false;
  let runSeq = 0;
  let idSeq = 0;
  let check: (() => void) | null = null;

  const tables = {
    atomicViewpoints: table('atomic_viewpoints'),
    autoCrawlCandidates: table('auto_crawl_candidates'),
    autoCrawlRuns: table('auto_crawl_runs'),
    leaders: table('leaders'),
    rawContents: table('raw_contents'),
    systemSettings: table('system_settings'),
  };

  const matches = (row: Record<string, any>, cond: any): boolean => {
    if (!cond) return true;
    if (cond.op === 'and') return cond.parts.every((part: any) => matches(row, part));
    if (cond.op === 'or') return cond.parts.some((part: any) => matches(row, part));
    const field = String(cond.col).split('.')[1];
    if (cond.op === 'eq') return row[field] === cond.val;
    if (cond.op === 'in') return cond.vals.includes(row[field]);
    if (cond.op === 'isNotNull') return row[field] != null;
    if (cond.op === 'lt') return new Date(row[field]).getTime() < new Date(cond.val).getTime();
    if (cond.op === 'gte') return new Date(row[field]).getTime() >= new Date(cond.val).getTime();
    throw new Error(`Unsupported condition ${cond.op}`);
  };

  type Store = Pick<typeof state, 'runs' | 'candidates' | 'viewpoints' | 'raws' | 'settings' | 'updates'>;
  const rowsFor = (name: string, store: Store): Array<Record<string, any>> => {
    if (name === 'auto_crawl_runs') return store.runs;
    if (name === 'auto_crawl_candidates') return store.candidates;
    if (name === 'atomic_viewpoints') return store.viewpoints;
    if (name === 'raw_contents') return store.raws;
    if (name === 'leaders') return leaders as Array<Record<string, any>>;
    throw new Error(`Unsupported select from ${name}`);
  };

  const makeDb = (store: Store) => {
    const select = () => {
      const builder: Record<string, any> = {
        table: '',
        cond: null,
        from(t: any) { builder.table = t.__table; return builder; },
        leftJoin() { return builder; },
        innerJoin() { return builder; },
        where(cond: any) { builder.cond = cond; return builder; },
        orderBy(...orders: any[]) { builder.orders = orders; return builder; },
        limit(count: number) { builder.limitCount = count; return builder; },
        offset(count: number) { builder.offsetCount = count; return builder; },
        for(strength: string) { assert.equal(strength, 'update'); return builder; },
        then(resolve: any, reject: any) {
          let rows: Array<Record<string, any>>;
          if (builder.table === 'system_settings') {
            const key = builder.cond?.val;
            rows = store.settings.has(key) ? [{ key, value: store.settings.get(key) }] : [];
          } else {
            rows = rowsFor(builder.table, store).filter((row) => matches(row, builder.cond));
          }
          rows = [...rows].sort((a, b) => {
            for (const { col, direction } of builder.orders ?? []) {
              const field = String(col).split('.')[1];
              if (a[field] < b[field]) return -direction;
              if (a[field] > b[field]) return direction;
            }
            return 0;
          });
          const offset = builder.offsetCount ?? 0;
          const end = builder.limitCount === undefined ? undefined : offset + builder.limitCount;
          return Promise.resolve(rows.slice(offset, end).map(row => ({ ...row }))).then(resolve, reject);
        },
      };
      return builder;
    };

    const insert = (t: any) => ({
      values(row: Record<string, any>) {
        const name = t.__table;
        const write = () => {
          const id = `${name}-${++idSeq}`;
          if (name === 'system_settings') {
            store.settings.set(row.key, row.value);
            return [{ id }];
          }
          if (name === 'auto_crawl_runs') {
            if (failRunInsert) throw new Error('temporary run insert failure');
            store.runs.push({ leadersScanned: 0, leadersFailed: 0, itemsDiscovered: 0, itemsPublished: 0, itemsQueued: 0,
              itemsDeduplicated: 0, itemsRejected: 0, details: [], startedAt: new Date(now), finishedAt: null, errorMessage: null,
              ...structuredClone(row), id: `run-${++runSeq}` });
            return [{ id: store.runs[store.runs.length - 1].id }];
          }
          if (name === 'auto_crawl_candidates') {
            if (options.failCandidateInsert === true || options.failCandidateInsert === row.sourceUrl) {
              throw new Error('simulated audit insert failure');
            }
            store.candidates.push({ ...row, id, createdAt: new Date(now) });
            return [{ id }];
          }
          if (name === 'raw_contents') {
            store.raws.push({ ...row, id });
            return [{ id }];
          }
          if (name === 'atomic_viewpoints') {
            store.viewpoints.push({
              ...row,
              id,
              quote: row.evidenceQuote,
              rawUrl: store.raws.find((raw) => raw.id === row.rawContentId)?.sourceUrl ?? null,
            });
            return [{ id }];
          }
          throw new Error(`Unsupported insert into ${name}`);
        };
        const result: Record<string, any> = {
          returning() { return Promise.resolve(write()); },
          onConflictDoUpdate() { return Promise.resolve(write()); },
          then(resolve: any, reject: any) {
            try { return Promise.resolve(write()).then(resolve, reject); }
            catch (error) { return Promise.reject(error).then(resolve, reject); }
          },
        };
        return result;
      },
    });

    const update = (t: any) => ({
      set(patch: Record<string, any>) {
        return {
          where(cond: any) {
            const name = t.__table;
            const write = () => {
              if (name === 'auto_crawl_candidates' && patch.status === 'approved' &&
                (options.failCandidateReview === true || (typeof options.failCandidateReview === 'string' && cond?.val === options.failCandidateReview))) {
                throw new Error('simulated approval audit failure');
              }
              store.updates.push({ table: name, patch, cond });
              return rowsFor(name, store).filter(row => matches(row, cond)).map(row => Object.assign(row, structuredClone(patch)));
            };
            const commit = () => Promise.resolve().then(write);
            return { returning: commit, then: (resolve: any, reject: any) => commit().then(resolve, reject) };
          },
        };
      },
    });

    const api = {
      select,
      insert,
      update,
      execute: () => Promise.resolve(),
      async transaction(fn: (tx: unknown) => Promise<unknown>) {
        // Commit only on success. Writes made on the outer handle aren't part of this draft.
        const draft: Store = structuredClone({
          runs: store.runs, candidates: store.candidates, viewpoints: store.viewpoints,
          raws: store.raws, settings: store.settings, updates: store.updates,
        });
        const result = await fn(makeDb(draft));
        Object.assign(store, draft);
        return result;
      },
    };
    return api;
  };

  const db = makeDb(state);
  let workerHeld = false;
  const sources = options.sources ?? {};
  const redirects = options.redirects ?? {};

  const context: Record<string, unknown> = {
    ...tables,
    db,
    AiServiceError,
    normalizeHorizonAndYear,
    tryAcquireAutoCrawlWorker: async () => {
      if (workerHeld) return null;
      workerHeld = true;
      return { database: db, release: async () => { workerHeld = false; } };
    },
    autoCrawlConfigLock: 'config-lock',
    sourceIngestionLock: 'lock',
    URL,
    AbortSignal,
    Intl,
    Response,
    Date: class extends Date {
      constructor(...args: any[]) { super(...((args.length ? args : [now]) as [any])); }
      static now() { return new Date(now).getTime(); }
    },
    setInterval(fn: () => void) { check = fn; return { unref() {} }; },
    setTimeout(fn: () => void) { fn(); return { unref() {} }; },
    console: { log: (...args: unknown[]) => state.logs.push(args), warn: () => {}, error: (...args: unknown[]) => state.errors.push(args) },
    eq: (col: unknown, val: unknown) => ({ op: 'eq', col, val }),
    and: (...parts: unknown[]) => ({ op: 'and', parts }),
    inArray: (col: unknown, vals: unknown[]) => ({ op: 'in', col, vals }),
    lt: (col: unknown, val: unknown) => ({ op: 'lt', col, val }),
    gte: (col: unknown, val: unknown) => ({ op: 'gte', col, val }),
    or: (...parts: unknown[]) => ({ op: 'or', parts }),
    isNotNull: (col: unknown) => ({ op: 'isNotNull', col }),
    asc: (col: unknown) => ({ col, direction: 1 }),
    desc: (col: unknown) => ({ col, direction: -1 }),
    sql: () => 'sql',
    DOMAIN_TAGS: ['AI与世界模型'],
    TIME_HORIZONS,
    ensureDatabaseSeeded: async () => {},
    invalidatePublicReadCache: () => {},
    hasTextAi: async () => typeof options.hasApiKey === 'function' ? options.hasApiKey() : options.hasApiKey ?? true,
    generateEmbedding: async () => options.embed ? options.embed() : null,
    discoverLeaderPublicVoicesWithSearch: async (params: any) => {
      state.searchCalls.push({ leaderName: params.leaderName, today: params.today, lookbackDays: params.lookbackDays });
      if (!options.search) return { items: [], groundingSources: [] };
      return options.search(params);
    },
    readConnectedTopicSource: options.readConnectedSource ?? (async () => null),
    PublicTextResponseError,
    discoverLeaderFeedCandidates: options.leaderFeed ?? (async () => ({ searched: false, candidates: [] })),
    structureVerifiedPublicVoice: async (params: { leaderName: string; quote: string; sourceTitle: string; sourceUrl: string; publishedAt: string }) => ({
      platform: 'news', sourceTitle: params.sourceTitle, sourceUrl: params.sourceUrl, publishedAt: params.publishedAt,
      summary: `Feed-derived summary: ${params.quote.slice(0, 60)}`, evidenceQuote: params.quote, evidenceTranslation: null,
      domainTag: 'AI与世界模型', viewpointType: 'judgment', timeHorizon: 'none', targetYear: null, reasoningPremise: 'feed',
    }),
    readPublicSource: async (url: URL, readerOptions?: { topicWatch?: boolean }) => {
      state.readCalls.push(url.toString());
      if (options.readSource) return options.readSource(url, readerOptions);
      const found = sources[url.toString()];
      if (!found) throw new Error('Source text unavailable');
      return { sourceTitle: found.sourceTitle ?? '', publishedAt: found.publishedAt ?? '', verifiedPublishedAt: found.publishedAt ?? '',
        author: found.author ?? '', rawText: found.rawText };
    },
    fetch: async (input: string) => {
      const next = redirects[String(input)];
      if (next) return { status: 302, headers: { get: () => next }, body: { cancel: async () => {} } };
      const status = sources[String(input)] ? 200 : 404;
      return { status, headers: { get: () => null }, body: { cancel: async () => {} } };
    },
  };

  loadSources(context, [
    'lib/publicationWindow.ts',
    'lib/sourceEvidence.ts',
    'lib/topicWatchText.ts',
    'lib/autoCrawlVerify.ts',
    'lib/autoCrawlPolicy.ts',
    'lib/crawlLogDay.ts',
    'lib/crawlPublication.ts',
    'lib/autoCrawler.ts',
  ]);
  const flush = () => new Promise((resolve) => setImmediate(resolve));

  return {
    state,
    leaders,
    config: () => JSON.parse(state.settings.get('auto_crawl_config') ?? '{}'),
    run: (index = 0) => state.runs[index],
    recoverRunInsert() { failRunInsert = false; },
    setTime(nextNow: string) { now = nextNow; },
    async approve(id: string, confirmedSourceDate?: string) {
      return (context.approveAutoCrawlCandidate as (id: string, admin: string, confirmedSourceDate?: string) => Promise<unknown>)(id, 'fixture-admin', confirmedSourceDate);
    },
    async reject(id: string) {
      return (context.rejectAutoCrawlCandidate as (id: string, admin: string) => Promise<void>)(id, 'fixture-reviewer');
    },
    async approveSelected(ids: string[]) {
      return (context.approveAllPendingAutoCrawlCandidates as (admin: string, ids: string[]) => Promise<any>)('fixture-admin', ids);
    },
    async readLogs(date: string, page = 1) {
      const list = context.getAutoCrawlRunLogs as ((d: string, p: number) => Promise<any>) | undefined;
      assert.ok(list, 'daily crawl log listing is not implemented yet');
      return list(date, page);
    },
    async readStatus() {
      return (context.getAutoCrawlDashboardState as () => Promise<any>)();
    },
    async tick(nextNow?: string) {
      if (nextNow) now = nextNow;
      if (check) check();
      else runInNewContext('startAutoCrawlScheduler();', context, { filename: 'startAutoCrawlScheduler' });
      await flush();
      await flush();
      await flush();
    },
    async startRun(runOptions: Record<string, unknown>) {
      const started = await (context.startAutoCrawlRun as (o: Record<string, unknown>) => Promise<any>)(runOptions);
      await flush();
      await flush();
      await flush();
      return started;
    },
    async settle() {
      for (let i = 0; i < 12; i++) await flush();
    },
  };
}

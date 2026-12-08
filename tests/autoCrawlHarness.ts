// Test-only harness: runs the real auto-crawl modules with a fake database, search provider and
// source reader. Nothing here talks to PostgreSQL, Gemini or the public internet.
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';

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
  hasApiKey?: boolean;
  failRunInsert?: boolean;
  search?: (params: { leaderName: string; today: string; lookbackDays: number }) => HarnessSearchResult | Promise<HarnessSearchResult>;
  sources?: Record<string, { rawText: string; publishedAt?: string; sourceTitle?: string; author?: string }>;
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
    }));

  const state = {
    runs: [] as Array<Record<string, any>>,
    candidates: [] as Array<Record<string, any>>,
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
    const field = String(cond.col).split('.')[1];
    if (cond.op === 'eq') return row[field] === cond.val;
    if (cond.op === 'in') return cond.vals.includes(row[field]);
    if (cond.op === 'lt') return new Date(row[field]).getTime() < new Date(cond.val).getTime();
    throw new Error(`Unsupported condition ${cond.op}`);
  };

  const rowsFor = (name: string): Array<Record<string, any>> => {
    if (name === 'auto_crawl_runs') return state.runs;
    if (name === 'auto_crawl_candidates') return state.candidates;
    if (name === 'atomic_viewpoints') return state.viewpoints;
    if (name === 'raw_contents') return state.raws;
    if (name === 'leaders') return leaders as Array<Record<string, any>>;
    throw new Error(`Unsupported select from ${name}`);
  };

  const makeDb = () => {
    const select = () => {
      const builder: Record<string, any> = {
        table: '',
        cond: null,
        from(t: any) { builder.table = t.__table; return builder; },
        leftJoin() { return builder; },
        innerJoin() { return builder; },
        where(cond: any) { builder.cond = cond; return builder; },
        orderBy() { return builder; },
        limit() { return builder; },
        then(resolve: any, reject: any) {
          let rows: Array<Record<string, any>>;
          if (builder.table === 'system_settings') {
            const key = builder.cond?.val;
            rows = state.settings.has(key) ? [{ key, value: state.settings.get(key) }] : [];
          } else {
            rows = rowsFor(builder.table).filter((row) => matches(row, builder.cond));
          }
          return Promise.resolve(rows.map((row) => ({ ...row }))).then(resolve, reject);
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
            state.settings.set(row.key, row.value);
            return [{ id }];
          }
          if (name === 'auto_crawl_runs') {
            if (failRunInsert) throw new Error('temporary run insert failure');
            state.runs.push({ ...row, id: `run-${++runSeq}`, startedAt: new Date(), finishedAt: null, errorMessage: null });
            return [{ id: state.runs[state.runs.length - 1].id }];
          }
          if (name === 'auto_crawl_candidates') {
            state.candidates.push({ ...row, id, createdAt: new Date() });
            return [{ id }];
          }
          if (name === 'raw_contents') {
            state.raws.push({ ...row, id });
            return [{ id }];
          }
          if (name === 'atomic_viewpoints') {
            state.viewpoints.push({
              ...row,
              id,
              quote: row.evidenceQuote,
              rawUrl: state.raws.find((raw) => raw.id === row.rawContentId)?.sourceUrl ?? null,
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
            state.updates.push({ table: name, patch, cond });
            for (const row of rowsFor(name)) {
              if (matches(row, cond)) Object.assign(row, patch);
            }
            return Promise.resolve();
          },
        };
      },
    });

    const api = {
      select,
      insert,
      update,
      execute: () => Promise.resolve(),
      transaction: (fn: (tx: unknown) => Promise<unknown>) => fn(api),
    };
    return api;
  };

  const db = makeDb();
  const sources = options.sources ?? {};
  const redirects = options.redirects ?? {};

  const context: Record<string, unknown> = {
    ...tables,
    db,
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
    asc: (col: unknown) => col,
    desc: (col: unknown) => col,
    sql: () => 'sql',
    DOMAIN_TAGS: ['AI与世界模型'],
    ensureDatabaseSeeded: async () => {},
    invalidatePublicReadCache: () => {},
    hasTextAi: async () => options.hasApiKey ?? true,
    generateEmbedding: async () => null,
    discoverLeaderPublicVoicesWithSearch: async (params: any) => {
      state.searchCalls.push({ leaderName: params.leaderName, today: params.today, lookbackDays: params.lookbackDays });
      if (!options.search) return { items: [], groundingSources: [] };
      return options.search(params);
    },
    readPublicSource: async (url: URL) => {
      state.readCalls.push(url.toString());
      const found = sources[url.toString()];
      if (!found) throw new Error('Source text unavailable');
      return { sourceTitle: found.sourceTitle ?? '', publishedAt: found.publishedAt ?? '', author: found.author ?? '', rawText: found.rawText };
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
    'lib/autoCrawlVerify.ts',
    'lib/autoCrawlPolicy.ts',
    'lib/autoCrawler.ts',
  ]);
  runInNewContext('startAutoCrawlScheduler();', context, { filename: 'startAutoCrawlScheduler' });

  const flush = () => new Promise((resolve) => setImmediate(resolve));

  return {
    state,
    leaders,
    config: () => JSON.parse(state.settings.get('auto_crawl_config') ?? '{}'),
    run: (index = 0) => state.runs[index],
    recoverRunInsert() { failRunInsert = false; },
    async tick(nextNow?: string) {
      if (nextNow) now = nextNow;
      check?.();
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

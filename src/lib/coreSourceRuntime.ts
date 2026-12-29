import type { CoreSourceSyncRepository } from '../db/coreSourceSyncRepository.ts';
import type { CoreConfigurationFailure, CorePlatform, CoreSourceAvailability } from '../types/coreSourceSync.ts';
import { DOMAIN_TAGS } from './constants.ts';
import { CoreProviderError, createCoreSourceConnector } from './coreSourceConnectors.ts';
import { createCoreSourceScheduler, runCoreSourceTick } from './coreSourceSyncScheduler.ts';
import { readCorePublisherTranscript, readCoreXEmbed, runCoreVerificationTick } from './coreSourceVerification.ts';
import { generateEmbedding, hasGeminiApiKey, hasTextAi, structureVerifiedPublicVoice } from './gemini.ts';
import { publicationDate } from './publicationWindow.ts';

type RuntimeRepository = Pick<CoreSourceSyncRepository, 'ensureReady' | 'enqueueDay' | 'claimDue' | 'commitDiscovery'
  | 'markDiscoveryFailure' | 'recordBlockedDay' | 'reserveRequest' | 'claimVerification' | 'finishVerification'>;
const requestLimit = (input?: string) => input && /^[1-9]\d{0,8}$/.test(input) ? Number(input) : 0;

export function createCoreSourceRuntime({ repo, env = process.env, clock = () => new Date(), fetchImpl, findLeader, onError }:
  { repo: RuntimeRepository; env?: NodeJS.ProcessEnv; clock?: () => Date; fetchImpl?: typeof fetch;
    findLeader: (name: string) => Promise<string | null>; onError?: () => void }) {
  const credentials = { x: env.X_BEARER_TOKEN?.trim(), youtube: env.YOUTUBE_DATA_API_KEY?.trim() };
  const limits = { x: requestLimit(env.CORE_SOURCE_X_DAILY_REQUEST_LIMIT), youtube: requestLimit(env.CORE_SOURCE_YOUTUBE_DAILY_REQUEST_LIMIT) };
  const collect: CorePlatform[] = [];
  const blocked: [CorePlatform, CoreConfigurationFailure][] = [];
  for (const [platform, flag] of [['x', env.CORE_SOURCE_X_ENABLED], ['youtube', env.CORE_SOURCE_YOUTUBE_ENABLED]] as const) {
    if (flag !== '1') continue;
    if (!credentials[platform]) blocked.push([platform, 'missing_credentials']);
    else if (!limits[platform]) blocked.push([platform, 'budget_unconfigured']);
    else collect.push(platform);
  }
  const publish = collect.filter(p => p === 'x' || env.CORE_SOURCE_YOUTUBE_PUBLISH_ENABLED === '1');
  const availability: CoreSourceAvailability = { collect, publish };
  const reserve = (platform: CorePlatform, cost: number) => repo.reserveRequest(platform, publicationDate(clock()), cost, limits[platform]);
  const connector = (platform: CorePlatform) => createCoreSourceConnector(platform, {
    credential: credentials[platform], fetchImpl, reserveRequest: cost => reserve(platform, cost),
  });
  const deps = {
    repo, enabled: collect, clock, onError,
    recordBlocked: blocked.length ? async (day: string, now: Date) => {
      for (const [platform, reason] of blocked) await repo.recordBlockedDay(day, platform, reason, now);
    } : undefined,
    discover: (lease: Parameters<CoreSourceSyncRepository['commitDiscovery']>[0], now: Date) => connector(lease.source.platform).discover(lease.source,
      { cursor: lease.cursor, initialSince: lease.initialSince, now, maxPages: 4 }),
    afterDiscovery: (now: Date) => runCoreVerificationTick(now, { repo, platforms: publish, clock, onError, deps: {
      findLeader,
      readX: async lease => {
        if (!await reserve('x', 1)) throw new CoreProviderError('rate_limited');
        return readCoreXEmbed(lease, fetchImpl, clock());
      },
      readTranscript: async lease => {
        // Re-read public/processed status and any links added since discovery. Never fall back to a stale description.
        const description = await connector('youtube').readVideoDescription(lease.source, lease.item.contentId, clock());
        return description === null ? null : readCorePublisherTranscript(lease, description);
      },
      enrichView: async (view, lease) => {
        if (!(await hasTextAi())) return null;
        const structured = await structureVerifiedPublicVoice({
          leaderName: lease.source.name,
          quote: view.evidenceQuote,
          sourceTitle: view.sourceTitle,
          sourceUrl: view.sourceUrl,
          publishedAt: view.publishedAt,
          domainTags: DOMAIN_TAGS,
        });
        if (!structured) return null;
        return {
          summary: structured.summary,
          evidenceTranslation: structured.evidenceTranslation,
          domainTag: structured.domainTag,
          viewpointType: structured.viewpointType,
          timeHorizon: structured.timeHorizon,
          targetYear: structured.targetYear,
          reasoningPremise: structured.reasoningPremise,
        };
      },
      embed: async view => {
        if (!hasGeminiApiKey()) return null;
        return generateEmbedding(`${view.summary}\n${view.evidenceQuote}`);
      },
    } }),
  } satisfies Parameters<typeof runCoreSourceTick>[1];
  const prepared = { ...deps, prepare: () => repo.ensureReady() };
  return { ...createCoreSourceScheduler(prepared), availability, tick: () => runCoreSourceTick(clock(), prepared) };
}

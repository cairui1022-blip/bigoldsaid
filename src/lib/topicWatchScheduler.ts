import type { TopicAvailability, TopicCandidate, TopicSourceResult, TopicSourceWindow, TopicWork } from '../types/topicWatch.ts';
import type { TopicWatchRepository } from '../db/topicWatchRepository.ts';
import { classifyTopicOpinions, selectTopicOpinions, verifyTopicCandidate, type TopicEvidenceResult, type TopicRelevanceClassifier, type TopicVerifiedExcerpt } from './topicWatchEvidence.ts';
import { discoverTopicCandidates, searchTopicPublicSources, topicAiProvider, type TopicSearchInput } from './topicWatchDiscovery.ts';
import { readPublicSource } from './readPublicSource.ts';
import { hasTopicTextConfiguration } from './gemini.ts';
import { buildTopicDailyAnalysis, generateTopicAnalysis, type TopicAnalysisGenerator } from './topicWatchAnalysis.ts';
import { resolveGroundingRedirect } from './autoCrawler.ts';

export interface TopicWorkerDeps {
  repo: Pick<TopicWatchRepository, 'claimTopicWork' | 'canWriteTopicWork' | 'recordTopicSource' | 'finishTopicWork'>;
  now(): Date;
  isPeopleCrawlActive(): Promise<boolean>;
  discover(input: TopicSearchInput): Promise<{ searched: true; candidates: TopicCandidate[] }>;
  verify(candidate: TopicCandidate, window: TopicSourceWindow): Promise<TopicEvidenceResult>;
  classify: TopicRelevanceClassifier;
  analysis?: { repo: Pick<TopicWatchRepository, 'readPendingTopicAnalysis' | 'saveTopicAnalysis'>; generate: TopicAnalysisGenerator };
}

export async function topicWatchAvailability(): Promise<TopicAvailability> {
  if (process.env.TOPIC_WATCH_WORKER_ENABLED !== '1') return 'worker_disabled';
  const search = topicAiProvider(process.env.TOPIC_WATCH_SEARCH_PROVIDER);
  const analysis = topicAiProvider(process.env.TOPIC_WATCH_ANALYSIS_PROVIDER);
  if (!search || !analysis) return 'search_unconfigured';
  try {
    const checks = await Promise.all([...new Set([search, analysis])].map(hasTopicTextConfiguration));
    return checks.every(Boolean) ? 'ready' : 'search_unconfigured';
  } catch {
    return 'provider_unavailable';
  }
}

export function topicWorkerDependencies(repo: TopicWatchRepository, isPeopleCrawlActive: () => Promise<boolean>): TopicWorkerDeps {
  return {
    repo, isPeopleCrawlActive, now: () => new Date(),
    discover: input => discoverTopicCandidates(input, searchTopicPublicSources),
    verify: (candidate, scope) => verifyTopicCandidate(candidate, scope, {
      resolve: resolveGroundingRedirect, read: url => readPublicSource(url, { topicWatch: true }),
    }),
    classify: classifyTopicOpinions,
    analysis: { repo, generate: generateTopicAnalysis },
  };
}

export async function runTopicWatchTick(now: Date, deps: TopicWorkerDeps): Promise<void> {
  if (await deps.isPeopleCrawlActive()) return;
  const work = await deps.repo.claimTopicWork(now);
  if (!work) return;
  let readsLeft = 20;
  const deadline = Math.min(work.leaseUntil.getTime() - 15_000, now.getTime() + 240_000);
  const usable = () => deps.repo.canWriteTopicWork(work);
  const stopReason = async () => deps.now().getTime() >= deadline ? 'deadline' : await deps.isPeopleCrawlActive() ? 'people_active' : null;
  try {
    for (const window of work.remaining.slice(0, 5)) {
      if (!await usable()) break;
      const { kind, from, to } = window;
      const result: TopicSourceResult = { kind, status: 'pending', searched: false, needsRetry: true, discovered: 0, blocked: 0, reasons: {}, evidence: [] };
      const hold = await stopReason();
      if (hold) {
        result.status = 'deferred';
        result.reasons[hold] = 1;
      } else {
        let candidates: TopicCandidate[] | undefined;
        try { candidates = (await deps.discover({ query: work.query, aliases: work.aliases, kind, from, to })).candidates.slice(0, 4); }
        catch { result.status = 'search_failed'; result.reasons.search_failed = 1; }
        if (!await usable()) break;
        if (candidates) {
          result.searched = true;
          result.status = 'searched';
          result.needsRetry = false;
          result.discovered = candidates.length;
          const drafts: TopicVerifiedExcerpt[] = [];
          for (const candidate of candidates) {
            if (!await usable()) break;
            const wait = (await stopReason()) ?? (readsLeft > 0 ? null : 'budget');
            if (wait) {
              result.reasons[wait] = 1; result.needsRetry = true; result.status = 'deferred';
              break;
            }
            readsLeft--;
            const verified = await deps.verify(candidate, window).catch((): TopicEvidenceResult => ({ reason: 'source_unreadable', limited: true }));
            const reason = verified.readFailure ?? ('reason' in verified ? verified.reason : undefined);
            if (reason) result.reasons[reason] = (result.reasons[reason] ?? 0) + 1;
            if (verified.readFailure || ('limited' in verified && verified.limited)) {
              result.needsRetry = true;
              result.status = 'read_limited';
            }
            if ('evidence' in verified) drafts.push(verified.evidence);
            else result.blocked++;
          }
          if (!await usable()) break;
          if (drafts.length) {
            const wait = await stopReason();
            if (wait) {
              result.status = 'deferred'; result.reasons[wait] = 1;
              result.needsRetry = true; result.blocked += drafts.length;
            } else {
              const selected = await selectTopicOpinions(work, drafts, deps.classify);
              result.evidence = selected.evidence;
              if (selected.blocked) {
                result.reasons.relevance_unavailable = selected.blocked;
                result.status = 'read_limited'; result.blocked += selected.blocked; result.needsRetry = true;
              }
            }
          }
        }
      }
      if (!(await deps.repo.recordTopicSource(work, result)).accepted) break;
    }
    if (deps.analysis && await usable()) {
      const pending = await deps.analysis.repo.readPendingTopicAnalysis(work);
      if (pending && await usable()) {
        const analysis = await buildTopicDailyAnalysis(pending, deps.analysis.generate);
        await deps.analysis.repo.saveTopicAnalysis(work, analysis);
      }
    }
  } finally {
    await deps.repo.finishTopicWork(work, deps.now());
  }
}

export interface TopicWatchScheduler {
  start(): void;
  wake(): void;
}

export function createTopicWatchScheduler(
  deps: TopicWorkerDeps,
  getAvailability: () => TopicAvailability | Promise<TopicAvailability> = topicWatchAvailability,
): TopicWatchScheduler {
  let started = false, running = false, wakeQueued = false;
  const tick = async () => {
    if (!started || running) return;
    running = true;
    try {
      if (await getAvailability() === 'ready') await runTopicWatchTick(deps.now(), deps);
    } catch { console.warn('[TopicWatch] Scheduled check failed.'); }
    finally {
      running = false;
      if (wakeQueued && started) { wakeQueued = false; void tick(); }
    }
  };
  return {
    start() {
      if (started) return;
      started = true;
      wakeQueued = false;
      void tick();
      setInterval(() => void tick(), 60_000).unref();
    },
    wake() {
      if (!started) { wakeQueued = true; return; }
      if (running) { wakeQueued = true; return; }
      void tick();
    },
  };
}

export function startTopicWatchScheduler(deps: TopicWorkerDeps): TopicWatchScheduler {
  const scheduler = createTopicWatchScheduler(deps);
  scheduler.start();
  return scheduler;
}

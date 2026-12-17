import type { TopicAvailability, TopicCandidate, TopicCandidateCompletion, TopicSourceResult, TopicSourceWindow, TopicWork } from '../types/topicWatch.ts';
import type { TopicWatchRepository } from '../db/topicWatchRepository.ts';
import { classifyTopicOpinions, selectTopicOpinions, verifyTopicCandidate, type TopicEvidenceResult, type TopicRelevanceClassifier, type TopicVerifiedExcerpt } from './topicWatchEvidence.ts';
import type { TopicSearchInput } from './topicWatchDiscovery.ts';
import { discoverTopicCandidatesFromAllSources } from './topicWatchDiscoveryRouter.ts';
import { readConnectedTopicSource } from './topicWatchConnectors.ts';
import { readPublicSource } from './readPublicSource.ts';
import { hasTopicTextConfiguration } from './gemini.ts';
import { topicAiProvider } from './topicWatchDiscovery.ts';
import { buildTopicDailyAnalysis, generateTopicAnalysis, type TopicAnalysisGenerator } from './topicWatchAnalysis.ts';
import { foldTopicText } from './topicWatchText.ts';
import { resolveGroundingRedirect } from './autoCrawler.ts';

export interface TopicWorkerDeps {
  repo: Pick<TopicWatchRepository, 'claimTopicWork' | 'canWriteTopicWork' | 'recordTopicSource' | 'finishTopicWork'> &
    Partial<Pick<TopicWatchRepository, 'claimTopicCandidateWork' | 'canWriteTopicCandidateWork' | 'completeTopicCandidate' | 'releaseTopicCandidateWork'>>;
  now(): Date;
  isPeopleCrawlActive(): Promise<boolean>;
  discover(input: TopicSearchInput): Promise<{ searched: true; candidates: TopicCandidate[] }>;
  verify(candidate: TopicCandidate, window: TopicSourceWindow): Promise<TopicEvidenceResult>;
  classify: TopicRelevanceClassifier;
  analysis?: { repo: Pick<TopicWatchRepository, 'readPendingTopicAnalysis' | 'saveTopicAnalysis'>; generate: TopicAnalysisGenerator };
}

function usesCandidateQueue(deps: TopicWorkerDeps): boolean {
  return !!deps.repo.claimTopicCandidateWork && !!deps.repo.canWriteTopicCandidateWork &&
    !!deps.repo.completeTopicCandidate && !!deps.repo.releaseTopicCandidateWork;
}

function candidateFailure(result: Exclude<TopicEvidenceResult, { evidence: TopicVerifiedExcerpt }>) {
  if (result.readFailure) {
    const restricted = result.readFailure === 'access_denied' || result.readFailure === 'rate_limited';
    const retrying = restricted || ['timeout', 'dns', 'network', 'http_error', 'empty_content', 'redirect', 'unknown'].includes(result.readFailure);
    return {
      state: retrying ? 'retrying' as const : 'rejected' as const,
      reason: result.readFailure,
      domainOutcome: restricted ? 'restricted' as const : retrying ? 'transient' as const : 'accessible' as const,
    };
  }
  return result.limited
    ? { state: 'retrying' as const, reason: result.reason, domainOutcome: 'transient' as const }
    : { state: 'rejected' as const, reason: result.reason, domainOutcome: 'accessible' as const };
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
    discover: input => discoverTopicCandidatesFromAllSources(input),
    verify: (candidate, scope) => verifyTopicCandidate(candidate, scope, {
      resolve: resolveGroundingRedirect,
      read: async (url, cited) => await readConnectedTopicSource(url, cited) ?? readPublicSource(url, { topicWatch: true }),
    }),
    classify: classifyTopicOpinions,
    analysis: { repo, generate: generateTopicAnalysis },
  };
}

async function runInlineTopicWatchTick(now: Date, deps: TopicWorkerDeps): Promise<void> {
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

async function runTopicDiscoveryTick(now: Date, deps: TopicWorkerDeps): Promise<void> {
  if (await deps.isPeopleCrawlActive()) return;
  const work = await deps.repo.claimTopicWork(now);
  if (!work) return;
  const deadline = Math.min(work.leaseUntil.getTime() - 15_000, now.getTime() + 240_000);
  const usable = () => deps.repo.canWriteTopicWork(work);
  const stopReason = async () => deps.now().getTime() >= deadline ? 'deadline' : await deps.isPeopleCrawlActive() ? 'people_active' : null;
  try {
    for (const window of work.remaining.slice(0, 5)) {
      if (!await usable()) break;
      const result: TopicSourceResult = { kind: window.kind, status: 'pending', searched: false, needsRetry: true,
        discovered: 0, blocked: 0, reasons: {}, evidence: [] };
      const hold = await stopReason();
      if (hold) {
        result.status = 'deferred'; result.reasons[hold] = 1;
      } else {
        try {
          const candidates = (await deps.discover({ query: work.query, aliases: work.aliases, kind: window.kind, from: window.from, to: window.to })).candidates.slice(0, 12);
          // Search completion and source-read completion are separate. A page that is
          // temporarily unavailable no longer forces a paid search for this category.
          result.searched = true; result.status = 'searched'; result.needsRetry = false;
          result.discovered = candidates.length; result.candidates = candidates;
        } catch {
          result.status = 'search_failed'; result.reasons.search_failed = 1;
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

async function runTopicCandidateTick(now: Date, deps: TopicWorkerDeps): Promise<void> {
  if (await deps.isPeopleCrawlActive()) return;
  const claim = deps.repo.claimTopicCandidateWork, canWrite = deps.repo.canWriteTopicCandidateWork;
  const complete = deps.repo.completeTopicCandidate, release = deps.repo.releaseTopicCandidateWork;
  if (!claim || !canWrite || !complete || !release) return;
  const work = await claim.call(deps.repo, now);
  if (!work) return;
  const deadline = Math.min(work.leaseUntil.getTime() - 15_000, now.getTime() + 180_000);
  const usable = (domain?: string) => canWrite.call(deps.repo, work, domain);
  try {
    for (const candidate of work.candidates) {
      if (!await usable(candidate.domain) || deps.now().getTime() >= deadline || await deps.isPeopleCrawlActive()) break;
      let completion: TopicCandidateCompletion;
      try {
        const verified = await deps.verify(candidate, { kind: candidate.kind, from: candidate.from, to: candidate.to, gap: null });
        if ('evidence' in verified) {
          const excluded = work.excludes.some(word => word.trim() &&
            foldTopicText(`${verified.evidence.quote}\n${verified.evidence.context}`).includes(foldTopicText(word)));
          if (excluded) {
            completion = { state: 'rejected', reason: 'excluded', domainOutcome: verified.readFailure ? 'restricted' : 'accessible' };
          } else {
            const selected = await selectTopicOpinions(work, [verified.evidence], deps.classify);
            if (selected.evidence.length) {
              completion = { state: 'verified', evidence: selected.evidence[0]!, domainOutcome: verified.readFailure ? 'restricted' : 'accessible' };
            } else if (selected.blocked) {
              completion = { state: 'retrying', reason: 'relevance_unavailable', domainOutcome: 'accessible' };
            } else {
              completion = { state: 'rejected', reason: 'not_relevant', domainOutcome: 'accessible' };
            }
          }
        } else completion = candidateFailure(verified);
      } catch {
        completion = { state: 'retrying', reason: 'unknown', domainOutcome: 'transient' };
      }
      const saved = await complete.call(deps.repo, work, candidate.id, completion);
      if (!saved.accepted) break;
    }
  } finally {
    await release.call(deps.repo, work);
  }
}

export async function runTopicWatchTick(now: Date, deps: TopicWorkerDeps): Promise<void> {
  if (!usesCandidateQueue(deps)) return runInlineTopicWatchTick(now, deps);
  await runTopicDiscoveryTick(now, deps);
  if (await deps.isPeopleCrawlActive()) return;
  await runTopicCandidateTick(now, deps);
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

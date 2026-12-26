import type { CandidateViewpointInput } from '../lib/crawlPublication.ts';
import type { CrawlLogDayOverview } from '../lib/crawlLogDay.ts';

export type CorePlatform = 'x' | 'youtube';
export type SourceState = 'unconfigured' | 'enabled' | 'paused';
export type RunStatus = 'pending' | 'running' | 'no_updates' | 'new_items' | 'partial' | 'failed';
export type CoreConfigurationFailure = 'missing_credentials' | 'budget_unconfigured';
export type FailureCode = CoreConfigurationFailure | 'unauthorized' | 'rate_limited' | 'timeout' | 'upstream' | 'incomplete' | 'write_failed' | 'paused' | 'interrupted';
export type CandidateState = 'pending' | 'missing_evidence' | 'retryable' | 'out_of_scope' | 'duplicate' | 'published';

export interface CoreSource {
  id: string;
  platform: CorePlatform;
  name: string;
  handle: string | null;
  platformId: string | null;
  leaderId: string | null;
  verified: boolean;
  state: SourceState;
}

export interface CoreSourceAvailability {
  collect: CorePlatform[];
  publish: CorePlatform[];
}
export interface CoreSourcePatch {
  state?: 'enabled' | 'paused';
  binding?: { platformId: string; handle: string | null; leaderId: string | null; confirmed: true };
}
export type CoreSourceChange = { status: 'updated'; source: CoreSource }
  | { status: 'unverified' | 'not_found' | 'invalid_binding' | 'binding_locked' | 'binding_in_use' };
export type CoreQueueStatus = 'queued' | 'already_queued' | 'not_found' | 'platform_disabled' | 'not_eligible';
export const CORE_RUN_PAGE_SIZE = 20;
export const CORE_RUN_CANDIDATE_PREVIEW = 25;
export const CORE_MAX_ATTEMPTS = 4; // Initial attempt plus three automatic retries.

export interface CoreRunLog {
  id: string;
  sourceId: string;
  day: string;
  status: RunStatus;
  failure: FailureCode | null;
  startedAt: string | null;
  lastAttemptAt: string | null;
  endedAt: string | null;
  nextAt: string | null;
  attempt: number;
  discovered: number;
  duplicates: number;
  published: number;
  missing: number;
  manualDay: string | null;
  checkpointRecovered: boolean;
  attempts: { number: number; startedAt: string; endedAt: string | null; status: RunStatus; failure: FailureCode | null }[];
  candidates: CoreCandidateLog[];
}
export interface CoreCandidateLog {
  id: string; title: string; sourceUrl: string; evidenceUrl: string | null; uploadDay: string; sourceDay: string | null; ingestedDay: string | null;
  state: CandidateState; reason: EvidenceGap | FailureCode | null; nextAt: string | null; manualDay: string | null; viewpointIds: string[];
}
export interface CoreCandidatePage { page: number; total: number; items: CoreCandidateLog[] }
export interface CoreRunLogPage { page: number; total: number; items: CoreRunLog[]; overview?: CrawlLogDayOverview }

export interface DiscoveredItem {
  platform: CorePlatform;
  contentId: string;
  authorPlatformId: string;
  sourceUrl: string;
  uploadedAt: string;
  title: string;
  text: string;
}

export interface DiscoveryLease {
  source: CoreSource;
  runId: string;
  day: string;
  leaseToken: string;
  cursor: string | null;
  initialSince: Date;
  attempt: number;
}

export interface VerificationLease {
  id: string;
  runId: string;
  token: string;
  source: CoreSource;
  item: DiscoveredItem;
  discoveredAt: Date;
  attempt: number;
  transcriptChecks: number;
}

export type EvidenceGap = 'missing_transcript' | 'source_unreadable' | 'speaker_unverified' | 'speaker_not_registered' | 'date_unverified' | 'quote_unverified';
export type VerificationResult =
  | { kind: 'verified'; evidenceUrl: string; views: CandidateViewpointInput[] }
  | { kind: 'missing_evidence'; reason: EvidenceGap }
  | { kind: 'out_of_scope' }
  | { kind: 'retryable'; reason: FailureCode; nextAt?: Date | null; notBefore?: Date | null };

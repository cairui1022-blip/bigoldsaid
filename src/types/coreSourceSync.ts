export type CorePlatform = 'x' | 'youtube';
export type SourceState = 'unconfigured' | 'enabled' | 'paused';
export type RunStatus = 'pending' | 'running' | 'no_updates' | 'new_items' | 'partial' | 'failed';
export type FailureCode = 'missing_credentials' | 'unauthorized' | 'rate_limited' | 'timeout' | 'upstream' | 'incomplete' | 'write_failed';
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

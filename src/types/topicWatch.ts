import type { CrawlLogDayOverview } from '../lib/crawlLogDay.ts';
import type { TopicHoldReason, TopicReadFailure } from '../lib/topicWatchEvidence.ts';

export interface TopicInput {
  query: string;
  aliases: string[];
  excludes: string[];
}

export interface TopicSubscription extends TopicInput {
  id: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
  rulesChangedAt: string | null;
}

export interface TopicConfig extends TopicSubscription {
  ownerUid: string;
  version: number;
  ruleKey: string;
}

export type TopicAvailability = 'ready' | 'worker_disabled' | 'search_unconfigured' | 'provider_unavailable';
export type TopicPatch = Partial<TopicInput & { enabled: boolean }>;
export type TopicSourceKind = 'official' | 'media' | 'transcript' | 'x' | 'social';
export interface TopicCandidate { url: string; quote: string; speaker: string; dateHint?: string }
export interface TopicForecast { targetQuote: string; unitQuote?: string; horizonQuote?: string; conditionQuote?: string }
export interface TopicEvidence {
  evidenceKey: string;
  canonicalUrl: string;
  sourceTitle: string;
  speaker: string;
  quote: string;
  publishedDay: string;
  sourcePublishedAt?: string;
  verifiedAt: string;
  kind: TopicSourceKind;
  summary: string;
  forecast?: TopicForecast;
}

export type TopicCoverageStatus = 'pending' | 'searched' | 'search_failed' | 'unavailable' | 'read_limited' | 'deferred';
export type TopicFailureReason = TopicHoldReason | TopicReadFailure | 'search_failed' | 'budget' | 'people_active' | 'deadline' | 'excluded' | 'not_relevant';
export type TopicTrigger = 'first' | 'daily' | 'catchup';
export type TopicRunResult = 'completed' | 'partial' | 'failed';
export interface TopicSourceWindow { kind: TopicSourceKind; from: string; to: string; gap: { from: string; to: string } | null }
export interface TopicWork extends TopicConfig {
  runId: string; attemptId: string; day: string; trigger: TopicTrigger;
  remaining: TopicSourceWindow[]; leaseToken: string; leaseUntil: Date;
}
export interface TopicSourceResult {
  kind: TopicSourceKind; status: TopicCoverageStatus; searched: boolean; needsRetry: boolean;
  discovered: number; blocked: number; reasons: Partial<Record<TopicFailureReason, number>>; evidence: TopicEvidence[];
  candidates?: TopicCandidate[];
}
export interface TopicSourceCheckpoint extends TopicSourceWindow, Omit<TopicSourceResult, 'evidence' | 'kind' | 'candidates'> {
  inserted: number; duplicates: number;
}

export type TopicCandidateState = 'pending' | 'retrying' | 'processing' | 'verified' | 'rejected' | 'restricted';
export interface TopicQueuedCandidate extends TopicCandidate {
  id: string; attempts: number; domain: string; kind: TopicSourceKind; from: string; to: string;
}
export interface TopicCandidateWork extends TopicConfig {
  candidates: TopicQueuedCandidate[]; leaseToken: string; leaseUntil: Date;
}
export type TopicDomainOutcome = 'accessible' | 'restricted' | 'transient';
export interface TopicCandidateCompletion {
  state: 'verified' | 'rejected' | 'retrying';
  domainOutcome: TopicDomainOutcome;
  reason?: TopicFailureReason;
  evidence?: TopicEvidence;
}
export interface TopicOpsStats {
  day: string;
  attempts: number;
  verified: number;
  rejected: number;
  retrying: number;
  restricted: number;
  backlog: { pending: number; retrying: number; processing: number };
  reasons: { reason: TopicFailureReason; count: number }[];
  domains: {
    domain: string; attempts: number; accessible: number; verified: number; restricted: number; transient: number;
    readableRate: number; breakerActive: boolean; blockedUntil: string | null;
  }[];
}

export type TopicFeedScope = 'today' | 'unread' | 'history';
export const TOPIC_FEED_KEYWORD_MAX = 120;
export interface TopicFeedQuery { topicId?: string; scope: TopicFeedScope; day?: string; page: number; keyword?: string }
export interface TopicEntryRef { topicId: string; entryId: string }
export interface TopicEntryCard extends TopicEvidence {
  firstAddedAt: string; firstAddedDay: string; isBackfill: boolean; isRead: boolean;
  topics: (TopicEntryRef & { query: string; usesCurrentRule: boolean })[];
}
export interface TopicFeedPage { items: TopicEntryCard[]; page: number; total: number }
export interface TopicSyncRun {
  day: string; startedAt: string; finishedAt: string | null; status: TopicRunResult | 'running' | 'cancelled';
  discovered: number; inserted: number; duplicates: number; blocked: number;
  coverage: (TopicSourceWindow & Pick<TopicSourceResult, 'status' | 'searched' | 'reasons'>)[];
}
export interface TopicSyncSummary {
  state: TopicSyncRun['status'] | 'waiting_first' | 'waiting_daily' | 'verifying' | 'paused' | 'not_run';
  lastCompletedAt: string | null; latest: TopicSyncRun | null; waitReason: TopicFailureReason | null;
  pendingCandidates?: number;
}
export type TopicHighlightKind = 'judgment' | 'change' | 'support' | 'disagreement' | 'unknown';
export interface TopicAnalysisEvidence extends Pick<TopicEvidence, 'speaker' | 'quote' | 'publishedDay' | 'sourcePublishedAt' | 'kind'> { entryId: string }
export interface TopicAnalysisInput { query: string; day: string; current: TopicAnalysisEvidence[]; prior: TopicAnalysisEvidence[]; truncated: boolean }
export interface TopicAnalysisSnapshot {
  generatedAt: string; truncated: boolean;
  highlights: { aspect: string; kind: TopicHighlightKind; text: string; evidenceIds: string[] }[];
}
export interface TopicDailyAnalysis { day: string; state: 'waiting' | 'ready' | 'empty' | 'failed'; lastGood: TopicAnalysisSnapshot | null }
export interface TopicDailyAnalysisStatus extends TopicDailyAnalysis { retryPending: boolean; waitReason?: 'budget' }
export interface TopicDayResponse { analysis: TopicDailyAnalysisStatus; sync: TopicSyncSummary }

export interface TopicOpsAttempt {
  startedAt: string;
  finishedAt: string | null;
  status: TopicSyncRun['status'];
  discovered: number;
  inserted: number;
  duplicates: number;
  blocked: number;
  coverage: Pick<TopicSourceCheckpoint, 'kind' | 'status' | 'reasons'>[];
}
export interface TopicOpsPage {
  day: string;
  page: number;
  total: number;
  /** Anonymous daily usage includes runs whose private details were erased. */
  attempts: number;
  /** Only covers retained, anonymized detail rows; deleted attempts retain usage counts only. */
  overview?: CrawlLogDayOverview;
  items: TopicOpsAttempt[];
}

export type TopicPerspectiveRange = '7d' | '30d' | 'all';
export type TopicPerspectiveSemanticState = 'ready' | 'unavailable' | 'empty';
export interface TopicPerspectiveStatement {
  id: string;
  speaker: string;
  quote: string;
  summary: string;
  publishedDay: string;
  firstAddedDay: string;
  kind: TopicSourceKind;
  sourceTitle: string;
  entryId: string;
  duplicateCount: number;
  sourceCount: number;
  isCurrentRule: boolean;
}
export interface TopicPerspectiveGroup {
  id: string;
  label: string;
  speakerCount: number;
  statementCount: number;
  /** Distinct original source pages represented by the group's statements. */
  sourceCount: number;
  /** All distinct source pages, including copies of an already represented statement. */
  sourceReferenceCount: number;
  independentSourceWarning: boolean;
  statementIds: string[];
  statements: TopicPerspectiveStatement[];
}
export interface TopicPerspectiveSpeaker {
  speaker: string;
  statementIds: string[];
  latestFirstAddedDay: string;
}
export interface TopicPerspectivesResponse {
  topicId: string;
  query: string;
  range: TopicPerspectiveRange;
  fromDay: string | null;
  generatedAt: string;
  semanticState: TopicPerspectiveSemanticState;
  truncated: boolean;
  totalEntries: number;
  totalStatements: number;
  analyzedStatements: number;
  counts: {
    speakers: number;
    statements: number;
    sources: number;
    groups: number;
    groupedStatements: number;
    ungroupedStatements: number;
  };
  statements: TopicPerspectiveStatement[];
  speakers: TopicPerspectiveSpeaker[];
  groups: TopicPerspectiveGroup[];
}
export interface TopicPerspectivePlan {
  generatedAt: string;
  groups: { label: string; statementIds: string[] }[];
}

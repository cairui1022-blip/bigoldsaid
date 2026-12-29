import type { ForecastTimeline } from '../lib/forecastTimeline.ts';
import type { ConferenceAgenda, DateDetails } from '../lib/viewpointDates.ts';
import type { CoreValueItem, LeaderSkillConfig, SynthesisPoint } from '../db/schema.ts';
import type {
  BridgeStage,
  DomainTag,
  MatrixHorizon,
  NotebookItemType,
  PlatformType,
  TimeHorizon,
  VerificationStatus,
  ViewpointType,
} from '../lib/constants.ts';

export type {
  CoreValueItem,
  LeaderSkillConfig,
  SynthesisPoint,
  BridgeStage,
  DomainTag,
  MatrixHorizon,
  NotebookItemType,
  PlatformType,
  TimeHorizon,
  VerificationStatus,
  ViewpointType,
};

export interface LeaderRecord {
  id: string;
  name: string;
  nameCn: string | null;
  title: string;
  company: string;
  category: string;
  avatarInitials: string;
  avatarTone: string;
  avatarUrl: string | null;
  xHandle: string | null;
  youtubeKeywords: string[];
  coreValues: CoreValueItem[];
  skillConfig: LeaderSkillConfig;
  viewpointCount?: number;
  latestPublishedAt?: string | null;
}

export interface LeaderChatMessageRecord {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  skillName: string | null;
  citations: Array<{
    index: number;
    viewpoint: ViewpointRecord;
  }>;
  createdAt: string;
  status?: 'sending' | 'sent' | 'error';
  errorMessage?: string;
}

export interface RoundtableLeaderReply {
  leader: {
    id: string;
    name: string;
    nameCn: string | null;
    company: string;
    title: string;
    avatarInitials: string;
    avatarTone: string;
    avatarUrl: string | null;
  };
  skillName: string;
  reply: string;
  citations: Array<{
    index: number;
    viewpoint: ViewpointRecord;
  }>;
  error?: string | null;
}

export interface RoundtableResponse {
  id?: string;
  prompt: string;
  createdAt: string;
  replies: RoundtableLeaderReply[];
  synthesis: {
    sharedBlindSpots: string[];
    consensusPoints: string[];
    coreDivergences: string[];
    actionableNextStep: string;
  };
  synthesisError?: string | null;
}

export interface ViewpointRecord {
  id: string;
  leaderId: string;
  rawContentId: string | null;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string | null;
  videoTimestampSec: number | null;
  screenshotUrl: string | null;
  sourceCitation: string | null;
  viewpointType: ViewpointType;
  domainTag: DomainTag;
  timeHorizon: TimeHorizon;
  targetYear: number | null;
  reasoningPremise: string | null;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
  verificationEvidenceUrl: string | null;
  verifiedAt: string | null;
  humanReviewed?: boolean;
  archivedReviewSuppressed?: boolean;
  createdAt: string;
  publishedAt: string;
  sourceDateVerified: boolean;
  sourcePublishedDate: string | null;
  dateDetails?: DateDetails | null;
  /** Supporting schedule only; not evidence of when the quoted words were published. */
  conferenceAgenda?: ConferenceAgenda;
  /** Server-precomputed forecast target label & review status so the home feed avoids loading reviewedForecasts. */
  forecastTargetLabel?: string | null;
  forecastReviewStatus?: { label: string; tone: string; due: boolean } | null;
  relatedSources?: Array<{ url: string; title: string | null }>;
  leader: {
    id: string;
    name: string;
    nameCn: string | null;
    title: string;
    company: string;
    avatarInitials: string;
    avatarTone: string;
    avatarUrl: string | null;
    xHandle: string | null;
  };
  source: {
    id: string;
    platform: PlatformType;
    sourceUrl: string;
    title: string | null;
    rawText: string;
  } | null;
}

export interface HorizonMatrixResponse {
  timeHorizon: MatrixHorizon;
  timeline: ForecastTimeline;
  targetLabel: string;
  leaders: LeaderRecord[];
  domains: DomainTag[];
  cells: Record<string, Record<string, ViewpointRecord[]>>;
  synthesis: {
    consensus: SynthesisPoint[];
    divergence: SynthesisPoint[];
    updatedAt: string | null;
  };
}

export interface TrackRecordSummary {
  totalCalibrated: number;
  fulfilled: number;
  partiallyMet: number;
  delayed: number;
  falsified: number;
  pending: number;
  calibratedViewpoints: ViewpointRecord[];
}

export interface LeaderBiographyItem {
  period: string;
  description: string;
  source: { label: string; url: string };
}

export interface LeaderBiography {
  career: LeaderBiographyItem[];
  achievements: LeaderBiographyItem[];
}

export type LeaderPortraitCredit =
  | { kind: 'photo'; author: string; license: string; url: string }
  | { kind: 'illustration'; referenceUrl?: string };

export interface LeaderProfileResponse {
  leader: LeaderRecord;
  biography: LeaderBiography | null;
  portraitCredit: LeaderPortraitCredit | null;
  forecastTimeline: ForecastTimeline;
  roadmap: {
    '1m': ViewpointRecord[];
    '3m': ViewpointRecord[];
    '6m': ViewpointRecord[];
    '9m': ViewpointRecord[];
    '12m': ViewpointRecord[];
    '1y': ViewpointRecord[];
    '3y': ViewpointRecord[];
    '5y': ViewpointRecord[];
    '10y': ViewpointRecord[];
  };
  evolutionByDomain: Record<
    string,
    Array<{
      year: number;
      viewpoints: ViewpointRecord[];
    }>
  >;
  trackRecord: TrackRecordSummary;
  allViewpoints: ViewpointRecord[];
}

export interface PkComparisonResponse {
  domainTag: DomainTag | 'all';
  leaderA: LeaderRecord;
  leaderB: LeaderRecord;
  viewpointsA: ViewpointRecord[];
  viewpointsB: ViewpointRecord[];
}

export interface RagQueryResponse {
  question: string;
  answer: string;
  keyTakeaways: string[];
  citations: Array<{
    index: number;
    score: number;
    viewpoint: ViewpointRecord;
  }>;
}

export interface WatchlistConfig {
  leaderIds: string[];
  domains: DomainTag[];
  persisted: boolean;
  updatedAt: string | null;
}

export type PersonCoverage = {
  id: string;
  name: string;
  nameCn: string | null;
  category: string;
  viewpoints: number;
  recentVerified: number;
  verifiedLastQuarter: number;
  includeInRecentCoverage: boolean;
  independentSources: number;
  platforms: PlatformType[];
  latestPublishedDate: string | null;
};

export type CoverageResponse = {
  from: string;
  quarterFrom: string;
  through: string;
  people: PersonCoverage[];
};

export interface WeeklyDigestResponse {
  generatedAt: string;
  scopeSummary: string;
  windowStart: string;
  timeZone: string;
  backfilled: ViewpointRecord[];
  backfilledTotal: number;
  basicSummary: string;
  aiAvailable: boolean;
  headline: string;
  attitudeShifts: Array<{
    leaderId: string;
    leaderName: string;
    domainTag: DomainTag;
    earlierYear: number;
    laterYear: number;
    earlierViewpointId: string;
    earlierSummary: string;
    laterSummary: string;
    shiftAnalysis: string;
    viewpointId: string;
  }>;
  convergenceSignals: Array<{
    domainTag: DomainTag;
    signalTitle: string;
    detail: string;
    leaders: string[];
    viewpointIds: string[];
  }>;
  watchlistHighlights: ViewpointRecord[];
  aiExecutiveSummary: string | null;
}

export interface NotebookItemRecord {
  id: string;
  notebookId: string;
  itemType: NotebookItemType;
  viewpointId: string | null;
  title: string;
  excerpt: string;
  personalNote: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  viewpoint: ViewpointRecord | null;
}

export interface NotebookTracking {
  since: string;
  leaderIds: string[];
  domains: DomainTag[];
  keyword: string;
}
export interface ResearchNotebookRecord {
  tracking?: NotebookTracking | null;
  readIds?: string[];
  id: string;
  title: string;
  thesisSummary: string | null;
  domainTag: DomainTag;
  createdAt: string;
  updatedAt: string;
  items: NotebookItemRecord[];
}

export interface PaperProductBridgeRecord {
  id: string;
  themeTitle: string;
  domainTag: DomainTag;
  stage: BridgeStage;
  estimatedLagMonths: number;
  translationMechanism: string;
  commercialSignal: string;
  paperViewpoint: ViewpointRecord;
  industryViewpoints: ViewpointRecord[];
}

export interface DailyBriefingAiSnapshot {
  date: string; // YYYY-MM-DD (UTC+8)
  headline: string;
  bullets: string[];
  watchItem: string;
  generatedAt: string;
  sourceCount: number;
}

export interface DailyConflictPair {
  id: string;
  domainTag: DomainTag;
  topicLabel: string;
  reason: string;
  leaderA: ViewpointRecord;
  leaderB: ViewpointRecord;
}

export interface DomainHeatItem {
  domainTag: DomainTag;
  mentions7d: number;
  mentionsPrev7d: number;
  delta7d: number;
  mentions30d: number;
  uniqueLeaders7d: number;
  leaderNames: string[];
  status: 'heating' | 'steady' | 'cooling';
  latestViewpointId: string | null;
}

export interface DailyForecastDeadlineItem {
  viewpoint: ViewpointRecord;
  targetLabel: string;
  endsOn: string;
  daysRemaining: number;
  claimType: 'prediction' | 'company_plan' | 'policy_goal';
  scope?: string;
}

export interface DailyBriefingResponse {
  date: string; // YYYY-MM-DD (UTC+8)
  generatedAt: string;
  timeZone: string;
  scopeSummary: string;
  aiAvailable: boolean;
  aiSnapshot: DailyBriefingAiSnapshot | null;
  availableDates: string[];
  /** Distinct public viewpoints ingested on `date`, across the whole site. */
  recordedCount: number;
  unreadCount: number;
  /** Legacy field name: counts the selected Beijing date and the preceding date. */
  recent24hCount: number;
  /** Legacy field name: counts the selected Beijing date and the three preceding dates. */
  recent72hCount: number;
  newItems: ViewpointRecord[];
  recentHighlights: ViewpointRecord[];
  forecastCalendar: {
    upcoming30d: DailyForecastDeadlineItem[];
    upcoming30dTotal: number;
    overdueUnverified: DailyForecastDeadlineItem[];
    overdueUnverifiedTotal: number;
    recentlyVerified: Array<{
      viewpoint: ViewpointRecord;
      label: string;
      date: string;
      note: string;
      url: string;
    }>;
  };
  conflictRadar: DailyConflictPair[];
  stanceShifts: WeeklyDigestResponse['attitudeShifts'];
  domainHeat: DomainHeatItem[];
  bridgeAlerts: Array<{
    id: string;
    themeTitle: string;
    domainTag: DomainTag;
    stage: BridgeStage;
    estimatedLagMonths: number;
    commercialSignal: string;
    paperViewpoint: ViewpointRecord;
  }>;
  crawlSummary: {
    enabled: boolean;
    scheduleHourUtc8: number;
    scheduledRun: { status: string; itemsPublished: number; leadersFailed: number } | null;
    scheduledPublishedTotal: number;
    retryState: 'in_progress' | 'exhausted' | 'eligible' | null;
    lastPublishedAt: string | null;
  } | null;
}

export interface LeaderCredibilityEntry {
  leader: {
    id: string;
    name: string;
    nameCn: string | null;
    title: string;
    company: string;
    category: string;
    avatarInitials: string;
    avatarTone: string;
    avatarUrl: string | null;
  };
  totalPredictions: number;
  upcomingCount: number;
  totalReviewed: number;
  fulfilled: number;
  partiallyMet: number;
  delayed: number;
  falsified: number;
  overdueUnverified: number;
  accuracyRate: number | null; // 0..100 or null when totalReviewed === 0
  delayRate: number | null; // 0..100 or null when totalReviewed === 0
  reviewedItems: Array<{
    viewpoint: ViewpointRecord;
    statusLabel: string;
    date: string;
    note: string;
    url: string;
  }>;
}

export interface CredibilityLeaderboardResponse {
  asOf: string;
  summary: {
    totalLeaders: number;
    leadersWithTrackRecord: number;
    totalReviewedPredictions: number;
    totalFulfilled: number;
    totalPartiallyMet: number;
    totalDelayed: number;
    totalFalsified: number;
    totalOverdueUnverified: number;
  };
  entries: LeaderCredibilityEntry[];
}

import type { DateDetails } from '../lib/viewpointDates.ts';
import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
export { topicSubscriptions, topicWatchRuns, topicWatchAttempts, topicWatchEntries, topicWatchDailyUsage, topicWatchWorkerSlot, topicWatchAnalyses } from './topicWatchSchema.ts';

export interface CoreValueItem {
  title: string;
  detail: string;
  frequency: string;
}

export interface LeaderSkillConfig {
  skillName: string;
  personaSummary: string;
  coreValues: string[];
  coreCapabilities: string[];
  thinkingFrameworks: string[];
  speakingStyle: string;
  evaluationChecklist: string[];
  redLines: string[];
  customSystemPrompt: string;
  useDatabaseViewpoints: boolean;
  updatedAt: string;
}

export interface SynthesisPoint {
  text: string;
  citations: Array<{
    viewpointId: string;
    leaderName: string;
    label: string;
  }>;
}

export interface AutoCrawlTarget {
  leaderId: string;
  leaderName: string;
  leaderNameCn: string | null;
}

export type AutoCrawlHoldReason = 'source_unreadable' | 'quote_not_found' | 'speaker_unverified' | 'date_mismatch' | 'date_unverified';

export interface AutoCrawlSourceCheck {
  host: string;
  outcome: 'verified' | AutoCrawlHoldReason;
  checkedAt?: string;
  xPost?: boolean; // Unknown on legacy checks that only recorded the source hostname.
}

export interface AutoCrawlLeaderLog extends AutoCrawlTarget {
  status?: 'running' | 'completed' | 'failed'; // Absent on legacy runs.
  finishedAt?: string;
  sourceChecks?: AutoCrawlSourceCheck[];
  discovered: number;
  published: number;
  queued: number;
  deduplicated: number;
  rejected: number;
  error?: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email'),
  phone: text('phone').unique(),
  passwordHash: text('password_hash'),
  authProvider: text('auth_provider').default('firebase').notNull(), // 'firebase' | 'phone'
  role: text('role').default('user').notNull(), // 'user' | 'admin'
  displayName: text('display_name'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const systemSettings = pgTable('system_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const leaders = pgTable('leaders', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  nameCn: text('name_cn'),
  title: text('title').notNull(),
  company: text('company').notNull(),
  category: text('category').notNull(), // 'AI与世界模型' | '前沿科研与学术' | '算力与科技巨头' | '具身智能与硬件' | '能源与基础设施' | '智能汽车与消费制造' | '金融投资与宏观' | '电商互联网与云'
  avatarInitials: text('avatar_initials').notNull(),
  avatarTone: text('avatar_tone').notNull(),
  avatarUrl: text('avatar_url'),
  xHandle: text('x_handle'),
  youtubeKeywords: text('youtube_keywords').array().default([]).notNull(),
  coreValues: jsonb('core_values').$type<CoreValueItem[]>().default([]).notNull(),
  skillConfig: jsonb('skill_config').$type<LeaderSkillConfig | null>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const rawContents = pgTable('raw_contents', {
  id: uuid('id').defaultRandom().primaryKey(),
  leaderId: uuid('leader_id').references(() => leaders.id, { onDelete: 'set null' }),
  platform: text('platform').notNull(),
  sourceUrl: text('source_url').notNull().unique(),
  title: text('title'),
  rawText: text('raw_text').notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
  status: text('status').default('processed').notNull(), // 'pending' | 'processed' | 'noise'
  createdByUid: text('created_by_uid'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index('raw_contents_leader_idx').on(table.leaderId)]);

export const atomicViewpoints = pgTable('atomic_viewpoints', {
  id: uuid('id').defaultRandom().primaryKey(),
  leaderId: uuid('leader_id')
    .references(() => leaders.id, { onDelete: 'cascade' })
    .notNull(),
  rawContentId: uuid('raw_content_id').references(() => rawContents.id, {
    onDelete: 'set null',
  }),
  summary: text('summary').notNull(),
  evidenceQuote: text('evidence_quote').notNull(),
  originalQuoteFingerprint: text('original_quote_fingerprint'),
  evidenceTranslation: text('evidence_translation'),
  videoTimestampSec: integer('video_timestamp_sec'),
  screenshotUrl: text('screenshot_url'),
  sourceCitation: text('source_citation'),
  viewpointType: text('viewpoint_type').notNull(), // 'value' | 'prediction' | 'judgment'
  domainTag: text('domain_tag').notNull(), // 'AI与世界模型' | '能源' | '具身智能' | '软件' | '生活' | '就业'
  timeHorizon: text('time_horizon').notNull(), // '1m' | '3m' | '6m' | '9m' | '12m' | '1y' | '3y' | '5y' | '10y' | 'none'
  targetYear: integer('target_year'),
  reasoningPremise: text('reasoning_premise'),
  verificationStatus: text('verification_status').default('pending').notNull(), // 'pending' | 'fulfilled' | 'partially_met' | 'delayed' | 'falsified'
  verificationNote: text('verification_note'),
  verificationEvidenceUrl: text('verification_evidence_url'),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  reviewedByUid: text('reviewed_by_uid'),
  archivedReviewSuppressed: boolean('archived_review_suppressed').default(false).notNull(),
  sourceDateVerified: boolean('source_date_verified').default(false).notNull(),
  dateDetails: jsonb('date_details').$type<DateDetails>(),
  embedding: jsonb('embedding').$type<number[]>(),
  publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('atomic_viewpoints_feed_idx').on(table.sourceDateVerified, table.publishedAt.desc(), table.createdAt.desc(), table.id.desc()),
  index('atomic_viewpoints_leader_pub_idx').on(table.leaderId, table.publishedAt.desc()),
  index('atomic_viewpoints_raw_content_idx').on(table.rawContentId),
]);

export const horizonSyntheses = pgTable('horizon_syntheses', {
  id: serial('id').primaryKey(),
  timeHorizon: text('time_horizon').notNull(), // '1m' | '3m' | '6m' | '9m' | '12m' | '1y' | '3y' | '5y' | '10y'
  domainTag: text('domain_tag').notNull(), // 'all' or specific domain
  consensus: jsonb('consensus').$type<SynthesisPoint[]>().default([]).notNull(),
  divergence: jsonb('divergence').$type<SynthesisPoint[]>().default([]).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const leaderChatMessages = pgTable('leader_chat_messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  userUid: text('user_uid').notNull(),
  leaderId: uuid('leader_id')
    .references(() => leaders.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(), // 'user' | 'assistant'
  content: text('content').notNull(),
  skillName: text('skill_name'),
  citedViewpointIds: jsonb('cited_viewpoint_ids').$type<string[]>().default([]).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index('leader_chat_messages_user_leader_idx').on(table.userUid, table.leaderId, table.createdAt)]);

export const roundtableSessions = pgTable('roundtable_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userUid: text('user_uid').notNull(),
  prompt: text('prompt').notNull(),
  payload: jsonb('payload').$type<import('../types/research.ts').RoundtableResponse>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index('roundtable_sessions_user_created_idx').on(table.userUid, table.createdAt.desc())]);

export const userWatchlists = pgTable('user_watchlists', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull().unique(),
  leaderIds: text('leader_ids').array().default([]).notNull(),
  domains: text('domains').array().default([]).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const researchNotebooks = pgTable('research_notebooks', {
  guestImportKey: text('guest_import_key').unique(),
  tracking: jsonb('tracking').$type<import('../types/research.ts').NotebookTracking>(),
  readIds: text('read_ids').array().default([]).notNull(),
  id: uuid('id').defaultRandom().primaryKey(),
  userUid: text('user_uid').notNull(),
  title: text('title').notNull(),
  thesisSummary: text('thesis_summary'),
  domainTag: text('domain_tag').default('AI与世界模型').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index('research_notebooks_user_updated_idx').on(table.userUid, table.updatedAt.desc())]);

export const notebookItems = pgTable('notebook_items', {
  guestImportKey: text('guest_import_key').unique(),
  id: uuid('id').defaultRandom().primaryKey(),
  notebookId: uuid('notebook_id')
    .references(() => researchNotebooks.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid').notNull(),
  itemType: text('item_type').notNull(), // 'viewpoint' | 'roundtable' | 'chat' | 'bridge' | 'custom_note'
  viewpointId: uuid('viewpoint_id').references(() => atomicViewpoints.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull(),
  personalNote: text('personal_note'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('notebook_items_notebook_created_idx').on(table.notebookId, table.createdAt.desc()),
  index('notebook_items_user_idx').on(table.userUid),
]);

export const paperProductBridges = pgTable('paper_product_bridges', {
  id: uuid('id').defaultRandom().primaryKey(),
  themeTitle: text('theme_title').notNull().unique(),
  domainTag: text('domain_tag').notNull(),
  stage: text('stage').notNull(), // 'theoretical' | 'prototype' | 'early_capex' | 'mass_deployment'
  estimatedLagMonths: integer('estimated_lag_months').notNull(),
  paperViewpointId: uuid('paper_viewpoint_id')
    .references(() => atomicViewpoints.id, { onDelete: 'cascade' })
    .notNull(),
  industryViewpointIds: text('industry_viewpoint_ids').array().default([]).notNull(),
  translationMechanism: text('translation_mechanism').notNull(),
  commercialSignal: text('commercial_signal').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const autoCrawlRuns = pgTable('auto_crawl_runs', {
  id: uuid('id').defaultRandom().primaryKey(),
  trigger: text('trigger').default('manual').notNull(), // 'scheduled' | 'manual'
  mode: text('mode').default('auto_publish').notNull(), // 'auto_publish' | 'review_queue'
  status: text('status').default('running').notNull(), // 'running' | 'completed' | 'failed' | 'interrupted'
  targets: jsonb('targets').$type<AutoCrawlTarget[]>(), // Null for older runs with no target snapshot.
  retryOfRunId: uuid('retry_of_run_id'),
  rotationNextOffset: integer('rotation_next_offset'),
  leadersScanned: integer('leaders_scanned').default(0).notNull(),
  leadersFailed: integer('leaders_failed').default(0).notNull(),
  lookbackDays: integer('lookback_days').default(1).notNull(),
  itemsDiscovered: integer('items_discovered').default(0).notNull(),
  itemsPublished: integer('items_published').default(0).notNull(),
  itemsQueued: integer('items_queued').default(0).notNull(),
  itemsDeduplicated: integer('items_deduplicated').default(0).notNull(),
  itemsRejected: integer('items_rejected').default(0).notNull(),
  errorMessage: text('error_message'),
  details: jsonb('details').$type<AutoCrawlLeaderLog[]>().default([]).notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
}, (table) => [index('auto_crawl_runs_started_at_idx').on(table.startedAt.desc(), table.id.desc())]);

export const autoCrawlCandidates = pgTable('auto_crawl_candidates', {
  id: uuid('id').defaultRandom().primaryKey(),
  runId: uuid('run_id').references(() => autoCrawlRuns.id, { onDelete: 'cascade' }),
  leaderId: uuid('leader_id')
    .references(() => leaders.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').default('pending').notNull(), // 'pending' | 'approved' | 'rejected' | 'auto_published' | 'superseded'
  platform: text('platform').default('news').notNull(),
  sourceTitle: text('source_title').notNull(),
  sourceUrl: text('source_url').notNull(),
  urlVerified: boolean('url_verified').default(false).notNull(),
  contentVerified: boolean('content_verified').default(false).notNull(),
  holdReason: text('hold_reason').$type<AutoCrawlHoldReason>(),
  sourceDateVerified: boolean('source_date_verified').default(false).notNull(),
  publishedAt: text('published_at').notNull(), // YYYY-MM-DD, or empty if no original date was found
  summary: text('summary').notNull(),
  evidenceQuote: text('evidence_quote').notNull(),
  evidenceTranslation: text('evidence_translation'),
  domainTag: text('domain_tag').notNull(),
  viewpointType: text('viewpoint_type').default('judgment').notNull(),
  timeHorizon: text('time_horizon').default('none').notNull(),
  targetYear: integer('target_year'),
  reasoningPremise: text('reasoning_premise'),
  publishedViewpointId: uuid('published_viewpoint_id').references(() => atomicViewpoints.id, {
    onDelete: 'set null',
  }),
  reviewedByUid: text('reviewed_by_uid'),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('auto_crawl_candidates_status_created_idx').on(table.status, table.createdAt.desc(), table.id.desc()),
  index('auto_crawl_candidates_run_status_idx').on(table.runId, table.status),
]);

export const leadersRelations = relations(leaders, ({ many }) => ({
  rawContents: many(rawContents),
  viewpoints: many(atomicViewpoints),
  chatMessages: many(leaderChatMessages),
}));

export const rawContentsRelations = relations(rawContents, ({ one, many }) => ({
  leader: one(leaders, {
    fields: [rawContents.leaderId],
    references: [leaders.id],
  }),
  viewpoints: many(atomicViewpoints),
}));

export const atomicViewpointsRelations = relations(atomicViewpoints, ({ one }) => ({
  leader: one(leaders, {
    fields: [atomicViewpoints.leaderId],
    references: [leaders.id],
  }),
  rawContent: one(rawContents, {
    fields: [atomicViewpoints.rawContentId],
    references: [rawContents.id],
  }),
}));

export const leaderChatMessagesRelations = relations(leaderChatMessages, ({ one }) => ({
  leader: one(leaders, {
    fields: [leaderChatMessages.leaderId],
    references: [leaders.id],
  }),
}));

export const researchNotebooksRelations = relations(researchNotebooks, ({ many }) => ({
  items: many(notebookItems),
}));

export const notebookItemsRelations = relations(notebookItems, ({ one }) => ({
  notebook: one(researchNotebooks, {
    fields: [notebookItems.notebookId],
    references: [researchNotebooks.id],
  }),
  viewpoint: one(atomicViewpoints, {
    fields: [notebookItems.viewpointId],
    references: [atomicViewpoints.id],
  }),
}));

export const paperProductBridgesRelations = relations(paperProductBridges, ({ one }) => ({
  paperViewpoint: one(atomicViewpoints, {
    fields: [paperProductBridges.paperViewpointId],
    references: [atomicViewpoints.id],
  }),
}));

export const autoCrawlRunsRelations = relations(autoCrawlRuns, ({ many }) => ({
  candidates: many(autoCrawlCandidates),
}));

export const autoCrawlCandidatesRelations = relations(autoCrawlCandidates, ({ one }) => ({
  run: one(autoCrawlRuns, {
    fields: [autoCrawlCandidates.runId],
    references: [autoCrawlRuns.id],
  }),
  leader: one(leaders, {
    fields: [autoCrawlCandidates.leaderId],
    references: [leaders.id],
  }),
  publishedViewpoint: one(atomicViewpoints, {
    fields: [autoCrawlCandidates.publishedViewpointId],
    references: [atomicViewpoints.id],
  }),
}));

import { sql } from 'drizzle-orm';
import { boolean, check, index, integer, jsonb, pgTable, primaryKey, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import type { TopicAnalysisSnapshot, TopicEvidence, TopicPerspectivePlan, TopicSourceCheckpoint } from '../types/topicWatch.ts';

export const topicSubscriptions = pgTable('topic_subscriptions', {
  id: uuid('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  query: text('query').notNull(),
  aliases: text('aliases').array().notNull().default(sql`'{}'::text[]`),
  excludes: text('excludes').array().notNull().default(sql`'{}'::text[]`),
  ruleKey: text('rule_key').notNull(),
  enabled: boolean('enabled').notNull().default(true),
  version: integer('version').notNull().default(1),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  rulesChangedAt: timestamp('rules_changed_at', { withTimezone: true }),
}, table => [
  index('topic_subscriptions_owner_created_idx').on(table.ownerUid, table.createdAt),
  uniqueIndex('topic_subscriptions_owner_rule_uidx').on(table.ownerUid, table.ruleKey),
]);

const time = (name: string) => timestamp(name, { withTimezone: true });
export const topicWatchRuns = pgTable('topic_watch_runs', {
  id: uuid('id').primaryKey(),
  topicId: uuid('topic_id').notNull().references(() => topicSubscriptions.id, { onDelete: 'cascade' }),
  version: integer('version').notNull(), ruleKey: text('rule_key').notNull(), day: text('day').notNull(),
  trigger: text('trigger').notNull(), status: text('status').notNull(), firstStartedAt: time('first_started_at').notNull(),
  finishedAt: time('finished_at'), leaseUntil: time('lease_until'), leaseToken: uuid('lease_token'),
  attempts: integer('attempts').notNull().default(0), coverage: jsonb('coverage').$type<TopicSourceCheckpoint[]>().notNull(),
}, table => [unique('topic_watch_runs_topic_id_version_day_key').on(table.topicId, table.version, table.day),
  index('topic_watch_runs_topic_day_idx').on(table.topicId, table.day.desc())]);

export const topicWatchAttempts = pgTable('topic_watch_attempts', {
  id: uuid('id').primaryKey(),
  runId: uuid('run_id').notNull().references(() => topicWatchRuns.id, { onDelete: 'cascade' }),
  startedAt: time('started_at').notNull(), finishedAt: time('finished_at'), status: text('status').notNull(),
  coverage: jsonb('coverage').$type<TopicSourceCheckpoint[]>().notNull().default(sql`'[]'::jsonb`),
}, table => [index('topic_watch_attempts_started_idx').on(table.startedAt.desc())]);

export const topicWatchEntries = pgTable('topic_watch_entries', {
  id: uuid('id').primaryKey(),
  topicId: uuid('topic_id').notNull().references(() => topicSubscriptions.id, { onDelete: 'cascade' }),
  evidenceKey: text('evidence_key').notNull(), ruleKey: text('rule_key').notNull(), evidence: jsonb('evidence').$type<TopicEvidence>().notNull(),
  firstAddedAt: time('first_added_at').notNull(), firstAddedDay: text('first_added_day').notNull(),
  isBackfill: boolean('is_backfill').notNull(), readAt: time('read_at'),
}, table => [unique('topic_watch_entries_topic_id_evidence_key_key').on(table.topicId, table.evidenceKey),
  index('topic_watch_entries_day_idx').on(table.topicId, table.firstAddedDay, table.firstAddedAt.desc())]);

export const topicWatchDailyUsage = pgTable('topic_watch_daily_usage', {
  day: text('day').primaryKey(), attempts: integer('attempts').notNull(),
});

export const topicWatchWorkerSlot = pgTable('topic_watch_worker_slot', {
  singleton: boolean('singleton').primaryKey(), leaseToken: uuid('lease_token').notNull(), leaseUntil: time('lease_until').notNull(),
}, table => [check('topic_watch_worker_slot_singleton_check', sql`${table.singleton}`)]);

export const topicWatchAnalyses = pgTable('topic_watch_analyses', {
  topicId: uuid('topic_id').notNull().references(() => topicSubscriptions.id, { onDelete: 'cascade' }),
  ruleKey: text('rule_key').notNull(), day: text('day').notNull(), state: text('state').notNull(),
  lastGood: jsonb('last_good').$type<TopicAnalysisSnapshot>(),
}, table => [primaryKey({ name: 'topic_watch_analyses_pkey', columns: [table.topicId, table.ruleKey, table.day] })]);

export const topicWatchPerspectiveCache = pgTable('topic_watch_perspective_cache', {
  topicId: uuid('topic_id').notNull().references(() => topicSubscriptions.id, { onDelete: 'cascade' }),
  range: text('range').notNull(), inputHash: text('input_hash').notNull(),
  plan: jsonb('plan').$type<TopicPerspectivePlan>().notNull(), generatedAt: time('generated_at').notNull(),
}, table => [primaryKey({ name: 'topic_watch_perspective_cache_pkey', columns: [table.topicId, table.range] })]);

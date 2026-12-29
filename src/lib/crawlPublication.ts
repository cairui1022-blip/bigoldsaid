import { and, eq } from 'drizzle-orm';
import type { db } from '../db/index.ts';
import { atomicViewpoints, rawContents } from '../db/schema.ts';
import { sameStatementEvidence } from './autoCrawlVerify.ts';
import { publicationDate, validPublicationDay } from './publicationWindow.ts';
import { publicEvidenceUrl, sourceKey, xPostId } from './sourceEvidence.ts';
import { topicStatementKey } from './topicWatchText.ts';

export type CrawlPublicationDatabase = Pick<typeof db, 'select' | 'update' | 'insert' | 'execute'>;
export type CandidateViewpointInput = {
  leaderId: string;
  platform: string;
  sourceTitle: string;
  sourceUrl: string;
  publishedAt: string;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string | null;
  domainTag: string;
  viewpointType: string;
  timeHorizon: string;
  targetYear: number | null;
  reasoningPremise: string | null;
  videoTimestampSec?: number;
  createdByUid?: string | null;
  embedding?: number[] | null;
};
export type CandidatePublication = { status: 'published' | 'duplicate'; viewpointId: string };
export type CrawlStatement = Pick<CandidateViewpointInput, 'summary' | 'evidenceQuote' | 'publishedAt' | 'viewpointType' | 'sourceUrl'>;

function canonicalContent(url: string) {
  const parsed = publicEvidenceUrl(url);
  const xId = parsed && xPostId(parsed);
  return xId ? `x:${xId}` : sourceKey(url);
}

export async function findPublishedStatement(database: CrawlPublicationDatabase, leaderId: string, evidence: CrawlStatement, exactContent = false) {
  const records = await database.select({ id: atomicViewpoints.id, summary: atomicViewpoints.summary, evidenceQuote: atomicViewpoints.evidenceQuote,
    rawUrl: rawContents.sourceUrl, publishedAt: atomicViewpoints.publishedAt, viewpointType: atomicViewpoints.viewpointType })
    .from(atomicViewpoints).leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
    .where(and(eq(atomicViewpoints.leaderId, leaderId), eq(atomicViewpoints.sourceDateVerified, true)));
  const identity = canonicalContent(evidence.sourceUrl);
  const quote = topicStatementKey(evidence.evidenceQuote);
  const stableId = /^(?:x|youtube):/.test(identity);
  return records.find(record => {
    if ((exactContent || stableId) && record.rawUrl && canonicalContent(record.rawUrl) === identity
      && quote && topicStatementKey(record.evidenceQuote) === quote) return true;
    return !exactContent && sameStatementEvidence({ ...record, sourceUrl: record.rawUrl }, evidence);
  })?.id;
}

/** Both consumers hold the shared ingestion lock and write the candidate audit in this transaction. */
export async function writePublishedCrawlViewpoint(tx: CrawlPublicationDatabase, input: CandidateViewpointInput,
  embedding: number[] | null, options: { invalidDate?: () => Error; now?: Date; exactContent?: boolean } = {}): Promise<CandidatePublication> {
  const date = validPublicationDay(input.publishedAt);
  if (!date || date > publicationDate(options.now ?? new Date())) throw (options.invalidDate?.() ?? new Error('invalid_date'));
  const pubDate = new Date(`${date}T00:00:00Z`);
  const duplicate = await findPublishedStatement(tx, input.leaderId, input, options.exactContent);
  if (duplicate) return { status: 'duplicate', viewpointId: duplicate };
  const [existing] = await tx.select({ id: rawContents.id, rawText: rawContents.rawText }).from(rawContents).where(eq(rawContents.sourceUrl, input.sourceUrl)).limit(1);
  let rawId: string;
  if (existing) {
    rawId = existing.id;
    if (!existing.rawText.includes(input.evidenceQuote)) {
      await tx.update(rawContents).set({ rawText: `${existing.rawText}\n\n${input.evidenceQuote}` }).where(eq(rawContents.id, rawId));
    }
  } else {
    const [row] = await tx.insert(rawContents).values({ leaderId: input.leaderId, platform: input.platform, sourceUrl: input.sourceUrl,
      title: input.sourceTitle, rawText: input.evidenceQuote, publishedAt: pubDate, status: 'processed', createdByUid: input.createdByUid ?? 'system_auto_crawler' })
      .returning({ id: rawContents.id });
    rawId = row.id;
  }
  const [row] = await tx.insert(atomicViewpoints).values({ leaderId: input.leaderId, rawContentId: rawId, summary: input.summary,
    evidenceQuote: input.evidenceQuote, evidenceTranslation: input.evidenceTranslation, sourceCitation: input.sourceTitle,
    viewpointType: input.viewpointType, domainTag: input.domainTag, timeHorizon: input.timeHorizon, targetYear: input.targetYear,
    reasoningPremise: input.reasoningPremise, ...(input.videoTimestampSec === undefined ? {} : { videoTimestampSec: input.videoTimestampSec }),
    sourceDateVerified: true, embedding, publishedAt: pubDate }).returning({ id: atomicViewpoints.id });
  return { status: 'published', viewpointId: row.id };
}

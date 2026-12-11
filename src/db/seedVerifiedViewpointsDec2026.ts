import { eq, inArray } from 'drizzle-orm';
import { db, sourceIngestionLock } from './index.ts';
import { atomicViewpoints, leaders, rawContents, systemSettings } from './schema.ts';
import type { DomainTag, PlatformType } from '../lib/constants.ts';
import { sourceKey } from '../lib/sourceEvidence.ts';
import { existingSeedQuoteKeys, seedQuoteKey } from '../lib/viewpointSeedIdentity.ts';

const REVISION = 'verified_viewpoints_2026_12_v1';

type VerifiedExcerpt = {
  leaderName: string;
  publishedAt: string;
  platform: PlatformType;
  sourceUrl: string;
  sourceTitle: string;
  sourceCitation: string;
  domainTag: DomainTag;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string;
};

// Checked against the individual speaker's words on the publisher's page.
// Dates below are the page's displayed publication dates, not the backfill date.
export const VERIFIED_VIEWPOINTS_DEC_2026: readonly VerifiedExcerpt[] = [
  {
    leaderName: 'Sundar Pichai',
    publishedAt: '2026-12-09',
    platform: 'news',
    sourceUrl: 'https://blog.google/company-news/inside-google/message-ceo/gemini-agent-expansion/',
    sourceTitle: 'Bringing the Gemini agent to businesses everywhere',
    sourceCitation: 'Google 官方博客 · Sundar Pichai 署名正文（2026-12-09）',
    domainTag: '软件',
    summary: '皮查伊观察到，企业和消费者对 Gemini 的需求正在从回答问题转向实际执行任务。他以接入 Google Workspace 的代理为例，说明这种转变。',
    evidenceQuote: 'from wanting Gemini to know things to wanting Gemini to do things',
    evidenceTranslation: '从希望 Gemini 知道事情，转向希望 Gemini 把事情做完。',
  },
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2026-12-02',
    platform: 'news',
    sourceUrl: 'https://blogs.nvidia.com/blog/jensen-huang-agent-safety-panel-gtc-dc/',
    sourceTitle: 'Jensen Huang Joins Agent Safety Panel at GTC Washington, D.C.',
    sourceCitation: 'NVIDIA 官方博客 · GTC 华盛顿代理安全圆桌，黄仁勋直接引语（2026-12-02）',
    domainTag: 'AI与世界模型',
    summary: '黄仁勋认为代理的能力和安全彼此促进；他在圆桌上以部署前在数字孪生中验证为例，说明不能把安全当成上线后的补救。',
    evidenceQuote: 'A lot of safety comes from capability, and a lot of capability comes from safety',
    evidenceTranslation: '很大一部分安全来自能力，而很大一部分能力也来自安全。',
  },
  {
    leaderName: 'Lisa Su',
    publishedAt: '2026-12-02',
    platform: 'news',
    sourceUrl: 'https://newsroom.amd.com/news/amd-hpe-accelerate-ai-deployment-enterprise-modernization/',
    sourceTitle: 'AMD and HPE Accelerate AI Deployment and Enterprise Modernization for Customers',
    sourceCitation: 'AMD 新闻稿 · 苏姿丰直接引语（按页面及稿件落款 2026-12-02）',
    domainTag: '半导体与算力基础设施',
    summary: '苏姿丰将 AMD 与 HPE 的合作方向概括为：从 EPYC 企业服务器扩展到整机架 AI 系统，并结合 AMD 的算力和开放软件与 HPE 的系统集成。',
    evidenceQuote: 'we’re extending that partnership from EPYC-powered enterprise servers to rack-scale AI systems',
    evidenceTranslation: '我们正在把这项合作从搭载 EPYC 的企业服务器扩展到机架级 AI 系统。',
  },
  {
    leaderName: 'Andy Jassy',
    publishedAt: '2026-10-29',
    platform: 'news',
    sourceUrl: 'https://www.aboutamazon.com/news/company-news/amazon-earnings-q3-2026-report',
    sourceTitle: 'Amazon.com announces third quarter results',
    sourceCitation: 'About Amazon · 2026 年第三季度财报新闻稿，Andy Jassy 直接引语（2026-10-29）',
    domainTag: '工业制造与物流',
    summary: '贾西把亚马逊零售份额增长及利润率改善归因于商品选择更丰富、配送更快。这是他对公司经营表现的解释。',
    evidenceQuote: 'Our broader selection and speedier delivery are helping us capture more retail market segment share with improving margins',
    evidenceTranslation: '更广的商品选择和更快的配送正帮助我们获得更多零售市场份额，同时改善利润率。',
  },
  {
    leaderName: 'Satya Nadella',
    publishedAt: '2026-10-28',
    platform: 'news',
    sourceUrl: 'https://www.microsoft.com/en-us/investor/earnings/fy-2027-q1/press-release-webcast',
    sourceTitle: 'Microsoft FY27 Q1 Earnings — Press Release & Webcast',
    sourceCitation: '微软投资者关系 · FY27 Q1 财报新闻稿，纳德拉直接引语（2026-10-28）',
    domainTag: '软件',
    summary: '纳德拉把微软企业 AI 的卖点归纳为能力、选择权、控制权和成本效率；他在同段发言中强调客户应能构建并掌控自己的 AI。这是微软的产品主张，并非独立成效评估。',
    evidenceQuote: 'We are delivering greater capability, choice, control, and cost efficiency for customers across our entire stack',
    evidenceTranslation: '我们在整个技术栈上为客户提供更强的能力、更多选择、更大控制权和更高成本效率。',
  },
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2026-08-05',
    platform: 'news',
    sourceUrl: 'https://blog.google/company-news/inside-google/message-ceo/next-chapter-ai-momentum/',
    sourceTitle: 'The next chapter of our AI momentum',
    sourceCitation: 'Google 官方博客 · Hassabis 本人署名的员工信段落（2026-08-05）',
    domainTag: 'AI与世界模型',
    summary: '哈萨比斯在公开的员工信里表示，他个人认为通用人工智能已临近，也强调接下来的行动需要各方共同做对。他没有在这段话里给出到达年份。',
    evidenceQuote: 'I’ve been working towards AGI my whole life and now, like many of you, I feel it is close at hand.',
    evidenceTranslation: '我一生都在努力实现 AGI；现在，和你们当中的许多人一样，我感觉它已近在眼前。',
  },
];

export async function syncVerifiedViewpointsDec2026(): Promise<number> {
  return db.transaction(async tx => {
    await tx.execute(sourceIngestionLock);
    const [applied] = await tx.select({ key: systemSettings.key }).from(systemSettings)
      .where(eq(systemSettings.key, REVISION)).limit(1);
    if (applied) return 0;

    const people = await tx.select({ id: leaders.id, name: leaders.name }).from(leaders)
      .where(inArray(leaders.name, VERIFIED_VIEWPOINTS_DEC_2026.map(item => item.leaderName)));
    if (!people.length) return 0;
    const leaderByName = new Map(people.map(row => [row.name, row.id]));
    const existing = await tx.select({
      leaderId: atomicViewpoints.leaderId,
      evidenceQuote: atomicViewpoints.evidenceQuote,
      originalQuoteFingerprint: atomicViewpoints.originalQuoteFingerprint,
      sourceUrl: rawContents.sourceUrl,
    }).from(atomicViewpoints).leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(inArray(atomicViewpoints.leaderId, people.map(person => person.id)));
    const quoteKeys = existingSeedQuoteKeys(existing);
    const sourceKeys = new Set(existing.flatMap(row => row.sourceUrl ? [JSON.stringify([row.leaderId, sourceKey(row.sourceUrl)])] : []));

    let inserted = 0;
    for (const item of VERIFIED_VIEWPOINTS_DEC_2026) {
      const leaderId = leaderByName.get(item.leaderName);
      if (!leaderId) continue;
      if (quoteKeys.has(seedQuoteKey(leaderId, item.evidenceQuote)) || sourceKeys.has(JSON.stringify([leaderId, sourceKey(item.sourceUrl)]))) continue;
      const publishedAt = new Date(`${item.publishedAt}T00:00:00Z`);
      const [raw] = await tx.insert(rawContents).values({
        leaderId, publishedAt, platform: item.platform, sourceUrl: item.sourceUrl,
        title: item.sourceTitle, rawText: `${item.sourceCitation}\n\n${item.evidenceQuote}`, status: 'processed',
      }).onConflictDoNothing({ target: rawContents.sourceUrl }).returning({ id: rawContents.id });
      // An existing archive may have been edited or withdrawn; do not replace it or attach a new claim to it.
      if (!raw) continue;
      await tx.insert(atomicViewpoints).values({
        leaderId, rawContentId: raw.id, publishedAt, sourceDateVerified: true, dateDetails: { kind: 'published' },
        sourceCitation: item.sourceCitation, summary: item.summary, evidenceQuote: item.evidenceQuote,
        evidenceTranslation: item.evidenceTranslation, domainTag: item.domainTag,
        viewpointType: 'judgment', timeHorizon: 'none', targetYear: null,
      });
      inserted++;
    }
    await tx.insert(systemSettings).values({ key: REVISION, value: 'applied' });
    return inserted;
  });
}

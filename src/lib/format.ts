import { describeViewpointDates } from './viewpointDates.ts';
import type {
  BridgeStage,
  NotebookItemRecord,
  NotebookItemType,
  PlatformType,
  ResearchNotebookRecord,
  TimeHorizon,
  VerificationStatus,
  ViewpointRecord,
  ViewpointType,
} from '../types/research.ts';
import { manualPublicSourceUrl, publicEvidenceUrl, sourceLinkLabel } from './sourceEvidence.ts';
import { publicationDate } from './publicationWindow.ts';
import { forecastProgress, forecastTarget, settledForecastOutcome } from './forecastTimeline.ts';

export const VIEWPOINT_TYPE_LABELS: Record<ViewpointType, string> = {
  prediction: '趋势预测',
  value: '底层价值观',
  judgment: '现状判断',
};

export const HORIZON_LABELS: Record<TimeHorizon, string> = {
  '1m': '未来 1 个月',
  '3m': '未来 3 个月',
  '6m': '未来 6 个月',
  '9m': '未来 9 个月',
  '12m': '未来 12 个月',
  '1y': '未来 1 年',
  '3y': '未来 3 年',
  '5y': '未来 5 年',
  '10y': '未来 10 年',
  none: '无特定年限',
};

export function hasReviewEvidence(v: Pick<ViewpointRecord, 'verificationNote' | 'verificationEvidenceUrl'>) {
  return Boolean(v.verificationNote?.trim() && publicEvidenceUrl(v.verificationEvidenceUrl));
}

export function predictionReviewStatus(v: ViewpointRecord, today = new Date()) {
  if (v.viewpointType !== 'prediction') return null;
  const asOf = publicationDate(today);
  const waitingTone = 'text-amber-800 dark:text-amber-300';
  if (!v.sourceDateVerified || !manualPublicSourceUrl(v.source?.sourceUrl)) {
    return { label: '原话或发言日待核', tone: waitingTone, due: false };
  }
  const target = forecastTarget(v);
  const review = forecastProgress(v, asOf);
  if (!target && !review) return { label: '期限未明确', tone: VERIFICATION_TEXT_COLORS.pending, due: false };
  const settled = settledForecastOutcome(review?.label);
  const due = Boolean(target && target.endsOn < asOf && !settled);
  if (review) {
    return {
      label: settled ? review.label : `${due ? '已到期 · ' : ''}已有进展，结果待核`,
      tone: settled ? VERIFICATION_TEXT_COLORS[settled] : waitingTone,
      due,
    };
  }
  return due
    ? { label: '已到期 · 结果待核', tone: waitingTone, due: true }
    : { label: '结果待核', tone: VERIFICATION_TEXT_COLORS.pending, due: false };
}

export function isReviewDue(v: ViewpointRecord, today = new Date()) {
  return predictionReviewStatus(v, today)?.due ?? false;
}

export const PLATFORM_LABELS: Record<PlatformType, string> = {
  youtube: 'YouTube 访谈',
  podcast: '播客逐字稿',
  interview: '媒体访谈与现场报道',
  filing: '财报与监管披露',
  x: 'X 帖子',
  social: '公开社交媒体',
  paper: '学术论文 / arXiv',
  news: '报道、公告与公开文章',
  manual: '手动投喂',
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  pending: '尚无复盘结果',
  fulfilled: '已兑现',
  partially_met: '部分兑现',
  delayed: '进度延期',
  falsified: '已证伪',
};

export type ForecastResearchPreview = { status: VerificationStatus; note: string; evidenceUrl: string | null };
export type ForecastResearchNotice = { tone: 'error' | 'info'; message: string; sourceUrl?: string };

const EN_RESEARCH_OUTCOMES: Record<Exclude<VerificationStatus, 'pending'>, string> = {
  fulfilled: 'Fulfilled', partially_met: 'Partially met', delayed: 'Delayed', falsified: 'Disproven',
};

export function forecastResearchNotice(preview: ForecastResearchPreview, lang: 'zh' | 'en' = 'zh'): ForecastResearchNotice {
  const sourceUrl = manualPublicSourceUrl(preview.evidenceUrl)?.href;
  const { status } = preview;
  const summary = lang === 'en'
    ? sourceUrl && status !== 'pending'
      ? `AI evidence lead · Suggested outcome: ${EN_RESEARCH_OUTCOMES[status]}. Not human-reviewed or counted on the leaderboard.`
      : 'AI evidence lead · Not enough verifiable evidence.'
    : sourceUrl && status !== 'pending'
      ? `AI 检索线索 · 建议为「${VERIFICATION_LABELS[status]}」，未经人工确认、不计入信用榜。`
      : 'AI 检索线索 · 暂无足够可核对的证据。';
  const note = preview.note.trim();
  return { tone: 'info', message: note ? `${summary} ${note}` : summary, sourceUrl };
}

export const VERIFICATION_TEXT_COLORS: Record<VerificationStatus, string> = {
  pending: 'text-slate-500 dark:text-slate-400',
  fulfilled: 'text-emerald-700 dark:text-emerald-400',
  partially_met: 'text-blue-700 dark:text-blue-400',
  delayed: 'text-amber-700 dark:text-amber-400',
  falsified: 'text-red-700 dark:text-red-400',
};

export const BRIDGE_STAGE_LABELS: Record<BridgeStage, string> = {
  theoretical: '学术理论突破',
  prototype: '实验室原型验证',
  early_capex: '早期资本开支与试点',
  mass_deployment: '产业规模商用',
};

export const NOTEBOOK_ITEM_LABELS: Record<NotebookItemType, string> = {
  viewpoint: '来源摘录 / 论文',
  roundtable: '圆桌会诊纪要',
  chat: '大佬对话摘录',
  bridge: '科研→产业追踪',
  custom_note: '独立研判笔记',
};

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return publicationDate(d);
}

export function formatTimestampSec(sec: number | null | undefined): string | null {
  if (sec === null || sec === undefined || sec < 0) return null;
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = Math.floor(sec % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function extractYouTubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.replace('/', '').trim() || null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return v;
      const embedMatch = parsed.pathname.match(/\/embed\/([^/?]+)/);
      if (embedMatch) return embedMatch[1];
    }
  } catch {
    return null;
  }
  return null;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

// A readable source and verified publication date do not prove verbatim attribution.
// Label clear cases of indirect speech; all other news text is still just a reporting excerpt.
const REPORTED_LEAD = /^(?:he|she|they|[A-Z][\p{L}.'’-]+(?:\s+[A-Z][\p{L}.'’-]+){0,3})\s+(?:said|says|stated|noted|added|argued|explained|wrote)\b[\s,:—-]*/u;
const REPORTED_LEAD_ZH = /^(?:他|她|其|[\p{Script=Han}·]{2,12})(?:表示|指出|称|认为|写道|提到)[\s，：,:]*/u;

export function viewpointExcerptLabel(vp: Pick<ViewpointRecord, 'sourceDateVerified' | 'evidenceQuote' | 'source'>) {
  if (!vp.sourceDateVerified) return '历史记录引文（待核）';
  if (vp.source?.platform !== 'news') return '来源摘录';
  const text = vp.evidenceQuote.trim();
  const lead = REPORTED_LEAD.exec(text) ?? REPORTED_LEAD_ZH.exec(text);
  const rest = lead && text.slice(lead[0].length);
  return rest && !/^["'“‘「『]/u.test(rest) ? '媒体转述' : '报道摘录（未核实为本人原话）';
}

export function formatMarkdownCitation(vp: ViewpointRecord): string {
  const dates = describeViewpointDates(vp.sourcePublishedDate, vp.sourceDateVerified ? vp.dateDetails : null, vp.conferenceAgenda);
  const dateParts = dates.map(({ label, date, sourceUrl }) => {
    const link = publicEvidenceUrl(sourceUrl);
    return `${label} ${link ? `[${date}](${link.href})` : date}`;
  });
  if (!vp.sourcePublishedDate) dateParts.push('来源日期待核');
  if (!vp.sourceDateVerified) dateParts.push('引文待核');
  const dateStr = dateParts.join(' · ');
  const sourceLabel = sourceLinkLabel(vp.source?.sourceUrl, vp.sourceDateVerified);
  const target = forecastTarget(vp);
  const targetStr = target ? ` | 目标时间 ${target.label}` : '';
  const ts = formatTimestampSec(vp.videoTimestampSec);
  const citationText = vp.sourceCitation || vp.source?.title || (vp.source ? PLATFORM_LABELS[vp.source.platform] : '');
  const url = publicEvidenceUrl(vp.source?.sourceUrl);
  if (url && extractYouTubeVideoId(url.href) && vp.videoTimestampSec != null) {
    url.searchParams.set('t', String(vp.videoTimestampSec));
  }
  const sourceLine = url
    ? `- **${sourceLabel}**: [${citationText}](${url.href})${ts ? ` (${ts})` : ''}`
    : citationText ? `- **来源记录**: ${citationText}` : '';
  const premiseLine = vp.reasoningPremise ? `- **推演前提**: ${vp.reasoningPremise}` : '';

  return [
    `> **${vp.leader.name}${vp.leader.nameCn ? ` (${vp.leader.nameCn})` : ''}** · ${vp.leader.company} ${vp.leader.title}`,
    `> **核心观点**: ${vp.summary}`,
    `> **${viewpointExcerptLabel(vp)}**: ${vp.evidenceQuote}`,
    vp.evidenceTranslation && vp.evidenceTranslation !== vp.evidenceQuote
      ? `> **中文参考译文**: ${vp.evidenceTranslation}`
      : '',
    '',
    `- **维度**: ${vp.domainTag} · ${VIEWPOINT_TYPE_LABELS[vp.viewpointType]}${targetStr} · ${dateStr}`,
    premiseLine,
    sourceLine,
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatPkMarkdown(params: {
  domainLabel: string;
  leaderAName: string;
  leaderBName: string;
  viewpointsA: ViewpointRecord[];
  viewpointsB: ViewpointRecord[];
}): string {
  const renderList = (vps: ViewpointRecord[]) =>
    vps.length === 0
      ? '- 暂无该赛道入库观点'
      : vps
          .map(
            (v) => {
              const target = forecastTarget(v);
              return `- **${target ? `[${target.label}] ` : ''}${v.summary}**\n  - 推演前提：${v.reasoningPremise ?? '无'}\n  - ${viewpointExcerptLabel(v)}：${v.evidenceQuote}（${v.sourceDateVerified ? formatDateShort(v.publishedAt) : '刊期与引文待核'}）`;
            },
          )
          .join('\n');

  return [
    `# 双人观点 PK：${params.leaderAName} vs. ${params.leaderBName}`,
    `赛道维度：${params.domainLabel}`,
    '',
    `## ${params.leaderAName}`,
    renderList(params.viewpointsA),
    '',
    `## ${params.leaderBName}`,
    renderList(params.viewpointsB),
  ].join('\n');
}

export function formatNotebookItemExcerpt({ itemType, excerpt, viewpoint }: NotebookItemRecord): string {
  if (itemType !== 'viewpoint' || !viewpoint?.evidenceQuote) return excerpt;
  // Recognize only the exact suffix formerly generated by the feed and drawer.
  // Do not rewrite custom excerpts, personal notes, or the saved original.
  for (const label of ['原声证据', '原始文案']) {
    const suffix = `\n${label}：“${viewpoint.evidenceQuote}”`;
    if (excerpt.endsWith(suffix)) {
      return `${excerpt.slice(0, -suffix.length)}\n${viewpointExcerptLabel(viewpoint)}：${viewpoint.evidenceQuote}`;
    }
  }
  return excerpt;
}

export function formatNotebookMarkdown(notebook: ResearchNotebookRecord): string {
  const lines: string[] = [
    `# ${notebook.title}`,
    `赛道维度：${notebook.domainTag} · 更新日期：${formatDateShort(notebook.updatedAt)}`,
    '',
  ];
  if (notebook.thesisSummary?.trim()) {
    lines.push('## 核心投资/研究假设', notebook.thesisSummary.trim(), '');
  }
  lines.push(`## 归档证据与推演记录（共 ${notebook.items.length} 条）`, '');

  notebook.items.forEach((item, idx) => {
    lines.push(`### ${String(idx + 1).padStart(2, '0')}. [${NOTEBOOK_ITEM_LABELS[item.itemType]}] ${item.title}`);
    if (item.itemType === 'chat' || item.itemType === 'roundtable') {
      lines.push('', '> AI 推演 · 非本人言论');
    }
    lines.push('', formatNotebookItemExcerpt(item));
    if (item.viewpoint) {
      const { viewpoint } = item;
      const date = viewpoint.sourceDateVerified ? formatDateShort(viewpoint.publishedAt) : '刊期与引文待核';
      lines.push('', `> ${viewpointExcerptLabel(viewpoint)}（${viewpoint.leader.name} · ${date}）：${viewpoint.evidenceQuote}`);
      if (viewpoint.source?.sourceUrl) {
        lines.push(`> 来源链接：${viewpoint.source.sourceUrl}`);
      }
    }
    if (item.personalNote?.trim()) {
      lines.push('', `**我的独立判断笔记**：${item.personalNote.trim()}`);
    }
    lines.push('');
  });

  return lines.join('\n');
}

export function formatNotebookMemo(notebook: ResearchNotebookRecord): string {
  const predictions = notebook.items.filter(item => item.viewpoint?.viewpointType === 'prediction');
  const judgments = notebook.items.filter(item => item.itemType === 'viewpoint' && item.viewpoint?.viewpointType !== 'prediction');
  const aiAnalyses = notebook.items.filter(item => item.itemType === 'chat' || item.itemType === 'roundtable');
  const customNotes = notebook.items.filter(item => item.itemType === 'custom_note' || item.itemType === 'bridge');
  const leaderNames = [...new Set(notebook.items.map(i => i.viewpoint?.leader.nameCn || i.viewpoint?.leader.name).filter(Boolean))];

  const lines: string[] = [
    `# 投研备忘录（Memo）：${notebook.title}`,
    `> 赛道：${notebook.domainTag} ｜ 归档素材：${notebook.items.length} 条 ｜ 涉及人物：${leaderNames.join('、') || '多方综合'} ｜ 更新：${formatDateShort(notebook.updatedAt)}`,
    '',
    '## 一、核心研究假设（Thesis）',
    notebook.thesisSummary?.trim() || '（待补充核心研究假设）',
    '',
  ];

  if (predictions.length > 0) {
    lines.push(`## 二、关键预测与时间刻度（${predictions.length} 条）`, '');
    predictions.forEach((item, idx) => {
      const vp = item.viewpoint!;
      const name = vp.leader.nameCn || vp.leader.name;
      const horizon = vp.targetYear ? `${vp.targetYear}年` : vp.timeHorizon !== 'none' ? vp.timeHorizon : '待定';
      const date = vp.sourceDateVerified ? formatDateShort(vp.publishedAt) : '待核日期';
      lines.push(`${idx + 1}. **${name}**（目标期：${horizon}，${date}）：${vp.summary} [^${idx + 1}]`);
      if (item.personalNote?.trim()) lines.push(`   - 研判附注：${item.personalNote.trim()}`);
    });
    lines.push('');
  }

  if (judgments.length > 0) {
    lines.push(`## 三、核心判断与原声论据（${judgments.length} 条）`, '');
    judgments.forEach((item) => {
      const vp = item.viewpoint;
      const speaker = vp ? (vp.leader.nameCn || vp.leader.name) : item.title;
      const date = vp ? (vp.sourceDateVerified ? formatDateShort(vp.publishedAt) : '待核日期') : '';
      lines.push(`- **${speaker}**${date ? `（${date}）` : ''}：${vp?.summary ?? item.title}`);
      if (vp?.evidenceQuote) lines.push(`  > 「${vp.evidenceQuote}」`);
      if (item.personalNote?.trim()) lines.push(`  - 研判附注：${item.personalNote.trim()}`);
    });
    lines.push('');
  }

  if (aiAnalyses.length > 0 || customNotes.length > 0) {
    lines.push('## 四、推演纪要与独立笔记', '');
    [...customNotes, ...aiAnalyses].forEach(item => {
      const tag = item.itemType === 'chat' || item.itemType === 'roundtable' ? 'AI 推演 · 非本人言论' : NOTEBOOK_ITEM_LABELS[item.itemType];
      lines.push(`- **[${tag}] ${item.title}**：${item.excerpt.replace(/\s+/g, ' ').slice(0, 220)}`);
      if (item.personalNote?.trim()) lines.push(`  - 研判附注：${item.personalNote.trim()}`);
    });
    lines.push('');
  }

  const cited = notebook.items.filter(i => i.viewpoint?.source?.sourceUrl);
  if (cited.length > 0) {
    lines.push('---', '## 附：原声溯源脚标', '');
    cited.forEach((item, idx) => {
      const vp = item.viewpoint!;
      lines.push(`[^${idx + 1}] ${vp.leader.name} (${formatDateShort(vp.publishedAt)}): ${vp.source?.sourceUrl}`);
    });
  }

  return lines.join('\n');
}

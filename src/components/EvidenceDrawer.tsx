import { currentForecastAsOf, forecastProgress, forecastTarget } from '../lib/forecastTimeline.ts';
import { ViewpointDates } from './ViewpointDates.tsx';
import { ViewpointEvidenceStatus } from './ViewpointEvidenceStatus.tsx';
import { publicEvidenceUrl, sourceLinkLabel } from '../lib/sourceEvidence.ts';
import { WorkspaceDialog } from './WorkspaceDialog.tsx';
import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Loader2,
  MessageSquare,
  Play,
  Quote,
  RotateCcw,
  Scale,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import type { ViewpointRecord } from '../types/research.ts';
import {
  extractYouTubeVideoId,
  formatDateShort,
  formatMarkdownCitation,
  formatTimestampSec,
  getYouTubeThumbnailUrl,
  PLATFORM_LABELS,
  VIEWPOINT_TYPE_LABELS,
  viewpointExcerptLabel,
} from '../lib/format.ts';
import { apiGet, apiPatch } from '../lib/api.ts';
import { compressScreenshotFile } from '../lib/imageUpload.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { localizeDomain, useLanguage } from '../context/LanguageContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import { LeaderAvatar } from './LeaderAvatar.tsx';

interface EvidenceDrawerProps {
  viewpoint: ViewpointRecord | null;
  onClose: () => void;
  onOpenLeader: (leaderId: string) => void;
  onStartPk: (leaderId: string, domainTag: string) => void;
  onChatWithLeader: (leaderId: string, initialPrompt?: string) => void;
  onViewpointUpdated?: (updated: ViewpointRecord) => void;
  onPrev?: () => void;
  onNext?: () => void;
  positionLabel?: string;
}

export function EvidenceDrawer({
  viewpoint,
  onClose,
  onOpenLeader,
  onStartPk,
  onChatWithLeader,
  onViewpointUpdated,
  onPrev,
  onNext,
  positionLabel,
}: EvidenceDrawerProps) {
  const { isAdmin } = useAuth();
  const { lang } = useLanguage();
  const { openSaveToNotebook } = useResearchWorkspace();
  const [copied, setCopied] = useState(false);
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [mediaMode, setMediaMode] = useState<'snapshot' | 'video'>('snapshot');
  const markRef = useRef<HTMLElement | null>(null);

  // Inline video screenshot upload / URL persistence state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [savingShot, setSavingShot] = useState(false);
  const [shotError, setShotError] = useState<string | null>(null);
  const [shotNotice, setShotNotice] = useState<string | null>(null);
  const [showUrlEditor, setShowUrlEditor] = useState(false);
  const [shotUrlInput, setShotUrlInput] = useState('');

  const [rawContext, setRawContext] = useState<{ key: string; text?: string; failed?: boolean; changed?: boolean } | null>(null);
  const [rawRetry, setRawRetry] = useState(0);
  const sourceId = viewpoint?.source?.id;
  const sourceUrl = viewpoint?.source?.sourceUrl;
  const contextUrl = viewpoint?.id && viewpoint.source && !viewpoint.source.rawText?.trim()
    ? `/api/viewpoints/${encodeURIComponent(viewpoint.id)}` : null;
  const contextKey = contextUrl ? JSON.stringify([contextUrl, sourceId, sourceUrl]) : null;
  const currentContext = rawContext?.key === contextKey ? rawContext : null;
  const loadingRawText = Boolean(contextKey && !currentContext);

  useEffect(() => {
    setCopied(false);
    setCopiedQuote(false);
    setCopiedLink(false);
    setIframeKey((k) => k + 1);
    setShotError(null);
    setShotNotice(null);
    setShowUrlEditor(false);
    setShotUrlInput('');
    setMediaMode('snapshot');
  }, [viewpoint?.id]);

  useEffect(() => {
    if (!viewpoint || (!onPrev && !onNext)) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === 'ArrowLeft' && onPrev) {
        event.preventDefault();
        onPrev();
      } else if (event.key === 'ArrowRight' && onNext) {
        event.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewpoint, onPrev, onNext]);

  // Lazily fetch the source context for records coming from a lean list response.
  useEffect(() => {
    setRawContext(null);
    if (!contextUrl || !contextKey) return;
    let cancelled = false;
    apiGet<{ viewpoint: ViewpointRecord }>(contextUrl)
      .then(({ viewpoint: loaded }) => {
        if (cancelled) return;
        const source = loaded?.source;
        if (!loaded || !source || source.id !== sourceId || source.sourceUrl !== sourceUrl) {
          setRawContext({ key: contextKey, changed: true });
          return;
        }
        setRawContext({ key: contextKey, text: source.rawText?.trim() ?? '' });
      })
      .catch(() => {
        if (!cancelled) setRawContext({ key: contextKey, failed: true });
      });
    return () => { cancelled = true; };
  }, [contextUrl, contextKey, sourceId, sourceUrl, rawRetry]);

  if (!viewpoint) return null;

  const effectiveRawText = viewpoint.source?.rawText?.trim() || currentContext?.text || '';

  const predictionTarget = forecastTarget(viewpoint);
  const progress = forecastProgress(viewpoint, currentForecastAsOf());
  const videoId =
    viewpoint.source?.platform === 'youtube'
      ? extractYouTubeVideoId(viewpoint.source.sourceUrl)
      : null;
  const startSec = viewpoint.videoTimestampSec ?? 0;
  const timestampLabel = formatTimestampSec(viewpoint.videoTimestampSec);
  const publicSource = publicEvidenceUrl(viewpoint.source?.sourceUrl);
  const linkLabel = sourceLinkLabel(viewpoint.source?.sourceUrl, viewpoint.sourceDateVerified);
  const excerptLabel = viewpointExcerptLabel(viewpoint);

  const resolvedScreenshotUrl =
    viewpoint.screenshotUrl || (videoId ? getYouTubeThumbnailUrl(videoId) : null);
  const isCustomSnapshot = Boolean(
    viewpoint.screenshotUrl &&
      (!videoId || viewpoint.screenshotUrl !== getYouTubeThumbnailUrl(videoId))
  );
  const verifiedCitation =
    viewpoint.sourceCitation ||
    viewpoint.source?.title ||
    (viewpoint.source ? PLATFORM_LABELS[viewpoint.source.platform] : null);

  const buildVideoExternalUrl = () => {
    if (!publicSource) return '';
    const url = new URL(publicSource.href);
    if (startSec > 0 && !url.searchParams.has('t')) url.searchParams.set('t', `${startSec}s`);
    return url.href;
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(formatMarkdownCitation(viewpoint));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleCopyExcerpt = async () => {
    try {
      const text = viewpoint.source?.platform === 'news' || !viewpoint.sourceDateVerified
        ? `${excerptLabel}：${viewpoint.evidenceQuote}` : viewpoint.evidenceQuote;
      await navigator.clipboard.writeText(text);
      setCopiedQuote(true);
      setTimeout(() => setCopiedQuote(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleCopyShareLink = async () => {
    try {
      const shareUrl = `${window.location.origin}/?viewpoint=${encodeURIComponent(viewpoint.id)}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const persistScreenshot = async (nextUrl: string | null, successLabel: string) => {
    if (!isAdmin) {
      setShotError('保存视频截图需要管理员权限（请在 /admin 独立管理端操作）。');
      return;
    }
    setSavingShot(true);
    setShotError(null);
    setShotNotice(null);
    try {
      const res = await apiPatch<{ viewpoint: ViewpointRecord }>(
        `/api/viewpoints/${viewpoint.id}`,
        { screenshotUrl: nextUrl }
      );
      onViewpointUpdated?.(res.viewpoint);
      setMediaMode('snapshot');
      setShowUrlEditor(false);
      setShotUrlInput('');
      setShotNotice(successLabel);
      setTimeout(() => setShotNotice(null), 2600);
    } catch (err) {
      setShotError(err instanceof Error ? err.message : '保存视频截图失败');
    } finally {
      setSavingShot(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isAdmin) {
      setShotError('上传并保存视频截图需要管理员权限（请在 /admin 独立管理端操作）。');
      return;
    }
    setSavingShot(true);
    setShotError(null);
    try {
      const compressedDataUrl = await compressScreenshotFile(file);
      await persistScreenshot(compressedDataUrl, '视频关键帧截图已持久化存档');
    } catch (err) {
      setShotError(err instanceof Error ? err.message : '处理截图文件失败');
      setSavingShot(false);
    }
  };

  const renderHighlightedRaw = (rawText: string, quote: string) => {
    const idx = quote ? rawText.toLowerCase().indexOf(quote.toLowerCase()) : -1;
    if (idx === -1) {
      return (
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
          {rawText}
        </p>
      );
    }
    const before = rawText.slice(0, idx);
    const match = rawText.slice(idx, idx + quote.length);
    const after = rawText.slice(idx + quote.length);
    return (
      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
        {before}
        <mark
          ref={markRef}
          className="bg-amber-200/70 dark:bg-amber-500/25 text-slate-900 dark:text-amber-100 rounded px-0.5 scroll-my-16"
        >
          {match}
        </mark>
        {after}
      </p>
    );
  };

  return (
    <WorkspaceDialog label="原声溯源抽屉" className="justify-end" onClose={onClose}>
      <div
        className="w-full max-w-xl h-full bg-white dark:bg-[#11141B] border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <LeaderAvatar
              initials={viewpoint.leader.avatarInitials}
              tone={viewpoint.leader.avatarTone}
              name={viewpoint.leader.name}
              avatarUrl={viewpoint.leader.avatarUrl}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onClose();
                    onOpenLeader(viewpoint.leader.id);
                  }}
                  className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:underline truncate"
                >
                  {viewpoint.leader.name}
                  {viewpoint.leader.nameCn ? ` · ${viewpoint.leader.nameCn}` : ''}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {viewpoint.leader.company} · {viewpoint.leader.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {(onPrev || onNext) && (
              <div className="flex items-center gap-0.5 mr-1">
                {positionLabel && (
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 mr-1">
                    {positionLabel}
                  </span>
                )}
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!onPrev}
                  aria-label="上一条观点"
                  title="上一条观点（←）"
                  className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!onNext}
                  aria-label="下一条观点"
                  title="下一条观点（→）"
                  className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              aria-label="关闭溯源抽屉"
              autoFocus
            >
              <span className="inline-flex items-center gap-1 text-xs"><X className="w-4 h-4" />关闭</span>
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Unboxed Metadata Row */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {localizeDomain(viewpoint.domainTag, lang)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{VIEWPOINT_TYPE_LABELS[viewpoint.viewpointType]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400 font-medium">
              {predictionTarget?.label ?? (viewpoint.viewpointType === 'prediction' ? '期限待确认' : '无明确期限')}
            </span>
            <span aria-hidden="true">·</span>
            <ViewpointDates viewpoint={viewpoint} showRecorded />
            <ViewpointEvidenceStatus viewpoint={viewpoint} />
          </div>

          {/* Summary & Reasoning Premise */}
          <section className="space-y-2.5">
            <h3 className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-50">
              {viewpoint.summary}
            </h3>
            {viewpoint.reasoningPremise && (
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <span className="font-medium text-slate-800 dark:text-slate-200">推演前提：</span>
                {viewpoint.reasoningPremise}
              </p>
            )}
          </section>

          {/* Objective Track Record Calibration Record */}
          {progress && (
            <section className="p-4 rounded-lg bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                结果复盘证据
              </h3>
              {progress.note && (
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {progress.note}
                </p>
              )}
              {(() => {
                const safeProgressUrl = publicEvidenceUrl(progress.url);
                if (!safeProgressUrl) return null;
                return (
                  <a
                    href={safeProgressUrl.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    查看事后公开佐证链接
                    <ExternalLink className="w-3 h-3" />
                  </a>
                );
              })()}
            </section>
          )}

          {/* Source excerpt and separated translation */}
          <section className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                <Quote className="w-3.5 h-3.5 shrink-0" />
                {excerptLabel}
              </span>
              <div className="flex items-center gap-3 shrink-0">
                {timestampLabel && (
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    时间锚点 {timestampLabel}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleCopyExcerpt}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  {copiedQuote ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedQuote ? '已复制摘录' : viewpoint.sourceDateVerified ? '复制摘录' : '复制待核引文'}
                </button>
              </div>
            </div>

            <blockquote className="text-sm leading-relaxed text-slate-900 dark:text-slate-100 font-medium select-text">
              {viewpoint.evidenceQuote}
            </blockquote>

            {viewpoint.evidenceTranslation &&
              viewpoint.evidenceTranslation.trim() !== viewpoint.evidenceQuote.trim() && (
                <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    中文参考译文
                  </p>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {viewpoint.evidenceTranslation}
                  </p>
                </div>
              )}

            {verifiedCitation && (
              <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-500 dark:text-slate-400 truncate">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    来源记录：
                  </span>
                  {verifiedCitation}
                </span>
                {publicSource && (
                  <a
                    href={videoId ? buildVideoExternalUrl() : publicSource.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 font-medium"
                  >
                    {linkLabel}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
            {!!viewpoint.relatedSources?.length && (
              <div className="border-t border-slate-200/80 pt-2.5 text-xs dark:border-slate-800">
                <p className="mb-1 font-medium text-slate-700 dark:text-slate-300">同一发言的其他出处</p>
                <ul className="space-y-1">
                  {viewpoint.relatedSources.map(source => {
                    const url = publicEvidenceUrl(source.url);
                    return url && (
                      <li key={source.url}>
                        <a href={url.href} target="_blank" rel="noopener noreferrer" className="break-words text-blue-700 hover:underline dark:text-blue-400">
                          {source.title || url.hostname}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? '已复制 Markdown 引用' : '复制 Markdown 引用'}
            </button>

            <button
              onClick={() =>
                openSaveToNotebook({
                  itemType: 'viewpoint',
                  viewpointId: viewpoint.id,
                  viewpoint,
                  title: `${viewpoint.leader.name}：${viewpoint.summary}`,
                  excerpt: `${viewpoint.summary}\n${excerptLabel}：${viewpoint.evidenceQuote}`,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              收藏到研报本
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
              {copiedLink ? '已复制链接' : '复制链接'}
            </button>

            <button
              onClick={() => {
                onClose();
                onChatWithLeader(
                  viewpoint.leader.id,
                  lang === 'en'
                    ? `Regarding your statement (${formatDateShort(viewpoint.publishedAt)}): "${viewpoint.summary}" — what are the key premises and latest updates behind this view?`
                    : `关于你在 ${formatDateShort(viewpoint.publishedAt)} 提到的「${viewpoint.summary}」，能结合你的思考框架展开讲讲背后的核心前提与最新进展吗？`
                );
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              与 TA 对话
            </button>

            <button
              onClick={() => {
                onClose();
                onStartPk(viewpoint.leader.id, viewpoint.domainTag);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Scale className="w-3.5 h-3.5" />
              以此大佬发起 PK
            </button>

            <button
              onClick={() => {
                onClose();
                onOpenLeader(viewpoint.leader.id);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <UserRound className="w-3.5 h-3.5" />
              进入大佬主页
            </button>
          </div>

          {/* Lower Zone: Verified Source Media (Video Keyframe Screenshot + Live Timestamped Video + Verbatim Transcript Context) */}
          <section className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  来源材料与证据存档
                </h4>
                {viewpoint.source && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    · {PLATFORM_LABELS[viewpoint.source.platform]}
                  </span>
                )}
              </div>

              {(videoId || resolvedScreenshotUrl) && (
                <div className="inline-flex items-center gap-1">
                  {videoId && (
                    <div className="inline-flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setMediaMode('snapshot')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                          mediaMode === 'snapshot'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <ImageIcon className="w-3 h-3" />
                        视频截图存档
                      </button>
                      <button
                        type="button"
                        onClick={() => setMediaMode('video')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                          mediaMode === 'video'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <Play className="w-3 h-3" />
                        在线播放原视频
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Video Keyframe Snapshot OR Embedded YouTube Player */}
            {(videoId || resolvedScreenshotUrl) && (
              <div className="space-y-2.5">
                {mediaMode === 'video' && videoId ? (
                  <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-black">
                    <iframe
                      key={`${videoId}-${startSec}-${iframeKey}`}
                      className="w-full h-full"
                      src={`https://www.youtube.com/embed/${videoId}?start=${startSec}&rel=0`}
                      title={viewpoint.source?.title || 'YouTube 访谈原声'}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : resolvedScreenshotUrl ? (
                  <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 group">
                    <img
                      src={resolvedScreenshotUrl}
                      alt={isCustomSnapshot ? '自定义视频截图' : '视频官方封面'}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] text-white/95">
                      <span className="truncate font-medium">
                        {isCustomSnapshot ? '已存档自定义视频截图' : '视频官方封面'}
                        {timestampLabel && isCustomSnapshot ? ` · ${timestampLabel}` : ''}
                      </span>
                      {videoId && (
                        <button
                          type="button"
                          onClick={() => setMediaMode('video')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/95 text-slate-900 hover:bg-white text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          {timestampLabel ? `从 ${timestampLabel} 播放` : '播放原视频'}
                        </button>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* Screenshot Archive Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-400 truncate max-w-[260px]">
                    {viewpoint.source?.title || '视频原始证据'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {isAdmin && (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleFileSelected}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={savingShot}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 font-medium whitespace-nowrap disabled:opacity-40"
                        >
                          {savingShot ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Upload className="w-3 h-3" />
                          )}
                          {isCustomSnapshot ? '更换截图' : '上传自定义截图'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowUrlEditor((v) => !v);
                            setShotUrlInput(viewpoint.screenshotUrl ?? '');
                            setShotError(null);
                          }}
                          className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                        >
                          <Camera className="w-3 h-3" />
                          截图链接
                        </button>

                        {isCustomSnapshot && videoId && (
                          <button
                            type="button"
                            disabled={savingShot}
                            onClick={() =>
                              void persistScreenshot(
                                getYouTubeThumbnailUrl(videoId),
                                '已恢复为官方视频封面'
                              )
                            }
                            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                            title="恢复官方视频封面"
                          >
                            <RotateCcw className="w-3 h-3" />
                            恢复默认帧
                          </button>
                        )}
                      </>
                    )}

                    {videoId && mediaMode === 'video' && timestampLabel && (
                      <button
                        type="button"
                        onClick={() => setIframeKey((k) => k + 1)}
                        className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline font-mono tabular-nums whitespace-nowrap"
                      >
                        <Play className="w-3 h-3" />
                        重播 {timestampLabel}
                      </button>
                    )}
                  </div>
                </div>

                {/* Optional Paste Screenshot URL Bar */}
                {showUrlEditor && (
                  <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center gap-2">
                    <input
                      type="url"
                      value={shotUrlInput}
                      onChange={(e) => setShotUrlInput(e.target.value)}
                      placeholder="粘贴视频关键帧图片 HTTPS 链接..."
                      className="flex-1 min-w-0 h-8 px-2.5 text-xs font-mono rounded bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      disabled={savingShot || !shotUrlInput.trim()}
                      onClick={() =>
                        void persistScreenshot(shotUrlInput.trim(), '截图链接已持久化保存')
                      }
                      className="px-3 h-8 text-xs font-medium rounded bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      保存
                    </button>
                  </div>
                )}

              </div>
            )}

            {shotNotice && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">{shotNotice}</p>
            )}

            {shotError && (
              <div className="flex items-center justify-between gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-md px-3 py-2">
                <span>{shotError}</span>
              </div>
            )}

            {/* Verified Source Card & Full Verbatim Raw Text Context (Always Visible for Both Video & Article/Paper) */}
            {viewpoint.source ? (
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {viewpoint.source.title || '来源材料'}
                    </p>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                      {publicSource ? publicSource.href : '手动补录材料'}
                    </p>
                  </div>
                  {publicSource && (
                    <a
                      href={videoId ? buildVideoExternalUrl() : publicSource.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      {videoId ? '打开视频' : `查看${linkLabel}`}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {viewpoint.sourceDateVerified ? '来源上下文或存档摘录' : '历史存档材料 · 原话或日期待核'}
                    </p>
                    {effectiveRawText &&
                      viewpoint.evidenceQuote &&
                      effectiveRawText.toLowerCase().includes(viewpoint.evidenceQuote.toLowerCase()) && (
                        <button
                          type="button"
                          onClick={() => markRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                          className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          定位原话
                        </button>
                      )}
                  </div>
                  {loadingRawText ? (
                    <div className="flex items-center gap-2 py-2 text-xs text-slate-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      正在加载原始上下文…
                    </div>
                  ) : effectiveRawText ? (
                    renderHighlightedRaw(effectiveRawText, viewpoint.evidenceQuote)
                  ) : (
                    <>
                      {currentContext?.changed ? (
                        <p role="status" className="mb-2 text-xs text-amber-800 dark:text-amber-300">信源已变更。以下为旧版摘录，请稍后从列表重新打开查看最新信源。</p>
                      ) : currentContext?.failed ? (
                        <div role="alert" className="mb-2 flex flex-wrap items-center gap-2 text-xs text-red-700 dark:text-red-400">
                          <span>原始上下文加载失败，以下为已存档摘录。</span>
                          <button type="button" className="font-semibold underline" onClick={() => setRawRetry(value => value + 1)}>重试</button>
                        </div>
                      ) : (
                        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">未收录原始上下文，仅提供已存档摘录。</p>
                      )}
                      <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {viewpoint.evidenceQuote}
                      </p>
                    </>
                  )}
                </div>

                {/* Allow admin attaching a visual evidence screenshot even on non-video sources */}
                {isAdmin && !videoId && !resolvedScreenshotUrl && (
                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      如需留存原文页面或演讲画面截图，可直接上传存档
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileSelected}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={savingShot}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline font-medium whitespace-nowrap shrink-0"
                    >
                      <Upload className="w-3 h-3" />
                      上传证据截图
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                该条目暂无绑定的外部原始语料记录。
              </p>
            )}
          </section>
        </div>
      </div>
    </WorkspaceDialog>
  );
}

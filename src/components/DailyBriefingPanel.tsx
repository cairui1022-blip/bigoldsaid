import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Loader2,
  Scale,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
} from 'lucide-react';
import { apiGet, apiPost, getCachedApiGet, invalidateApiCache } from '../lib/api.ts';
import { DOMAIN_TAGS, type BridgeStage } from '../lib/constants.ts';
import { currentForecastAsOf, forecastResearchInput } from '../lib/forecastTimeline.ts';
import { forecastResearchNotice, formatDateShort, type ForecastResearchNotice, type ForecastResearchPreview } from '../lib/format.ts';
import { matchesLeaderQuery } from '../lib/leaderSearch.ts';
import { beijingDayBounds, publicationDate } from '../lib/publicationWindow.ts';
import { localizeDomain, useLanguage } from '../context/LanguageContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import type {
  DailyBriefingAiSnapshot,
  DailyBriefingResponse,
  LeaderRecord,
  ViewpointRecord,
} from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';

interface DailyBriefingPanelProps {
  active: boolean;
  refreshVersion: number;
  leaders: LeaderRecord[];
  onOpenEvidenceById: (id: string, trigger: HTMLElement) => Promise<void>;
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
  onStartPkPair: (leaderAId: string, leaderBId: string, domainTag: string) => void;
  onShowRecordedDay: (date: string) => void;
}

type BriefingTab = 'overview' | 'calendar' | 'conflicts' | 'heat';

const READ_IDS_PREFIX = 'bigold_briefing_read_items_v2:';
const PANEL_EXPANDED_KEY = 'bigold_briefing_expanded_v1';
const UNREAD_PREVIEW_SIZE = 6;

const BRIDGE_STAGE_LABELS: Record<BridgeStage, string> = {
  theoretical: '理论突破',
  prototype: '工程原型',
  early_capex: '早期资本开支',
  mass_deployment: '规模化部署',
};

type ReadBriefingIds = Record<string, string>;

function loadReadIds(storageKey: string): ReadBriefingIds {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
    return Object.fromEntries(Object.entries(stored).filter(([, day]) => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)));
  } catch {
    return {};
  }
}

function BriefingCrawlStatus({ crawl, replay }: { crawl: DailyBriefingResponse['crawlSummary']; replay: boolean }) {
  const { t } = useLanguage();
  if (!crawl) return <span className="text-[11px] text-slate-500">{t('采集状态暂不可用', 'Crawl status unavailable')}</span>;
  const day = replay ? '当日' : '本日';
  const run = crawl.scheduledRun;
  let outcome: string;
  switch (run?.status) {
    case 'running': outcome = t(`${day}定时采集进行中`, 'Scheduled crawl in progress'); break;
    case 'failed': outcome = t(`${day}定时采集失败`, 'Scheduled crawl failed'); break;
    case 'interrupted': outcome = t(`${day}定时采集中断`, 'Scheduled crawl interrupted'); break;
    case 'completed':
      outcome = run.leadersFailed > 0
        ? t(`${day}定时采集部分失败（${run.leadersFailed} 位人物）`, `Scheduled crawl partially failed (${run.leadersFailed} people)`)
        : run.itemsPublished > 0
          ? t(`${day}定时采集完成，本轮发布 ${run.itemsPublished} 条`, `Scheduled crawl complete (${run.itemsPublished} published)`)
          : t(`${day}定时采集完成，本轮无新增`, 'Scheduled crawl complete (no new publications)');
      break;
    default: outcome = run
      ? t(`${day}定时采集状态未知`, 'Scheduled crawl status unknown')
      : t(`${day}没有定时采集记录`, 'No scheduled crawl recorded for this date');
  }
  const hour = String(crawl.scheduleHourUtc8).padStart(2, '0');
  const retry = crawl.retryState === 'in_progress' ? t('正在补跑', 'Retry in progress')
    : crawl.retryState === 'exhausted' ? t(`${day}补跑已结束，仍有采集未完成`, 'Retry finished with outstanding work')
    : crawl.retryState === 'eligible' && crawl.enabled && !replay
      ? t('可补跑，视采集服务可用性而定', 'Eligible for retry if the search service is available') : null;
  const total = crawl.scheduledPublishedTotal ?? run?.itemsPublished ?? 0;
  return (
    <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
      {!replay && <span>{crawl.enabled ? t(`每日 ${hour}:00 定时采集`, `Scheduled daily at ${hour}:00 UTC+8`) : t('定时采集已暂停', 'Scheduled crawl paused')}</span>}
      <span className={run?.status === 'failed' || run?.status === 'interrupted' || (run?.leadersFailed ?? 0) > 0 ? 'text-amber-700 dark:text-amber-400' : ''}>{outcome}</span>
      {retry && <span>{retry}</span>}
      {run && <span title={t('按任务启动的北京时间日期统计，包含补跑，不含手动任务', 'Grouped by Beijing start date; includes retries, excludes manual runs')}>{t(`${day}定时任务累计发布 ${total} 条`, `${total} published across scheduled attempts`)}</span>}
      {crawl.lastPublishedAt && (
        <span>{replay ? t('截至当日最近自动发布：', 'Last automatic publication as of this date: ') : t('全站最近自动发布：', 'Last automatic publication: ')}<time dateTime={crawl.lastPublishedAt}>{publicationDate(new Date(crawl.lastPublishedAt))}</time></span>
      )}
    </div>
  );
}

export function DailyBriefingPanel({
  active,
  refreshVersion,
  leaders,
  onOpenEvidenceById,
  onSelectEvidence,
  onOpenLeader,
  onStartPkPair,
  onShowRecordedDay,
}: DailyBriefingPanelProps) {
  const { lang, t } = useLanguage();
  const { user } = useAuth();
  const {
    followedLeaderIds,
    followedDomains,
    watchlistLoaded,
    watchlistError,
    toggleLeaderFollow,
    toggleDomainFollow,
  } = useResearchWorkspace();

  const [expanded, setExpanded] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(PANEL_EXPANDED_KEY);
      return saved === null ? !window.matchMedia('(max-width: 639px)').matches : saved === '1';
    } catch {
      return true;
    }
  });
  const [activeTab, setActiveTab] = useState<BriefingTab>('overview');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [expandedUnreadKey, setExpandedUnreadKey] = useState<string | null>(null);
  const [readReceipt, setReadReceipt] = useState<{ key: string; ids: ReadBriefingIds } | null>(null);
  const readKey = `${READ_IDS_PREFIX}${user ? `account:${user.uid}` : 'guest'}`;
  const readIds = useMemo(() => readReceipt?.key === readKey ? readReceipt.ids : loadReadIds(readKey), [readReceipt, readKey]);
  const [editingWatchlist, setEditingWatchlist] = useState(false);
  const [watchlistSearch, setWatchlistSearch] = useState('');

  const scopeKey = JSON.stringify([user?.uid, [...followedLeaderIds].sort(), [...followedDomains].sort()]);
  const briefingUrl = useMemo(() => {
    const params = new URLSearchParams({ scope: 'explicit' });
    if (selectedDate) params.set('date', selectedDate);
    else params.set('unread', 'recent');
    if (followedLeaderIds.length > 0) params.set('leaderIds', followedLeaderIds.join(','));
    if (followedDomains.length > 0) params.set('domains', followedDomains.join(','));
    return `/api/daily-briefing?${params}`;
  }, [selectedDate, followedLeaderIds, followedDomains]);
  const requestKey = JSON.stringify([scopeKey, briefingUrl]);
  const [loaded, setLoaded] = useState<{
    key: string; result?: DailyBriefingResponse; error?: string;
  } | null>(null);
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [retryVersion, setRetryVersion] = useState(0);
  const [aiRequest, setAiRequest] = useState<{
    key: string; pending: boolean; snapshot?: DailyBriefingAiSnapshot; error?: string;
  } | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifyFeedback, setVerifyFeedback] = useState<Record<string, ForecastResearchNotice>>({});

  const current = loaded?.key === requestKey ? loaded : null;
  const aiKey = current?.result && JSON.stringify([scopeKey, current.result.date]);
  const currentAi = aiRequest?.key === aiKey ? aiRequest : null;
  const unreadItems = current?.result?.newItems.filter(item => !Object.hasOwn(readIds, item.id)) ?? [];
  const data = current?.result
    ? { ...current.result, newItems: unreadItems, unreadCount: unreadItems.length, aiSnapshot: currentAi?.snapshot ?? current.result.aiSnapshot }
    : null;
  const error = current?.error;
  const hasUnread = !selectedDate && unreadItems.length > 0;
  const unreadExpanded = expandedUnreadKey === requestKey;
  const unreadNeedsExpansion = hasUnread && unreadItems.length > UNREAD_PREVIEW_SIZE;
  const canMarkRead = hasUnread && watchlistLoaded && activeTab === 'overview' && expanded && (!unreadNeedsExpansion || unreadExpanded);
  const aiGenerating = Boolean(aiRequest?.pending);
  const aiError = currentAi?.error;

  useEffect(() => {
    if (!active) return;
    let activeRequest = true;
    const accept = (result: DailyBriefingResponse) => {
      if (!activeRequest) return;
      setLoaded({ key: requestKey, result });
      setAvailableDates(result.availableDates);
    };
    const cached = getCachedApiGet<DailyBriefingResponse>(briefingUrl);
    if (cached) {
      accept(cached);
    } else {
      apiGet<DailyBriefingResponse>(briefingUrl).then(accept).catch((err) => {
        if (activeRequest) setLoaded({ key: requestKey, error: err instanceof Error ? err.message : '加载今日早报失败' });
      });
    }
    return () => { activeRequest = false; };
  }, [active, briefingUrl, requestKey, retryVersion, refreshVersion]);

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(PANEL_EXPANDED_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleMarkAllRead = () => {
    if (!data || !canMarkRead) return;
    const cutoff = publicationDate(new Date(beijingDayBounds(data.date).start.getTime() - 86_400_000));
    const previous = { ...loadReadIds(readKey), ...readIds };
    const ids = Object.fromEntries([
      ...Object.entries(previous).filter(([, day]) => day >= cutoff),
      ...data.newItems.map(item => [item.id, data.date]),
    ]);
    try {
      localStorage.setItem(readKey, JSON.stringify(ids));
    } catch {
      // The current session can still retain the receipt if storage is unavailable.
    }
    setReadReceipt({ key: readKey, ids });
  };

  const handleGenerateAiBriefing = async () => {
    if (!watchlistLoaded || !aiKey || !data || aiGenerating) return;
    const date = data.date;
    setAiRequest({ key: aiKey, pending: true, snapshot: currentAi?.snapshot });
    try {
      const res = await apiPost<{ snapshot: DailyBriefingAiSnapshot }>(
        '/api/daily-briefing/generate',
        { date, leaderIds: followedLeaderIds, domains: followedDomains }
      );
      if (res.snapshot.date !== date) throw new Error(t('所选日期的早报已变更，请重试。', 'The briefing date changed. Please try again.'));
      setAiRequest({ key: aiKey, pending: false, snapshot: res.snapshot });
    } catch (err) {
      setAiRequest({ key: aiKey, pending: false, snapshot: currentAi?.snapshot, error: err instanceof Error ? err.message : '生成 AI 早报失败，请稍后重试' });
    }
  };

  const handleInlineVerify = async (viewpointId: string) => {
    if (verifyingId) return;
    setVerifyingId(viewpointId);
    setVerifyFeedback((prev) => {
      const next = { ...prev };
      delete next[viewpointId];
      return next;
    });
    try {
      const { verification } = await apiPost<{ verification: ForecastResearchPreview }>(
        `/api/viewpoints/${encodeURIComponent(viewpointId)}/verify-outcome`, {}
      );
      setVerifyFeedback((prev) => ({ ...prev, [viewpointId]: forecastResearchNotice(verification, lang) }));
    } catch (err) {
      setVerifyFeedback((prev) => ({
        ...prev,
        [viewpointId]: { tone: 'error', message: err instanceof Error ? err.message : t('AI 检索失败', 'AI search failed') },
      }));
    } finally {
      setVerifyingId(null);
    }
  };

  const filteredWatchlistLeaders = useMemo(() => {
    const q = watchlistSearch.trim();
    if (!q) return leaders;
    return leaders.filter((l) => matchesLeaderQuery(l, q));
  }, [leaders, watchlistSearch]);

  const heatingCount = useMemo(
    () => (data?.domainHeat ?? []).filter((d) => d.status === 'heating').length,
    [data]
  );

  const hasWatchlist = followedLeaderIds.length > 0 || followedDomains.length > 0;
  const selectableDates = selectedDate && !availableDates.includes(selectedDate)
    ? [...availableDates, selectedDate].sort((a, b) => b.localeCompare(a)) : availableDates;

  return (
    <section
      aria-label={t('今日 3 分钟投研早报', 'Daily 3-Minute Research Briefing')}
      className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden"
    >
      {/* Top Bar: Title + Date Replay + Unread Action + Watchlist + Collapse */}
      <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            {t('今日 3 分钟早报', 'Daily Briefing')}
          </h2>

          {availableDates.length > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <select
                aria-label={t('选择早报日期', 'Select briefing date')}
                value={selectedDate || availableDates[0]}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedDate(next === availableDates[0] ? '' : next);
                }}
                className="h-7 px-2 text-xs font-mono tabular-nums rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {selectableDates.map((d) => (
                  <option key={d} value={d}>
                    {d === availableDates[0] ? `${d} (${t('今日', 'Today')})` : d}
                  </option>
                ))}
              </select>
              {data && <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{data.scopeSummary}</span>}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {data && Number.isFinite(data.recordedCount) && (
            <button
              type="button"
              onClick={() => onShowRecordedDay(data.date)}
              className="h-7 px-2 inline-flex items-center gap-1 rounded-md text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              {selectedDate
                ? t(`当日入库 ${data.recordedCount} 条`, `${data.recordedCount} added that day`)
                : t(`今日入库 ${data.recordedCount} 条`, `${data.recordedCount} added today`)}
              <ArrowRight aria-hidden="true" className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditingWatchlist((v) => !v)}
            className={`h-7 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              editingWatchlist || hasWatchlist
                ? 'border-amber-500/70 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11141B] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            {t('订阅配置', 'Watchlist')}
            {hasWatchlist && (
              <span className="font-mono tabular-nums">
                ({followedLeaderIds.length + followedDomains.length})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleExpanded}
            aria-expanded={expanded}
            className="h-7 px-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
          >
            {expanded ? (
              <>
                {t('收起', 'Hide')}
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                {t('展开早报', 'Expand')}
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Optional Inline Watchlist Editor */}
      {editingWatchlist && (
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/25 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(
                '勾选重点追踪的赛道与人物，首页早报与「仅看关注」将自动聚焦此范围：',
                'Select domains and leaders to focus your daily briefing and watchlist feed:'
              )}
            </p>
            <button
              type="button"
              onClick={() => setEditingWatchlist(false)}
              className="text-xs text-blue-700 dark:text-blue-400 hover:underline"
            >
              {t('完成', 'Done')}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DOMAIN_TAGS.map((tag) => {
              const selected = followedDomains.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={selected}
                  disabled={!watchlistLoaded}
                  onClick={() => void toggleDomainFollow(tag)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                    selected
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11141B] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {localizeDomain(tag, lang)}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="relative max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={watchlistSearch}
                onChange={(e) => setWatchlistSearch(e.target.value)}
                placeholder={t('搜索并关注人物（支持中文名/别名）…', 'Search leaders to follow...')}
                className="w-full h-8 pl-8 pr-2.5 text-xs rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {filteredWatchlistLeaders.slice(0, 36).map((l) => {
                const selected = followedLeaderIds.includes(l.id);
                return (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={!watchlistLoaded}
                    onClick={() => void toggleLeaderFollow(l.id)}
                    className={`px-2 py-1 inline-flex items-center gap-1 text-xs rounded-md border transition-colors ${
                      selected
                        ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {selected && <Star className="w-3 h-3 fill-amber-500 text-amber-500" />}
                    <span>{l.nameCn || l.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Collapsed Quiet Preview Bar */}
      {!expanded && data && (
        <div className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            <span className="truncate font-medium text-slate-800 dark:text-slate-200">
              {data.aiSnapshot?.headline ||
                data.recentHighlights[0]?.summary ||
                t('点击展开查看今日重点、到期预测与分歧雷达', 'Expand for daily highlights, deadlines, and conflicts')}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono tabular-nums shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              {t('30天到期', '30d due')} {data.forecastCalendar.upcoming30dTotal}
            </span>
            {data.forecastCalendar.overdueUnverifiedTotal > 0 && (
              <span className="text-amber-700 dark:text-amber-400">
                {t('待核验', 'Overdue')} {data.forecastCalendar.overdueUnverifiedTotal}
              </span>
            )}
            <span>
              {t('分歧', 'Conflicts')} {data.conflictRadar.length}
            </span>
          </div>
        </div>
      )}

      {/* Expanded 3-Minute Briefing Body */}
      {expanded && (
        <div>
          {error && (
            <div role="alert" className="px-5 py-3 flex flex-wrap items-center gap-3 text-xs text-red-700 dark:text-red-400 bg-red-50/70 dark:bg-red-950/30 border-b border-slate-200 dark:border-slate-800">
              <span>{error}</span>
              <button type="button" className="font-semibold underline" onClick={() => {
                invalidateApiCache(briefingUrl);
                setLoaded(null);
                setRetryVersion((value) => value + 1);
              }}>{t('重试', 'Retry')}</button>
            </div>
          )}

          {user && !watchlistLoaded && (
            <p role="status" className="px-5 py-2 text-xs text-slate-500 dark:text-slate-400">
              {watchlistError
                ? t('关注暂不可用，下方为非个性化或上一次加载的范围。', 'Watchlist unavailable. The briefing uses all topics or your last loaded scope.')
                : t('正在同步关注范围…', 'Syncing your watchlist…')}
            </p>
          )}
          {!current ? (
            <div className="p-5 space-y-3 animate-pulse">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-14 rounded bg-slate-100 dark:bg-slate-800/80" />
                ))}
              </div>
              <div className="h-24 rounded bg-slate-100 dark:bg-slate-800/80" />
            </div>
          ) : data ? (
            <>
              {/* 4-Column Flat KPI Strip — Clicking any KPI switches to its sub-tab */}
              <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  title={t('按北京时间，含所选日期', 'Beijing time, including the selected date')}
                  className={`px-5 py-3 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-900/40 ${
                    activeTab === 'overview' ? 'bg-slate-50/90 dark:bg-slate-900/50' : ''
                  }`}
                >
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('近 2 / 4 个自然日', 'Last 2 / 4 calendar days')}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                      {data.recent24hCount}
                    </span>
                    <span className="text-xs text-slate-400">/ {data.recent72hCount}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('calendar')}
                  className={`px-5 py-3 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-900/40 ${
                    activeTab === 'calendar' ? 'bg-slate-50/90 dark:bg-slate-900/50' : ''
                  }`}
                >
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('30 天内到期 / 逾期未核', 'Due 30d / Overdue')}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                      {data.forecastCalendar.upcoming30dTotal}
                    </span>
                    <span
                      className={`text-xs ${
                        data.forecastCalendar.overdueUnverifiedTotal > 0
                          ? 'text-amber-700 dark:text-amber-400 font-medium'
                          : 'text-slate-400'
                      }`}
                    >
                      / {data.forecastCalendar.overdueUnverifiedTotal} {t('待核验', 'due')}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('conflicts')}
                  className={`px-5 py-3 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-900/40 ${
                    activeTab === 'conflicts' ? 'bg-slate-50/90 dark:bg-slate-900/50' : ''
                  }`}
                >
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('同赛道分歧 / 跨年转向', 'Conflicts / Shifts')}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                      {data.conflictRadar.length}
                    </span>
                    <span className="text-xs text-slate-400">/ {data.stanceShifts.length}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('heat')}
                  className={`px-5 py-3 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-900/40 ${
                    activeTab === 'heat' ? 'bg-slate-50/90 dark:bg-slate-900/50' : ''
                  }`}
                >
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('升温赛道 / 商业化拐点', 'Heating / Bridges')}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                      {heatingCount}
                    </span>
                    <span className="text-xs text-slate-400">/ {data.bridgeAlerts.length}</span>
                  </div>
                </button>
              </div>

              {/* Segmented Sub-Tab Navigation */}
              <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div
                  className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-0.5"
                  role="tablist"
                >
                  {(
                    [
                      { id: 'overview', label: t('今日速览', 'Overview') },
                      {
                        id: 'calendar',
                        label: `${t('到期日历', 'Deadlines')} (${data.forecastCalendar.upcoming30dTotal + data.forecastCalendar.overdueUnverifiedTotal})`,
                      },
                      {
                        id: 'conflicts',
                        label: `${t('分歧与转向', 'Conflicts')} (${data.conflictRadar.length})`,
                      },
                      { id: 'heat', label: t('赛道热度', 'Domain Heat') },
                    ] as const
                  ).map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          selected
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {activeTab === 'overview' && data.aiAvailable && (
                  <button
                    type="button"
                    disabled={aiGenerating || !watchlistLoaded}
                    onClick={() => void handleGenerateAiBriefing()}
                    className="h-7 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11141B] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                  >
                    {aiGenerating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    )}
                    {data.aiSnapshot
                      ? t('刷新 AI 晨报', 'Refresh AI Brief')
                      : t('生成今日 AI 晨报', 'Generate AI Brief')}
                  </button>
                )}
              </div>

              {/* TAB 1: Overview (AI Morning Summary + Unread / Latest Highlights) */}
              {activeTab === 'overview' && (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {/* AI Executive Snapshot */}
                  {(data.aiSnapshot || aiError) && (
                    <div className="px-5 py-4 space-y-2.5 bg-slate-50/40 dark:bg-slate-900/20">
                      {aiError && (
                        <p className="text-xs text-red-700 dark:text-red-400">{aiError}</p>
                      )}
                      {data.aiSnapshot && (
                        <>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                              {data.aiSnapshot.headline}
                            </h3>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400">
                              {t('AI 晨报归档 · ', 'Archived · ')}
                              {data.aiSnapshot.date}
                            </span>
                          </div>
                          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                            {data.aiSnapshot.bullets.map((bullet, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="font-mono text-slate-400 shrink-0">
                                  0{idx + 1}
                                </span>
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>
                          {data.aiSnapshot.watchItem && (
                            <p className="pt-1 text-xs text-slate-600 dark:text-slate-400">
                              <span className="font-medium text-slate-900 dark:text-slate-200">
                                {t('今日最值得盯防：', 'Key Watch: ')}
                              </span>
                              {data.aiSnapshot.watchItem}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* Highlights published on the selected date or the previous Beijing calendar day */}
                  <div className="px-5 py-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {hasUnread
                          ? t(
                              `今日及昨日发布的未读观点（${data.newItems.length} 条）`,
                              `Unread statements published today or yesterday (${data.newItems.length})`
                            )
                          : t(
                              `所选日及前一日发布的公开观点（${data.recentHighlights.length} 条）`,
                              `Statements published on or the day before the selected date (${data.recentHighlights.length})`
                            )}
                        {selectedDate && (
                          <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">
                            {t('按原文日期回看，含后续补录', 'By original publication date, including later additions')}
                          </span>
                        )}
                      </span>
                    </div>
                    <BriefingCrawlStatus crawl={data.crawlSummary} replay={Boolean(selectedDate)} />

                    {(() => {
                      const displayItems = hasUnread ? data.newItems : data.recentHighlights;
                      if (displayItems.length === 0) {
                        return (
                          <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/30 px-4 py-4 text-xs text-slate-500 dark:text-slate-400">
                            {t(
                              `按北京时间，${data.date} 及前一日内，当前关注范围暂无新发布的公开观点。较早的补录内容可在下方「观点历史库」查看。`,
                              `No public statements were published on ${data.date} or the preceding date (Beijing time) in this scope. Earlier additions remain in the Viewpoint Archive below.`
                            )}
                          </div>
                        );
                      }
                      return (
                        <div id={hasUnread ? 'daily-briefing-unread-list' : undefined} className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                          {(hasUnread && unreadExpanded ? displayItems : displayItems.slice(0, UNREAD_PREVIEW_SIZE)).map((vp) => (
                            <div
                              key={vp.id}
                              className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                  <button
                                    type="button"
                                    onClick={() => onOpenLeader(vp.leader.id)}
                                    className="font-semibold text-slate-900 dark:text-slate-100 hover:underline"
                                  >
                                    {vp.leader.nameCn || vp.leader.name}
                                  </button>
                                  <span>{vp.leader.company}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{localizeDomain(vp.domainTag, lang)}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    {vp.sourcePublishedDate || formatDateShort(vp.publishedAt)}
                                  </span>
                                  {hasUnread && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-medium text-blue-700 dark:text-blue-400">
                                        {t('新', 'New')}
                                      </span>
                                    </>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onSelectEvidence(vp)}
                                  className="text-left text-xs sm:text-[13px] text-slate-800 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 leading-snug"
                                >
                                  {vp.summary}
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => onSelectEvidence(vp)}
                                className="text-[11px] text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 shrink-0 mt-1 whitespace-nowrap"
                              >
                                {t('溯源', 'Source')}
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                    {hasUnread && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {unreadNeedsExpansion && (
                          <button type="button" aria-controls="daily-briefing-unread-list" aria-expanded={unreadExpanded}
                            onClick={() => setExpandedUnreadKey(unreadExpanded ? null : requestKey)}
                            className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                            {unreadExpanded ? t('收起未读列表', 'Collapse unread list') : t(`展开全部 ${data.newItems.length} 条未读`, `Show all ${data.newItems.length} unread`)}
                          </button>
                        )}
                        {canMarkRead && (
                          <button type="button" onClick={handleMarkAllRead}
                            className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                            <CheckCheck aria-hidden="true" className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            {t('全部标为已读', 'Mark all shown as read')}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: Forecast Verification Calendar */}
              {activeTab === 'calendar' && (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {/* Overdue Unverified Alerts */}
                  {data.forecastCalendar.overdueUnverified.length > 0 && (
                    <div className="px-5 py-4 space-y-2.5 bg-amber-50/40 dark:bg-amber-950/15">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-amber-900 dark:text-amber-300">
                          {t(
                            `已过截止日待核验预测（${data.forecastCalendar.overdueUnverifiedTotal} 条）`,
                            `Overdue Unverified Predictions (${data.forecastCalendar.overdueUnverifiedTotal})`
                          )}
                        </span>
                        <span className="text-[11px] text-amber-800/80 dark:text-amber-400/80">
                          {t('可检索公开佐证线索，不会自动发布复盘', 'Search for public evidence without publishing a review')}
                        </span>
                      </div>

                      <div className="divide-y divide-amber-200/60 dark:divide-amber-900/40">
                        {data.forecastCalendar.overdueUnverified.map((item) => {
                          const isVerifying = verifyingId === item.viewpoint.id;
                          const canFindEvidence = Boolean(forecastResearchInput(item.viewpoint, currentForecastAsOf()));
                          const feedback = verifyFeedback[item.viewpoint.id];
                          return (
                            <div
                              key={item.viewpoint.id}
                              className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                                  <span className="font-mono tabular-nums font-semibold text-amber-800 dark:text-amber-300">
                                    {t(`逾期 ${Math.abs(item.daysRemaining)} 天`, `${Math.abs(item.daysRemaining)}d overdue`)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{item.endsOn}</span>
                                  <span aria-hidden="true">·</span>
                                  <button
                                    type="button"
                                    onClick={() => onOpenLeader(item.viewpoint.leader.id)}
                                    className="font-semibold text-slate-900 dark:text-slate-100 hover:underline"
                                  >
                                    {item.viewpoint.leader.nameCn || item.viewpoint.leader.name}
                                  </button>
                                  <span>{localizeDomain(item.viewpoint.domainTag, lang)}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onSelectEvidence(item.viewpoint)}
                                  className="text-left text-xs text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400"
                                >
                                  {item.viewpoint.summary}
                                </button>
                                {feedback && (
                                  <p role={feedback.tone === 'error' ? 'alert' : 'status'} className={`text-[11px] pt-0.5 ${
                                    feedback.tone === 'error' ? 'text-rose-700 dark:text-rose-300' : 'text-slate-600 dark:text-slate-300'
                                  }`}>
                                    {feedback.message}
                                    {feedback.sourceUrl && (
                                      <> <a href={feedback.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline dark:text-blue-400">{t('查看候选佐证', 'View candidate evidence')}</a></>
                                    )}
                                  </p>
                                )}
                              </div>

                              {canFindEvidence && (
                                <button
                                  type="button"
                                  disabled={verifyingId !== null}
                                  onClick={() => void handleInlineVerify(item.viewpoint.id)}
                                  className="h-7 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11141B] text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 shrink-0 self-start sm:self-center whitespace-nowrap"
                                >
                                  {isVerifying ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                  {isVerifying ? t('检索中…', 'Searching…') : t('AI 检索核验线索', 'Find evidence with AI')}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Upcoming 30-Day Deadlines */}
                  <div className="px-5 py-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                        {t(
                          `未来 30 天内到期预测（${data.forecastCalendar.upcoming30dTotal} 条）`,
                          `Expiring Within 30 Days (${data.forecastCalendar.upcoming30dTotal})`
                        )}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400">
                        {t('按截止日升序', 'Soonest first')}
                      </span>
                    </div>

                    {data.forecastCalendar.upcoming30d.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                        {t('当前关注范围内未来 30 天暂无到期预测。', 'No deadlines in the next 30 days.')}
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                        {data.forecastCalendar.upcoming30d.slice(0, 8).map((item) => (
                          <div
                            key={item.viewpoint.id}
                            className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                                <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                                  {item.daysRemaining === 0
                                    ? t('今日到期', 'Due today')
                                    : `D-${item.daysRemaining}`}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{item.endsOn}</span>
                                <span aria-hidden="true">·</span>
                                <button
                                  type="button"
                                  onClick={() => onOpenLeader(item.viewpoint.leader.id)}
                                  className="font-semibold text-slate-900 dark:text-slate-100 hover:underline"
                                >
                                  {item.viewpoint.leader.nameCn || item.viewpoint.leader.name}
                                </button>
                                <span>{localizeDomain(item.viewpoint.domainTag, lang)}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => onSelectEvidence(item.viewpoint)}
                                className="text-left text-xs text-slate-800 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400"
                              >
                                {item.viewpoint.summary}
                              </button>
                            </div>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0 whitespace-nowrap">
                              {item.targetLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Recently Verified Outcomes */}
                  {data.forecastCalendar.recentlyVerified.length > 0 && (
                    <div className="px-5 py-3.5 space-y-2 bg-slate-50/40 dark:bg-slate-900/20">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {t('近期已复盘兑现记录', 'Recently Verified Outcomes')}
                      </p>
                      <div className="space-y-1.5">
                        {data.forecastCalendar.recentlyVerified.slice(0, 3).map((item) => (
                          <div
                            key={item.viewpoint.id}
                            className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 flex flex-wrap items-baseline gap-x-2">
                              <span
                                className={`font-medium shrink-0 ${
                                  item.label === '已兑现'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : item.label === '已延期' || item.label === '已证伪'
                                      ? 'text-red-700 dark:text-red-400'
                                      : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {item.label}
                              </span>
                              <button
                                type="button"
                                onClick={() => onSelectEvidence(item.viewpoint)}
                                className="text-slate-800 dark:text-slate-200 hover:underline truncate"
                              >
                                {item.viewpoint.leader.nameCn || item.viewpoint.leader.name} ·{' '}
                                {item.viewpoint.summary}
                              </button>
                            </div>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                              {item.date}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Conflict Radar & Stance Shifts */}
              {activeTab === 'conflicts' && (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  <div className="px-5 py-4 space-y-3">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {t('同赛道大佬核心分歧雷达', 'Same-Domain Disagreement Radar')}
                    </p>
                    {data.conflictRadar.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('当前筛选范围内暂未检测到显著立场分歧。', 'No major disagreements detected in current scope.')}
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                        {data.conflictRadar.map((pair) => (
                          <div key={pair.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex flex-wrap items-center gap-x-2">
                                <span className="font-semibold text-slate-900 dark:text-slate-100">
                                  {localizeDomain(pair.domainTag, lang)}
                                </span>
                                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                                  ·
                                </span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  {pair.reason}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  onStartPkPair(
                                    pair.leaderA.leaderId,
                                    pair.leaderB.leaderId,
                                    pair.domainTag
                                  )
                                }
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                              >
                                <Scale className="w-3.5 h-3.5" />
                                {t('发起双人 PK', 'Compare PK')}
                              </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {[pair.leaderA, pair.leaderB].map((vp) => (
                                <div
                                  key={vp.id}
                                  className="p-3 rounded-md bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <button
                                      type="button"
                                      onClick={() => onOpenLeader(vp.leader.id)}
                                      className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 hover:underline"
                                    >
                                      <LeaderAvatar
                                        initials={vp.leader.avatarInitials}
                                        tone={vp.leader.avatarTone}
                                        name={vp.leader.name}
                                        avatarUrl={vp.leader.avatarUrl}
                                        size="xs"
                                      />
                                      <span>{vp.leader.nameCn || vp.leader.name}</span>
                                    </button>
                                    <span className="font-mono tabular-nums text-slate-400">
                                      {vp.targetYear ? `${vp.targetYear} · ` : ''}
                                      {vp.sourcePublishedDate || formatDateShort(vp.publishedAt)}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => onSelectEvidence(vp)}
                                    className="block text-left text-xs text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 leading-relaxed"
                                  >
                                    {vp.summary}
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Cross-Year Stance Shifts */}
                  {data.stanceShifts.length > 0 && (
                    <div className="px-5 py-4 space-y-2.5 bg-slate-50/40 dark:bg-slate-900/20">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {t('同一人物跨年口径变化', 'Cross-Year Stance Shifts')}
                      </p>
                      <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
                        {data.stanceShifts.map((shift) => (
                          <div key={`${shift.leaderId}-${shift.domainTag}`} className="py-2.5 first:pt-0 last:pb-0 space-y-1 text-xs">
                            <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <button
                                type="button"
                                onClick={() => onOpenLeader(shift.leaderId)}
                                className="font-semibold text-slate-900 dark:text-slate-100 hover:underline"
                              >
                                {shift.leaderName}
                              </button>
                              <span aria-hidden="true">·</span>
                              <span>{localizeDomain(shift.domainTag, lang)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {shift.earlierYear} → {shift.laterYear}
                              </span>
                            </div>
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 text-slate-700 dark:text-slate-300">
                              <button
                                type="button"
                                onClick={(event) => void onOpenEvidenceById(shift.earlierViewpointId, event.currentTarget)}
                                className="text-left text-slate-500 dark:text-slate-400 hover:underline"
                              >
                                [{shift.earlierYear}] {shift.earlierSummary}
                              </button>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
                              <button
                                type="button"
                                onClick={(event) => void onOpenEvidenceById(shift.viewpointId, event.currentTarget)}
                                className="text-left font-medium text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400"
                              >
                                [{shift.laterYear}] {shift.laterSummary}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: Domain Heat Index & Lab-to-Market Commercialization Alerts */}
              {activeTab === 'heat' && (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  <div className="px-5 py-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-slate-400" />
                        {t('赛道升温指数（近 7 天 vs 上周）', 'Domain Heat Index (7d vs Prev 7d)')}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {t('按 7 日讨论密度与环比增幅排序', 'Sorted by 7d volume & WoW delta')}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                            <th className="py-2 pr-3 text-left font-medium">{t('赛道', 'Domain')}</th>
                            <th className="py-2 px-3 text-right font-medium">{t('近 7 天', '7d')}</th>
                            <th className="py-2 px-3 text-right font-medium">{t('环比', 'WoW')}</th>
                            <th className="py-2 px-3 text-right font-medium">{t('近 30 天', '30d')}</th>
                            <th className="py-2 px-3 text-left font-medium">{t('趋势', 'Trend')}</th>
                            <th className="py-2 pl-3 text-left font-medium">{t('近期发声人物', 'Active Leaders')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                          {data.domainHeat.slice(0, 8).map((row) => (
                            <tr
                              key={row.domainTag}
                              className="hover:bg-slate-50/70 dark:hover:bg-slate-900/35"
                            >
                              <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {localizeDomain(row.domainTag, lang)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                                {row.mentions7d}
                              </td>
                              <td
                                className={`py-2 px-3 text-right font-mono tabular-nums ${
                                  row.delta7d > 0
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : row.delta7d < 0
                                      ? 'text-slate-400'
                                      : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {row.delta7d > 0 ? `+${row.delta7d}` : row.delta7d}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                {row.mentions30d}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span
                                  className={
                                    row.status === 'heating'
                                      ? 'font-medium text-amber-700 dark:text-amber-400'
                                      : row.status === 'cooling'
                                        ? 'text-slate-400'
                                        : 'text-slate-500 dark:text-slate-400'
                                  }
                                >
                                  {row.status === 'heating'
                                    ? t('升温中', 'Heating')
                                    : row.status === 'cooling'
                                      ? t('回落', 'Cooling')
                                      : t('平稳', 'Steady')}
                                </span>
                              </td>
                              <td className="py-2 pl-3 text-slate-600 dark:text-slate-400 truncate max-w-[260px]">
                                {row.leaderNames.length > 0 ? row.leaderNames.join(' · ') : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Lab-to-Market Commercialization Inflection Alerts */}
                  {data.bridgeAlerts.length > 0 && (
                    <div className="px-5 py-4 space-y-2.5 bg-slate-50/40 dark:bg-slate-900/20">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {t('科研→产业商业化拐点提醒', 'Lab-to-Market Commercialization Alerts')}
                      </p>
                      <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
                        {data.bridgeAlerts.map((alert) => (
                          <div
                            key={alert.id}
                            className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                                <span className="font-semibold text-slate-900 dark:text-slate-100">
                                  {alert.themeTitle}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{localizeDomain(alert.domainTag, lang)}</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-blue-700 dark:text-blue-400 font-medium">
                                  {BRIDGE_STAGE_LABELS[alert.stage]}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {t(`传导周期 ~${alert.estimatedLagMonths} 月`, `~${alert.estimatedLagMonths}m lag`)}
                                </span>
                              </div>
                              <p className="text-slate-600 dark:text-slate-400">
                                {alert.commercialSignal}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSelectEvidence(alert.paperViewpoint)}
                              className="inline-flex items-center gap-1 text-[11px] text-blue-700 dark:text-blue-400 hover:underline shrink-0 whitespace-nowrap"
                            >
                              {t('源头论文', 'Source Paper')}
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>
      )}
    </section>
  );
}

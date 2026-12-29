import React, { lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronDown,
  Copy,
  FileSearch,
  MessageSquare,
  Newspaper,
  Plus,
  Scale,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { apiGet, getCachedApiGet, invalidateApiCache } from '../lib/api.ts';
import { DOMAIN_TAGS } from '../lib/constants.ts';
import { MIN_CREDIBILITY_SAMPLE } from '../lib/credibility.ts';
import {
  forecastTargetLabelLite,
  formatDateShort,
  formatMarkdownCitation,
  formatTimestampSec,
  PLATFORM_LABELS,
  VIEWPOINT_TYPE_LABELS,
  viewpointExcerptLabel,
} from '../lib/formatLite.ts';
import { matchesLeaderQuery } from '../lib/leaderSearch.ts';
import { localizeDomain, useLanguage } from '../context/LanguageContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import type { CredibilityLeaderboardResponse, LeaderRecord, PlatformType, ViewpointRecord } from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';
import { ViewpointEvidenceStatus } from './ViewpointEvidenceStatus.tsx';
import { publicationDate } from '../lib/publicationWindow.ts';
import { ViewpointDates } from './ViewpointDates.tsx';
import { LazyDialog } from './LazyContent.tsx';
import { WorkspaceDialog } from './WorkspaceDialog.tsx';

const DailyBriefingPanel = lazy(() => import('./DailyBriefingPanel.tsx').then(m => ({ default: m.DailyBriefingPanel })));

type FeedPage = { viewpoints: ViewpointRecord[]; total: number };
type FeedResult = { url: string } & ({ data: FeedPage; error?: never } | { data?: never; error: string });

interface PulseFeedViewProps {
  active: boolean;
  refreshVersion: number;
  leaders: LeaderRecord[];
  briefingOpen: boolean;
  briefingNotices: React.ReactNode;
  onOpenBriefing: () => void;
  onCloseBriefing: () => void;
  onOpenEvidenceById: (id: string, trigger: HTMLElement) => Promise<void>;
  onSelectEvidence: (vp: ViewpointRecord, list?: ViewpointRecord[]) => void;
  onOpenLeader: (leaderId: string) => void;
  onOpenCredibility?: () => void;
  onOpenForecastTimeline: () => void;
  onChatWithLeader?: (leaderId: string, initialPrompt?: string) => void;
  onStartPk: (leaderId: string, domainTag: string) => void;
  onStartPkPair: (leaderAId: string, leaderBId: string, domainTag: string) => void;
}

function relativeDateHint(isoDate: string, todayIso: string, lang: 'zh' | 'en'): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  if (isoDate === todayIso) return lang === 'en' ? 'Today' : '今日';
  const d1 = new Date(`${todayIso}T00:00:00Z`).getTime();
  const d2 = new Date(`${isoDate}T00:00:00Z`).getTime();
  const diffDays = Math.round((d1 - d2) / (24 * 60 * 60 * 1000));
  if (diffDays === 1) return lang === 'en' ? 'Yesterday' : '昨日';
  if (diffDays > 1 && diffDays <= 6) return lang === 'en' ? `${diffDays}d ago` : `${diffDays} 天前`;
  return null;
}

export function PulseFeedView({
  active,
  refreshVersion,
  leaders,
  briefingOpen,
  briefingNotices,
  onOpenBriefing,
  onCloseBriefing,
  onOpenEvidenceById,
  onSelectEvidence,
  onOpenLeader,
  onOpenCredibility,
  onOpenForecastTimeline,
  onChatWithLeader,
  onStartPk,
  onStartPkPair,
}: PulseFeedViewProps) {
  const {
    notebooks,
    followedLeaderIds,
    followedDomains,
    isLeaderFollowed,
    watchlistLoaded,
    toggleLeaderFollow,
    openSaveToNotebook,
  } = useResearchWorkspace();
  const { lang, t } = useLanguage();
  const savedViewpointIds = useMemo(
    () =>
      new Set(
        notebooks.flatMap((nb) =>
          nb.items.flatMap((item) => (item.viewpointId ? [item.viewpointId] : []))
        )
      ),
    [notebooks]
  );
  const [credibilityByLeader, setCredibilityByLeader] = useState<
    Record<string, { accuracyRate: number | null; reviewedCount: number; isRanked: boolean }>
  >({});

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    apiGet<CredibilityLeaderboardResponse>('/api/leaderboard/credibility')
      .then((res) => {
        if (cancelled || !Array.isArray(res.entries)) return;
        const map: Record<string, { accuracyRate: number | null; reviewedCount: number; isRanked: boolean }> = {};
        for (const entry of res.entries) {
          if (entry.totalReviewed > 0) {
            map[entry.leader.id] = {
              accuracyRate: entry.accuracyRate,
              reviewedCount: entry.totalReviewed,
              isRanked: entry.totalReviewed >= MIN_CREDIBILITY_SAMPLE,
            };
          }
        }
        setCredibilityByLeader(map);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [active, refreshVersion]);
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [dateBasis, setDateBasis] = useState<'source' | 'recorded'>('source');
  const [day, setDay] = useState('');
  const [days, setDays] = useState<number | null>(7);
  const [domain, setDomain] = useState<string>('all');
  const [viewpointType, setViewpointType] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [selectedLeaderIds, setSelectedLeaderIds] = useState<string[]>([]);
  const [leaderDropdownOpen, setLeaderDropdownOpen] = useState(false);
  const [leaderDropdownSearch, setLeaderDropdownSearch] = useState('');
  const [search, setSearch] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const filteredDropdownLeaders = useMemo(() => {
    const q = leaderDropdownSearch.trim();
    if (!q) return leaders;
    return leaders.filter((l) => matchesLeaderQuery(l, q));
  }, [leaders, leaderDropdownSearch]);

  const [verification, setVerification] = useState('all');
  const [page, setPage] = useState(1);
  const [showWatchlistHelp, setShowWatchlistHelp] = useState(false);
  const pageSize = 20;
  const hasWatchlist = followedLeaderIds.length > 0 || followedDomains.length > 0;
  const watchFilterKey = watchlistOnly && hasWatchlist
    ? JSON.stringify([[...followedLeaderIds].sort(), [...followedDomains].sort()]) : '';

  const feedUrl = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (search.trim()) params.set('q', search.trim());
    if (verification !== 'all') params.set('verification', verification);
    if (watchlistOnly && hasWatchlist) {
      if (followedLeaderIds.length > 0) params.set('watchLeaderIds', followedLeaderIds.join(','));
      if (followedDomains.length > 0) params.set('watchDomains', followedDomains.join(','));
    }
    if (dateBasis === 'recorded') params.set('dateBasis', dateBasis);
    if (day) params.set('day', day);
    else if (days !== null) params.set('days', String(days));
    if (domain !== 'all') params.set('domain', domain);
    if (viewpointType !== 'all') params.set('type', viewpointType);
    if (platformFilter !== 'all') params.set('platform', platformFilter);
    if (selectedLeaderIds.length > 0) params.set('leaderIds', selectedLeaderIds.join(','));
    return `/api/viewpoints?${params.toString()}`;
  }, [
    dateBasis,
    day,
    days,
    domain,
    viewpointType,
    platformFilter,
    selectedLeaderIds,
    search,
    verification,
    page,
    watchlistOnly,
    hasWatchlist,
    followedLeaderIds,
    followedDomains,
  ]);

  const [feedResult, setFeedResult] = useState<FeedResult | null>(() => {
    const data = getCachedApiGet<FeedPage>(feedUrl);
    return data ? { url: feedUrl, data } : null;
  });
  // A response belongs to its filters, never to the next query while it is loading.
  const result = feedResult?.url === feedUrl ? feedResult : null;
  const viewpoints = result?.data?.viewpoints;
  const total = result?.data?.total ?? 0;
  const error = result?.error;
  const loading = !result;
  const [retryVersion, setRetryVersion] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const previousWatchFilter = useRef(watchFilterKey);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const resultStartRef = useRef<HTMLElement | null>(null);
  const shouldFocusResults = useRef(false);

  const todayIso = publicationDate(new Date());

  useLayoutEffect(() => {
    if (!active || briefingOpen || !shouldFocusResults.current) return;
    shouldFocusResults.current = false;
    resultStartRef.current?.focus({ preventScroll: true });
    resultStartRef.current?.scrollIntoView({ block: 'start' });
  }, [active, briefingOpen]);

  useEffect(() => {
    if (!active || briefingOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, briefingOpen]);

  useEffect(() => {
    if (previousWatchFilter.current !== watchFilterKey) {
      previousWatchFilter.current = watchFilterKey;
      setPage(1);
    }
    if (!hasWatchlist && watchlistOnly) setWatchlistOnly(false);
  }, [hasWatchlist, watchFilterKey, watchlistOnly]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const accept = (data: FeedPage) => {
      if (cancelled) return;
      const lastPage = Math.max(1, Math.ceil(data.total / pageSize));
      if (page > lastPage) {
        invalidateApiCache('/api/viewpoints?');
        setPage(lastPage);
        return;
      }
      setFeedResult({ url: feedUrl, data });
    };
    const cached = getCachedApiGet<FeedPage>(feedUrl);
    if (cached) {
      accept(cached);
      return;
    }

    const timer = window.setTimeout(
      () => {
        apiGet<FeedPage>(feedUrl)
          .then(accept)
          .catch((err) => {
            if (!cancelled) {
              setFeedResult({ url: feedUrl, error: err instanceof Error ? err.message : '加载观点流失败' });
            }
          });
      },
      search.trim() ? 220 : 0
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [active, feedUrl, page, search, retryVersion, refreshVersion]);

  const toggleLeader = (id: string) => {
    setPage(1);
    setSelectedLeaderIds((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
  };

  const handleCopy = async (vp: ViewpointRecord) => {
    try {
      await navigator.clipboard.writeText(formatMarkdownCitation(vp));
      setCopiedId(vp.id);
      setTimeout(() => setCopiedId((cur) => (cur === vp.id ? null : cur)), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const resetAllFilters = () => {
    setPage(1);
    setDateBasis('source');
    setVerification('all');
    setDay('');
    setDays(null);
    setDomain('all');
    setViewpointType('all');
    setPlatformFilter('all');
    setSelectedLeaderIds([]);
    setLeaderDropdownSearch('');
    setWatchlistOnly(false);
    setSearch('');
  };

  const advancedFilterCount = useMemo(() => {
    let count = 0;
    if (day) count += 1;
    if (viewpointType !== 'all') count += 1;
    if (verification !== 'all') count += 1;
    if (selectedLeaderIds.length > 0) count += 1;
    return count;
  }, [day, viewpointType, verification, selectedLeaderIds]);

  const hasAnyActiveFilter =
    dateBasis === 'recorded' || platformFilter !== 'all' || domain !== 'all' || watchlistOnly ||
    search.trim().length > 0 || advancedFilterCount > 0;

  // Group viewpoints chronologically by display date for a calmer, scannable stream rhythm
  const groupedByDate = useMemo(() => {
    const groups: Array<{ dateKey: string; items: ViewpointRecord[] }> = [];
    const map = new Map<string, ViewpointRecord[]>();
    for (const vp of viewpoints ?? []) {
      const dateKey =
        dateBasis === 'recorded'
          ? publicationDate(new Date(vp.createdAt))
          : vp.sourcePublishedDate || publicationDate(new Date(vp.publishedAt));
      let arr = map.get(dateKey);
      if (!arr) {
        arr = [];
        map.set(dateKey, arr);
        groups.push({ dateKey, items: arr });
      }
      arr.push(vp);
    }
    return groups;
  }, [viewpoints, dateBasis]);

  return (
    <div className="space-y-3 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 sm:gap-4 sm:pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              {dateBasis === 'recorded'
                ? t('最近入库', 'Recently Added')
                : !day && days === null
                  ? t('观点历史库', 'Viewpoint Archive')
                  : t('近期异动流', 'Pulse Feed')}
            </h1>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={onOpenBriefing}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
            >
              <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
              {t('今日 3 分钟早报', 'Daily 3-Minute Briefing')}
            </button>
          </div>
          <p className="hidden sm:block text-sm text-slate-500 dark:text-slate-400">
            {dateBasis === 'recorded'
              ? t(
                  '按入库时间查看最新补充的观点，原始发言与刊载日期保留在每条底部。',
                  'Browse viewpoints by ingestion date; confirmed source dates remain on each entry.'
                )
              : t(
                  '查看公开发言、预测和论文。每条观点可回看原话与出处，预测可按目标期限追踪。',
                  'Browse public statements, forecasts, and papers. Check each original source and track forecasts by deadline.'
                )}
          </p>
          <button type="button" onClick={onOpenForecastTimeline} className="hidden sm:inline text-xs font-medium text-blue-700 hover:underline dark:text-blue-400">
            {t('查看预测时间线', 'View Forecast Timeline')}
          </button>
        </div>

        {/* Single primary time-range segmented switcher */}
        <div
          className="inline-flex max-w-full flex-wrap items-center self-start sm:self-auto rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900 shrink-0"
          role="group"
          aria-label={t('时间范围筛选（北京时间）', 'Time range filter (Beijing time)')}
        >
          {[
            { label: t('今天和昨天', 'Today and Yesterday'), value: 2 },
            { label: t('近 7 天', '7 Days'), value: 7 },
            { label: t('近 30 天', '30 Days'), value: 30 },
            { label: t('全部记录', 'All Time'), value: null },
          ].map((option) => {
            const selected = !day && days === option.value;
            return (
              <button
                key={option.label}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setPage(1);
                  setDay('');
                  setDays(option.value);
                }}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Compact Toolbar + Collapsible Advanced Filters */}
      <div className="space-y-2 sm:space-y-3">
        <div
          className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900"
          role="group"
          aria-label={t('日期口径', 'Date basis')}
        >
          {([
            { basis: 'source', label: t('按原文日期', 'Original publication date') },
            { basis: 'recorded', label: t('按入库日期', 'Recorded date') },
          ] as const).map(option => (
            <button
              key={option.basis}
              type="button"
              aria-pressed={dateBasis === option.basis}
              onClick={() => { setDateBasis(option.basis); setPage(1); }}
              className={`whitespace-nowrap rounded px-2.5 py-1.5 text-xs font-medium ${
                dateBasis === option.basis
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Primary Search */}
          <div className="relative flex-1 min-w-0 sm:min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              aria-label="搜索观点"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && !search) {
                  searchInputRef.current?.blur();
                }
              }}
              placeholder={t(
                '检索观点摘要、原声证据、关键词或大佬姓名…',
                'Search summaries, verbatim quotes, keywords or leaders...'
              )}
              className="w-full h-9 pl-9 pr-9 text-xs rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
            />
            {!search && (
              <kbd
                aria-hidden="true"
                className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                /
              </kbd>
            )}
          </div>

          <div className={`${advancedOpen ? 'order-last flex w-full flex-wrap items-center gap-2' : 'hidden'} sm:contents`}>
          {/* Additional quick filters live behind the filter control on narrow screens. */}
          <select
            value={domain}
            onChange={(e) => {
              setPage(1);
              setDomain(e.target.value);
            }}
            className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/25 shrink-0"
            aria-label={t('按赛道筛选', 'Filter by domain')}
          >
            <option value="all">{t('全部赛道', 'All Domains')}</option>
            {DOMAIN_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {localizeDomain(tag, lang)}
              </option>
            ))}
          </select>

          <select
            value={platformFilter}
            onChange={(e) => {
              setPage(1);
              setPlatformFilter(e.target.value);
            }}
            className="h-9 max-w-full px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
            aria-label={t('按信源类型筛选', 'Filter by source platform')}
          >
            <option value="all">{t('全部信源', 'All Sources')}</option>
            <option value="paper">{t('学术论文 / arXiv', 'Academic Papers')}</option>
            <option value="youtube">{t('YouTube 访谈', 'YouTube')}</option>
            <option value="x">{t('X 帖子', 'X Posts')}</option>
            <option value="social">{t('公开社交媒体', 'Social Platforms')}</option>
            <option value="podcast">{t('播客逐字稿', 'Podcasts')}</option>
            <option value="interview">{t('媒体访谈与报道', 'Interviews')}</option>
            <option value="filing">{t('财报与监管披露', 'Earnings & Filings')}</option>
            <option value="news">{t('报道、公告与公开文章', 'Reports, Releases & Essays')}</option>
            <option value="manual">{t('手动录入', 'Manual')}</option>
          </select>

          {/* Watchlist Toggle */}
          <button
            type="button"
            aria-pressed={watchlistOnly}
            aria-describedby={showWatchlistHelp && !hasWatchlist ? 'watchlist-help' : undefined}
            onClick={() => {
              if (!hasWatchlist && !watchlistOnly) {
                setShowWatchlistHelp(true);
                return;
              }
              setShowWatchlistHelp(false);
              setPage(1);
              setWatchlistOnly((value) => !value);
            }}
            className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              watchlistOnly
                ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-[#11141B] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${
                watchlistOnly ? 'fill-amber-500 text-amber-500' : 'text-slate-400'
              }`}
            />
            {t('仅看关注', 'Watchlist')}
            {hasWatchlist && (
              <span className="font-mono tabular-nums text-[11px] opacity-80">
                ({followedLeaderIds.length + followedDomains.length})
              </span>
            )}
          </button>
          </div>

          {/* Advanced Filter Drawer Toggle */}
          <button
            type="button"
            aria-expanded={advancedOpen}
            onClick={() => setAdvancedOpen((prev) => !prev)}
            className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              advancedOpen || advancedFilterCount > 0
                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                : 'bg-white dark:bg-[#11141B] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {t('高级筛选', 'Filters')}
            {advancedFilterCount > 0 && (
              <span className="font-mono tabular-nums text-[11px] opacity-85">
                ({advancedFilterCount})
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${advancedOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {showWatchlistHelp && !hasWatchlist && (
          <p id="watchlist-help" role="status" className="text-xs text-slate-600 dark:text-slate-400">
            {t('请先在「今日 3 分钟早报 → 订阅配置」或人物档案页添加关注。', 'Add a watch in Daily Briefing → Watchlist, or on a leader profile.')}
          </p>
        )}

        {/* Collapsible Advanced Filter Panel */}
        {advancedOpen && (
          <div className="p-4 rounded-lg bg-slate-50/80 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Exact Date */}
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <span className="whitespace-nowrap">{t('指定日期', 'Exact date')}</span>
                <input
                  type="date"
                  value={day}
                  max={todayIso}
                  onChange={(event) => {
                    setPage(1);
                    setDay(event.target.value);
                  }}
                  className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-mono text-slate-800 dark:border-slate-700 dark:bg-[#11141B] dark:text-slate-100"
                />
              </label>

              {/* Viewpoint Type */}
              <select
                value={viewpointType}
                onChange={(e) => {
                  setPage(1);
                  setViewpointType(e.target.value);
                }}
                className="h-8 px-2.5 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shrink-0"
                aria-label={t('按观点性质筛选', 'Filter by viewpoint type')}
              >
                <option value="all">{t('全部性质', 'All Types')}</option>
                <option value="prediction">{t('趋势预测', 'Forecasts')}</option>
                <option value="value">{t('底层价值观', 'Core Values')}</option>
                <option value="judgment">{t('现状判断', 'Judgments')}</option>
              </select>

              {/* Verification Status */}
              <select
                aria-label="预测复盘状态"
                value={verification}
                onChange={(event) => {
                  setPage(1);
                  setVerification(event.target.value);
                }}
                className="h-8 px-2.5 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shrink-0"
              >
                <option value="all">{t('全部复盘状态', 'All Review Status')}</option>
                <option value="pending">{t('暂无复盘结果', 'Unreviewed')}</option>
                <option value="reviewed">{t('有复盘记录', 'Reviewed')}</option>
              </select>

              {/* Multi-Select Leaders Popover */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setLeaderDropdownOpen((o) => !o)}
                  className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 whitespace-nowrap"
                >
                  {selectedLeaderIds.length > 0
                    ? t(`已选 ${selectedLeaderIds.length} 位人物`, `${selectedLeaderIds.length} leaders`)
                    : t('指定人物（多选）', 'Select Leaders')}
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {leaderDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30 bg-slate-950/20 sm:bg-transparent"
                      onClick={() => setLeaderDropdownOpen(false)}
                    />
                    <div className="fixed inset-x-4 top-16 sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-1.5 sm:w-80 max-h-[75dvh] sm:max-h-96 flex flex-col z-40 bg-white dark:bg-[#141821] border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg p-2 space-y-1.5">
                      <div className="flex items-center justify-between px-2 py-1 border-b border-slate-100 dark:border-slate-800 shrink-0">
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          勾选追踪人物（共 {leaders.length} 位）
                        </span>
                        {selectedLeaderIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPage(1);
                              setSelectedLeaderIds([]);
                            }}
                            className="text-[11px] text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            清空
                          </button>
                        )}
                      </div>
                      <div className="relative px-1 shrink-0">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={leaderDropdownSearch}
                          onChange={(e) => setLeaderDropdownSearch(e.target.value)}
                          placeholder="搜索姓名、中文名或别名（如老黄、木头姐）..."
                          className="w-full h-8 pl-8 pr-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        />
                      </div>
                      <div className="overflow-y-auto space-y-0.5 flex-1">
                        {filteredDropdownLeaders.map((leader) => {
                          const checked = selectedLeaderIds.includes(leader.id);
                          return (
                            <button
                              key={leader.id}
                              type="button"
                              onClick={() => toggleLeader(leader.id)}
                              className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left text-xs transition-colors ${
                                checked
                                  ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100'
                                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <LeaderAvatar
                                  initials={leader.avatarInitials}
                                  tone={leader.avatarTone}
                                  name={leader.name}
                                  avatarUrl={leader.avatarUrl}
                                  size="xs"
                                />
                                <span className="truncate font-medium">
                                  {leader.nameCn ? `${leader.name} · ${leader.nameCn}` : leader.name}
                                </span>
                                <span className="text-[11px] text-slate-400 truncate">
                                  {leader.company}
                                </span>
                              </div>
                              {checked && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                            </button>
                          );
                        })}
                        {filteredDropdownLeaders.length === 0 && (
                          <p className="text-xs text-slate-400 text-center py-4">未匹配到相关人物</p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 ml-auto whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  {t('重置全部筛选', 'Reset All')}
                </button>
              )}
            </div>
            <button type="button" className="text-sm font-medium text-blue-700 underline dark:text-blue-400" onClick={() => {
              setAdvancedOpen(false);
              setLeaderDropdownOpen(false);
              window.requestAnimationFrame(() => {
                resultStartRef.current?.focus({ preventScroll: true });
                resultStartRef.current?.scrollIntoView({ block: 'start' });
              });
            }}>{t('查看结果', 'View results')}</button>
          </div>
        )}

        {/* Keep the selected context next to the list, including collapsed mobile filters. */}
        {!advancedOpen && hasAnyActiveFilter && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400 [overflow-wrap:anywhere]">
            <span>{t('已生效筛选：', 'Active filters:')}</span>
            {dateBasis === 'recorded' && <span>{t('按入库日期', 'By recorded date')}</span>}
            {platformFilter !== 'all' && <span>{PLATFORM_LABELS[platformFilter as PlatformType]}</span>}
            {domain !== 'all' && <span>{localizeDomain(domain, lang)}</span>}
            {watchlistOnly && <span>{t('仅看关注', 'Watchlist')}</span>}
            {search.trim() && <span>{t('关键词：', 'Keyword: ')}{search.trim()}</span>}
            {day && <span className="font-mono">{t(`日期 ${day}`, `Date ${day}`)}</span>}
            {viewpointType !== 'all' && (
              <span>
                {VIEWPOINT_TYPE_LABELS[viewpointType as keyof typeof VIEWPOINT_TYPE_LABELS] ??
                  viewpointType}
              </span>
            )}
            {verification !== 'all' && (
              <span>{verification === 'reviewed' ? t('有复盘记录', 'Reviewed') : t('暂无复盘', 'Unreviewed')}</span>
            )}
            {selectedLeaderIds.length > 0 && (
              <span>{t(`已指定 ${selectedLeaderIds.length} 位人物`, `${selectedLeaderIds.length} leaders`)}</span>
            )}
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              {t('清空', 'Clear')}
            </button>
          </div>
        )}
      </div>

      <section
        ref={resultStartRef}
        tabIndex={-1}
        className="scroll-mt-16 space-y-3"
        aria-label={t('观点列表', 'Viewpoint results')}
      >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t('筛选结果', 'Results')}
        </h2>
        <span role="status" className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
          {loading ? t('加载中…', 'Loading…') : error
            ? t('结果暂不可用', 'Results unavailable') : t(`共 ${total} 条`, `${total} entries`)}
        </span>
      </div>
      {/* Error State */}
      {error && (
        <div className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          <p role="alert">{error}</p>
          <button type="button" onClick={() => {
            setFeedResult(null);
            setRetryVersion((version) => version + 1);
          }} className="mt-2 font-semibold underline">
            {t('重试', 'Retry')}
          </button>
        </div>
      )}

      {/* Date-Grouped Editorial Stream */}
      {error ? null : loading ? (
        <div className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="p-5 space-y-3 animate-pulse">
              <div className="h-3.5 bg-slate-100 dark:bg-slate-800 rounded w-1/4" />
              <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded w-4/5" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-2/5" />
            </div>
          ))}
        </div>
      ) : !viewpoints?.length ? (
        <div className="py-16 px-6 text-center rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {t('当前筛选条件下暂无符合条件的观点记录', 'No matching viewpoints under current filters')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(
              '你可以放宽时间范围至「近 30 天 / 全部记录」或清空筛选条件。',
              'Try broadening the time range to Last 30 Days / All Time or clearing filters.'
            )}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-2">
            {(day || days !== 30) && (
              <button
                type="button"
                onClick={() => { setDay(''); setDays(30); setPage(1); }}
                className="px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
              >
                {t('查看近 30 天', 'View Last 30 Days')}
              </button>
            )}
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {t('重置筛选并查看全部记录', 'Reset Filters & View All')}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByDate.map((group) => {
            const relHint = relativeDateHint(group.dateKey, todayIso, lang);
            return (
              <section
                key={group.dateKey}
                className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                {/* Clean Date Section Bar */}
                <header className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <time
                      dateTime={group.dateKey}
                      className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200"
                    >
                      {group.dateKey}
                    </time>
                    {relHint && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">{relHint}</span>
                      </>
                    )}
                    {dateBasis === 'recorded' && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {t('入库批次', 'Added')}
                        </span>
                      </>
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-slate-400">
                    {t(`${group.items.length} 条`, `${group.items.length} items`)}
                  </span>
                </header>

                {/* Hairline-Divided Feed Entries (clustered by same leader + same source URL within the day) */}
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {(() => {
                    const clusters: Array<{ primary: ViewpointRecord; extras: ViewpointRecord[] }> = [];
                    const clusterMap = new Map<string, { primary: ViewpointRecord; extras: ViewpointRecord[] }>();
                    for (const item of group.items) {
                      const srcUrl = item.source?.sourceUrl?.trim();
                      const key = srcUrl ? `${item.leader.id}::${srcUrl}` : '';
                      const existing = key ? clusterMap.get(key) : undefined;
                      if (existing) {
                        existing.extras.push(item);
                      } else {
                        const cluster = { primary: item, extras: [] as ViewpointRecord[] };
                        if (key) clusterMap.set(key, cluster);
                        clusters.push(cluster);
                      }
                    }
                    return clusters.map(({ primary: vp, extras }) => {
                    const ts = formatTimestampSec(vp.videoTimestampSec);
                    const targetLabel = vp.viewpointType === 'prediction' ? forecastTargetLabelLite(vp) : null;
                    const cred = credibilityByLeader[vp.leader.id];
                    const followed = isLeaderFollowed(vp.leader.id);
                    const isSaved = savedViewpointIds.has(vp.id);
                    return (
                      <article
                        key={vp.id}
                        className="px-3 py-3 sm:px-5 sm:py-4 hover:bg-slate-50/50 dark:hover:bg-slate-900/35 transition-colors space-y-2 sm:space-y-2.5"
                      >
                        {/* Tier 1: Strictly 4 high-signal essentials */}
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenLeader(vp.leader.id)}
                              className="inline-flex items-center gap-2 group"
                            >
                              <LeaderAvatar
                                initials={vp.leader.avatarInitials}
                                tone={vp.leader.avatarTone}
                                name={vp.leader.name}
                                avatarUrl={vp.leader.avatarUrl}
                                size="xs"
                              />
                              <span className="font-semibold text-slate-900 dark:text-slate-100 group-hover:underline">
                                {vp.leader.nameCn
                                  ? `${vp.leader.nameCn} · ${vp.leader.name}`
                                  : vp.leader.name}
                              </span>
                            </button>
                            <span className="text-slate-400 dark:text-slate-500">
                              {vp.leader.company}
                            </span>
                            {cred && (
                              <button
                                type="button"
                                onClick={() => onOpenCredibility?.()}
                                title={t('查看人物预测信用榜', 'View forecast credibility leaderboard')}
                                className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums font-medium transition-colors ${
                                  cred.isRanked && cred.accuracyRate !== null
                                    ? cred.accuracyRate >= 70
                                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                              >
                                {cred.isRanked && cred.accuracyRate !== null
                                  ? t(`兑现 ${Math.round(cred.accuracyRate)}% · ${cred.reviewedCount}`, `${Math.round(cred.accuracyRate)}% acc · ${cred.reviewedCount}`)
                                  : t(`已复盘 ${cred.reviewedCount}`, `${cred.reviewedCount} rev`)}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={!watchlistLoaded}
                              onClick={() => void toggleLeaderFollow(vp.leader.id)}
                              aria-pressed={followed}
                              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors disabled:opacity-40 ${
                                followed
                                  ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300'
                                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-800'
                              }`}
                            >
                              {followed ? <Check className="w-2.5 h-2.5" aria-hidden="true" /> : <Plus className="w-2.5 h-2.5" aria-hidden="true" />}
                              {followed ? t('已关注', 'Following') : t('关注', 'Follow')}
                            </button>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {localizeDomain(vp.domainTag, lang)}
                            </span>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">
                              {VIEWPOINT_TYPE_LABELS[vp.viewpointType]}
                            </span>
                          </div>

                          {vp.viewpointType === 'prediction' && (
                            <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400 shrink-0">
                              {t('目标期 ', 'Target ')}
                              {targetLabel ?? t('待确认', 'TBD')}
                            </span>
                          )}
                        </div>

                        {/* Tier 2: Unobstructed Primary Summary & Optional Premise */}
                        <div className="space-y-1.5 max-w-4xl">
                          <h2 className="text-[15px] sm:text-base font-medium leading-relaxed text-slate-900 dark:text-slate-50">
                            <button
                              type="button"
                              onClick={() => onSelectEvidence(vp, viewpoints)}
                              className="text-left hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                            >
                              {vp.summary}
                            </button>
                          </h2>

                          {vp.reasoningPremise && (
                            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 max-w-3xl">
                              {t('推演前提：', 'Premise: ')}
                              {vp.reasoningPremise}
                            </p>
                          )}
                        </div>

                        {/* Tier 3: Quiet Source Metadata + Lightweight Actions */}
                        <div className="pt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px]">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-500 dark:text-slate-400 min-w-0">
                            {vp.source && (
                              <span
                                className={`font-mono tabular-nums ${
                                  vp.source.platform === 'paper'
                                    ? 'text-indigo-700 dark:text-indigo-400 font-medium'
                                    : ''
                                }`}
                              >
                                {PLATFORM_LABELS[vp.source.platform]}
                                {ts ? ` ${ts}` : ''}
                              </span>
                            )}
                            <ViewpointDates viewpoint={vp} showRecorded={dateBasis === 'recorded'} />
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                            <ViewpointEvidenceStatus viewpoint={vp} />
                          </div>

                          <div className="flex flex-wrap items-start gap-x-3.5 gap-y-2 min-w-0 text-xs">
                            {isSaved && (
                              <span className="inline-flex items-center gap-1 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                                <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                {t('已收藏', 'Saved')}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => onSelectEvidence(vp, viewpoints)}
                              className="inline-flex items-center gap-1 py-1 font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                            >
                              <FileSearch className="w-3.5 h-3.5" />
                              {t('原声溯源', 'Evidence')}
                            </button>
                            <details className="text-slate-600 dark:text-slate-400">
                              <summary className="cursor-pointer py-1 whitespace-nowrap rounded focus-visible:outline-2 focus-visible:outline-blue-600">{t('更多操作', 'More actions')}</summary>
                              <div className="flex flex-wrap items-center gap-3 pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                openSaveToNotebook({
                                  itemType: 'viewpoint',
                                  viewpointId: vp.id,
                                  viewpoint: vp,
                                  title: `${vp.leader.name}：${vp.summary}`,
                                  excerpt: `${vp.summary}\n${viewpointExcerptLabel(vp)}：${vp.evidenceQuote}`,
                                })
                              }
                              className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                              title="收入个人研报本"
                            >
                              <BookmarkPlus className="w-3.5 h-3.5" />
                              {t('收藏', 'Save')}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(vp)}
                              className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                              title="一键复制 Markdown 引用"
                            >
                              {copiedId === vp.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              {copiedId === vp.id ? t('已复制', 'Copied') : t('引用', 'Cite')}
                            </button>
                            <button
                              type="button"
                              onClick={() => onStartPk(vp.leader.id, vp.domainTag)}
                              className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                              title="以此人物发起双人 PK"
                            >
                              <Scale className="w-3.5 h-3.5" />
                              PK
                            </button>
                            {onChatWithLeader && (
                              <button
                                type="button"
                                onClick={() =>
                                  onChatWithLeader(
                                    vp.leader.id,
                                    lang === 'en'
                                      ? `Regarding your statement (${formatDateShort(vp.publishedAt)}): "${vp.summary}" — what are the key premises and latest updates behind this view?`
                                      : `关于你在 ${formatDateShort(vp.publishedAt)} 提到的「${vp.summary}」，能结合你的思考框架展开讲讲背后的核心前提与最新进展吗？`
                                  )
                                }
                                className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                                title={t('带着这条观点向他追问', 'Ask follow-up in Leader Chat')}
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                {t('追问', 'Ask')}
                              </button>
                            )}
                              </div>
                            </details>
                          </div>
                        </div>

                        {extras.length > 0 && (
                          <details className="mt-1 border-t border-slate-100 pt-2 dark:border-slate-800/80">
                            <summary className="cursor-pointer text-xs font-medium text-blue-700 hover:underline dark:text-blue-400">
                              {t(`同来源还有 ${extras.length} 条观点（展开查看）`, `${extras.length} more viewpoint(s) from this source`)}
                            </summary>
                            <ul className="mt-2 space-y-2 pl-3 border-l-2 border-slate-200 dark:border-slate-700">
                              {extras.map((extra) => {
                                const extraTarget = extra.viewpointType === 'prediction' ? forecastTargetLabelLite(extra) : null;
                                return (
                                  <li key={extra.id} className="space-y-0.5 text-xs">
                                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                      <button
                                        type="button"
                                        onClick={() => onSelectEvidence(extra, viewpoints)}
                                        className="text-left font-medium text-slate-800 hover:text-blue-700 hover:underline dark:text-slate-200 dark:hover:text-blue-400"
                                      >
                                        {extra.summary}
                                      </button>
                                      {extraTarget && (
                                        <span className="font-mono tabular-nums text-[10px] text-blue-700 dark:text-blue-400 shrink-0">
                                          {extraTarget}
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                                      <span>{localizeDomain(extra.domainTag, lang)}</span>
                                      <span aria-hidden="true">·</span>
                                      <span>{VIEWPOINT_TYPE_LABELS[extra.viewpointType]}</span>
                                      <button
                                        type="button"
                                        onClick={() => onSelectEvidence(extra, viewpoints)}
                                        className="text-blue-700 hover:underline dark:text-blue-400"
                                      >
                                        {t('原声溯源', 'Evidence')}
                                      </button>
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          </details>
                        )}
                      </article>
                    );
                    });
                  })()}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Low-freshness nudge when default 7-day window has fewer than 5 items */}
      {!loading &&
        !error &&
        !day &&
        days === 7 &&
        total > 0 &&
        total < 5 &&
        !search.trim() &&
        domain === 'all' &&
        viewpointType === 'all' &&
        platformFilter === 'all' &&
        verification === 'all' &&
        selectedLeaderIds.length === 0 &&
        !watchlistOnly && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
            <span>{t(`近 7 天共 ${total} 条已核验动态`, `${total} verified viewpoints in the last 7 days`)}</span>
            <button
              type="button"
              onClick={() => {
                setDays(30);
                setPage(1);
              }}
              className="font-medium text-blue-700 hover:underline dark:text-blue-400"
            >
              {t('查看近 30 天', 'View last 30 days')}
            </button>
          </div>
        )}

      {/* Clean Pagination */}
      {!error && total > pageSize && (
        <nav
          aria-label="观点分页"
          className="flex items-center justify-center gap-4 pt-2 text-xs text-slate-600 dark:text-slate-400"
        >
          <button
            type="button"
            disabled={page === 1 || loading}
            onClick={() => setPage((value) => value - 1)}
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B] px-3.5 py-2 font-medium hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-40"
          >
            {t('上一页', 'Previous')}
          </button>
          <span aria-live="polite" className="font-mono tabular-nums">
            {page} / {Math.ceil(total / pageSize)}
          </span>
          <button
            type="button"
            disabled={page * pageSize >= total || loading}
            onClick={() => setPage((value) => value + 1)}
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B] px-3.5 py-2 font-medium hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-40"
          >
            {t('下一页', 'Next')}
          </button>
        </nav>
      )}
      </section>

      <LazyDialog open={active && briefingOpen} onClose={onCloseBriefing}>
        <WorkspaceDialog
          open={active && briefingOpen}
          label={t('今日 3 分钟早报', 'Daily 3-Minute Briefing')}
          className="justify-end overscroll-none overflow-hidden"
          onClose={onCloseBriefing}
        >
          <div className="flex h-full w-full max-w-4xl flex-col bg-white shadow-xl dark:bg-[#11141B]">
            <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 py-2 dark:border-slate-800 sm:px-5">
              <h2 className="text-base font-semibold">{t('今日 3 分钟早报', 'Daily 3-Minute Briefing')}</h2>
              <button
                type="button"
                onClick={onCloseBriefing}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                {t('关闭早报', 'Close briefing')}
              </button>
            </header>
            {briefingNotices && <div className="shrink-0 space-y-2 p-4">{briefingNotices}</div>}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <DailyBriefingPanel
                active={active && briefingOpen}
                refreshVersion={refreshVersion}
                leaders={leaders}
                onOpenEvidenceById={onOpenEvidenceById}
                onSelectEvidence={onSelectEvidence}
                onOpenLeader={onOpenLeader}
                onStartPkPair={onStartPkPair}
                onShowRecordedDay={(date) => {
                  shouldFocusResults.current = true;
                  resetAllFilters();
                  setDateBasis('recorded');
                  setDay(date);
                  setAdvancedOpen(false);
                  onCloseBriefing();
                }}
              />
            </div>
          </div>
        </WorkspaceDialog>
      </LazyDialog>
    </div>
  );
}
